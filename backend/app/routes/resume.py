"""Resume-related endpoints."""

import io
from pathlib import Path

import pdfplumber
from docx import Document
from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import get_jwt, jwt_required

from .. import db, limiter
from ..models import ResumeAnalysis, User
from ..services.ai_service import analyze_resume as analyze_resume_service
from ..utils.logger import error, info, warning

resume_bp = Blueprint("resume", __name__)

_ALLOWED_MIME_TYPES = {
    "application/pdf": "pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
}
_ALLOWED_EXTENSIONS = {".pdf": "pdf", ".docx": "docx"}


def _extract_text_from_pdf(data: bytes) -> str:
    with pdfplumber.open(io.BytesIO(data)) as pdf:
        pages = [page.extract_text() or "" for page in pdf.pages]
    return "\n".join(pages).strip()


def _extract_text_from_docx(data: bytes) -> str:
    doc = Document(io.BytesIO(data))
    paragraphs = [paragraph.text for paragraph in doc.paragraphs if paragraph.text]
    return "\n".join(paragraphs).strip()


@resume_bp.post("/analyze")
@jwt_required()
@limiter.limit(lambda: current_app.config.get("RATE_LIMIT_RESUME", "5 per minute"))
def analyze_resume():
    info("POST /api/resume/analyze start")
    form = request.form or {}
    files = request.files or {}

    token_user_id = get_jwt().get("user_id")
    if not token_user_id:
        warning("POST /api/resume/analyze missing user_id in token")
        return jsonify({"error": "Unauthorized."}), 401

    user_id = form.get("user_id")
    job_description = form.get("job_description")
    resume_file = files.get("resume")

    if not user_id or not job_description:
        warning("POST /api/resume/analyze missing required fields")
        return jsonify({"error": "'user_id' and 'job_description' are required."}), 400

    if resume_file is None:
        warning("POST /api/resume/analyze missing resume file")
        return jsonify({"error": "Resume file is required."}), 400

    filename = resume_file.filename or ""
    extension = Path(filename).suffix.lower()
    mime_type = resume_file.mimetype or ""
    file_kind = _ALLOWED_MIME_TYPES.get(mime_type) or _ALLOWED_EXTENSIONS.get(extension)
    if file_kind is None:
        warning("POST /api/resume/analyze unsupported resume format")
        return jsonify({"error": "Only PDF and DOCX resumes are supported."}), 400

    resume_bytes = resume_file.read()
    max_bytes = current_app.config.get("RESUME_MAX_FILE_SIZE_BYTES", 5 * 1024 * 1024)
    if len(resume_bytes) > max_bytes:
        warning("POST /api/resume/analyze resume file too large")
        return jsonify({"error": "Resume file exceeds the size limit."}), 413

    try:
        if file_kind == "pdf":
            resume_text = _extract_text_from_pdf(resume_bytes)
        else:
            resume_text = _extract_text_from_docx(resume_bytes)
    except Exception:
        warning("POST /api/resume/analyze unable to parse resume")
        return jsonify({"error": "Unable to extract text from resume."}), 400

    if not resume_text:
        warning("POST /api/resume/analyze empty resume text")
        return jsonify({"error": "Unable to extract text from resume."}), 400

    try:
        user_id_int = int(user_id)
    except (TypeError, ValueError):
        warning("POST /api/resume/analyze invalid user_id")
        return jsonify({"error": "'user_id' must be an integer."}), 400

    if user_id_int != int(token_user_id):
        warning("POST /api/resume/analyze user mismatch", extra={"user_id": user_id_int})
        return jsonify({"error": "Forbidden."}), 403

    user = User.query.get(user_id_int)
    if user is None:
        warning("POST /api/resume/analyze user not found", extra={"user_id": user_id_int})
        return jsonify({"error": "User not found."}), 404

    info("POST /api/resume/analyze triggered", extra={"user_id": user_id_int})

    try:
        result, ai_error, call_id = analyze_resume_service(
            resume_text=resume_text,
            job_description_text=job_description,
            candidate_profile=user.profile_json or {},
            user_id=user_id_int,
        )
    except Exception:
        error("POST /api/resume/analyze AI error", exc_info=True)
        result = {
            "match_score": 0,
            "strengths": [],
            "missing_skills": [],
            "suggestions": [],
        }
        ai_error = {
            "type": "ai_error",
            "code": "unknown",
            "message": "AI request failed. Please try again.",
            "retryable": True,
        }
        call_id = None

    analysis = ResumeAnalysis(
        user_id=user_id_int,
        job_description=job_description,
        result_json=result,
    )
    db.session.add(analysis)
    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        error("POST /api/resume/analyze failed to persist", exc_info=True)
        return jsonify({"error": "Failed to store analysis."}), 500

    payload = dict(result)
    if ai_error:
        payload["ai_error"] = ai_error
    if call_id:
        payload["ai_call_log_id"] = call_id

    info("POST /api/resume/analyze success", extra={"user_id": user_id_int})
    return jsonify(payload), 200
