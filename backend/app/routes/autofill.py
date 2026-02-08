"""Autofill agent endpoints."""

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import get_jwt, jwt_required

from .. import limiter
from ..models import User
from ..services.ai_service import generate_autofill_suggestions
from ..utils.logger import error, info, warning

autofill_bp = Blueprint("autofill", __name__)


def _stringify(value) -> str:
    if value is None:
        return ""
    if isinstance(value, str):
        return value
    if isinstance(value, (int, float)):
        return str(value)
    if isinstance(value, list):
        return ", ".join(item for item in value if isinstance(item, str))
    return str(value)


def _build_flat_autofill(payload: dict) -> dict:
    return {
        "full_name": _stringify(payload.get("full_name")),
        "email": _stringify(payload.get("email")),
        "phone": _stringify(payload.get("phone")),
        "location": _stringify(payload.get("location")),
        "linkedin": _stringify(payload.get("linkedin")),
        "portfolio": _stringify(payload.get("portfolio")),
        "summary": _stringify(payload.get("summary")),
        "skills": _stringify(payload.get("skills")),
        "experience_highlights": _stringify(payload.get("experience_highlights")),
        "motivation": _stringify(payload.get("motivation")),
    }


@autofill_bp.post("/autofill")
@jwt_required()
@limiter.limit(lambda: current_app.config.get("RATE_LIMIT_AUTOFILL", "6 per minute"))
def generate_autofill():
    info("POST /api/generate/autofill start")

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        warning("POST /api/generate/autofill invalid JSON payload")
        return jsonify({"error": "Invalid JSON payload."}), 400

    token_user_id = get_jwt().get("user_id")
    if not token_user_id:
        warning("POST /api/generate/autofill missing user_id in token")
        return jsonify({"error": "Unauthorized."}), 401

    user_id = payload.get("user_id")
    if user_id is not None and int(user_id) != int(token_user_id):
        warning("POST /api/generate/autofill user mismatch", extra={"user_id": user_id})
        return jsonify({"error": "Forbidden."}), 403

    job_description = payload.get("job_description") or payload.get("jobDescription")
    if not job_description:
        warning("POST /api/generate/autofill missing job_description")
        return jsonify({"error": "'job_description' is required."}), 400

    job_details = {
        "role": payload.get("role") or payload.get("job_title") or payload.get("jobTitle"),
        "company": payload.get("company"),
        "job_description": job_description,
    }

    user = User.query.get(token_user_id)
    if user is None:
        warning("POST /api/generate/autofill user not found", extra={"user_id": token_user_id})
        return jsonify({"error": "User not found."}), 404

    profile_context = dict(user.profile_json or {})
    profile_context.setdefault("name", user.name)
    profile_context.setdefault("email", user.email)

    try:
        response, ai_error, call_id = generate_autofill_suggestions(
            profile=profile_context,
            job_details=job_details,
            user_id=int(token_user_id),
        )
    except Exception:
        error("POST /api/generate/autofill AI error", exc_info=True)
        response = {
            "full_name": profile_context.get("name", ""),
            "email": profile_context.get("email", ""),
            "phone": profile_context.get("phone", ""),
            "location": profile_context.get("location", ""),
            "linkedin": profile_context.get("linkedin", ""),
            "portfolio": profile_context.get("portfolio", ""),
            "summary": profile_context.get("experience", ""),
            "skills": [],
            "experience_highlights": [],
            "motivation": "Interested in this role because it aligns with my background.",
        }
        ai_error = {
            "type": "ai_error",
            "code": "unknown",
            "message": "AI request failed. Please try again.",
            "retryable": True,
        }
        call_id = None

    payload = dict(response)
    payload["autofill_fields"] = _build_flat_autofill(payload)
    if ai_error:
        payload["ai_error"] = ai_error
    if call_id:
        payload["ai_call_log_id"] = call_id

    info("POST /api/generate/autofill success", extra={"user_id": token_user_id})
    return jsonify(payload), 200
