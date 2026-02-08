"""Answer-generation endpoints."""

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import get_jwt, jwt_required

from .. import limiter
from ..models import User
from ..services.ai_service import generate_tailored_answer
from ..utils.logger import error, info, warning

answers_bp = Blueprint("answers", __name__)


@answers_bp.post("/answer")
@jwt_required()
@limiter.limit(lambda: current_app.config.get("RATE_LIMIT_ANSWER", "8 per minute"))
def generate_answer():
    info("POST /api/generate/answer start")

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        warning("POST /api/generate/answer invalid JSON payload")
        return jsonify({"error": "Invalid JSON payload."}), 400

    question = payload.get("question")
    job_description = payload.get("job_description") or payload.get("jobDescription")

    if not question or not job_description:
        warning("POST /api/generate/answer missing required fields")
        return jsonify({"error": "'question' and 'job_description' are required."}), 400

    token_user_id = get_jwt().get("user_id")
    if not token_user_id:
        warning("POST /api/generate/answer missing user_id in token")
        return jsonify({"error": "Unauthorized."}), 401

    user_id = payload.get("user_id")
    if user_id is not None and int(user_id) != int(token_user_id):
        warning("POST /api/generate/answer user mismatch", extra={"user_id": user_id})
        return jsonify({"error": "Forbidden."}), 403

    user = User.query.get(token_user_id)
    if user is None:
        warning("POST /api/generate/answer user not found", extra={"user_id": token_user_id})
        return jsonify({"error": "User not found."}), 404

    profile_context = user.profile_json if user is not None else {}

    try:
        response, ai_error, call_id = generate_tailored_answer(
            question=question,
            resume_text=None,
            job_description_text=job_description,
            analysis=None,
            constraints={"profile": profile_context},
            user_id=int(token_user_id),
        )
    except Exception:
        error("POST /api/generate/answer AI error", exc_info=True)
        response = {
            "answer": (
                "I am interested in this role and can share a relevant experience on request."
            ),
        }
        ai_error = {
            "type": "ai_error",
            "code": "unknown",
            "message": "AI request failed. Please try again.",
            "retryable": True,
        }
        call_id = None

    answer = response.get("answer") if isinstance(response, dict) else None
    if not isinstance(answer, str):
        error("POST /api/generate/answer invalid AI response")
        return jsonify({"error": "AI returned an invalid response."}), 502

    payload = {"answer": answer}
    if ai_error:
        payload["ai_error"] = ai_error
    if call_id:
        payload["ai_call_log_id"] = call_id

    info("POST /api/generate/answer success", extra={"user_id": token_user_id})
    return jsonify(payload), 200
