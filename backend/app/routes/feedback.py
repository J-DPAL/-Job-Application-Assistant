"""AI feedback endpoints."""

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt, jwt_required
from sqlalchemy import func

from .. import db
from ..models import AICallLog
from ..utils.logger import info, warning

feedback_bp = Blueprint("feedback", __name__)

_ALLOWED_RATINGS = {"up", "down"}


@feedback_bp.post("/feedback/ai")
@jwt_required()
def submit_ai_feedback():
    info("POST /api/feedback/ai start")

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        warning("POST /api/feedback/ai invalid JSON payload")
        return jsonify({"error": "Invalid JSON payload."}), 400

    rating = payload.get("rating")
    call_id = payload.get("ai_call_log_id")
    feature = payload.get("feature")
    comment = payload.get("comment")

    if rating not in _ALLOWED_RATINGS:
        warning("POST /api/feedback/ai invalid rating")
        return jsonify({"error": "'rating' must be 'up' or 'down'."}), 400

    if feature is not None and not isinstance(feature, str):
        warning("POST /api/feedback/ai invalid feature")
        return jsonify({"error": "'feature' must be a string."}), 400

    if comment is not None and not isinstance(comment, str):
        warning("POST /api/feedback/ai invalid comment")
        return jsonify({"error": "'comment' must be a string."}), 400

    try:
        call_id_int = int(call_id)
    except (TypeError, ValueError):
        warning("POST /api/feedback/ai invalid ai_call_log_id")
        return jsonify({"error": "'ai_call_log_id' must be an integer."}), 400

    token_user_id = get_jwt().get("user_id")
    if not token_user_id:
        warning("POST /api/feedback/ai missing user_id in token")
        return jsonify({"error": "Unauthorized."}), 401

    call_log = AICallLog.query.get(call_id_int)
    if call_log is None:
        warning("POST /api/feedback/ai log not found", extra={"ai_call_log_id": call_id})
        return jsonify({"error": "AI call log not found."}), 404

    if feature and feature != call_log.agent:
        warning(
            "POST /api/feedback/ai feature mismatch",
            extra={"ai_call_log_id": call_id, "feature": feature, "agent": call_log.agent},
        )
        return jsonify({"error": "Feature does not match AI call log."}), 400

    if call_log.user_id and int(call_log.user_id) != int(token_user_id):
        warning("POST /api/feedback/ai user mismatch", extra={"ai_call_log_id": call_id})
        return jsonify({"error": "Forbidden."}), 403

    comment_value = None
    if isinstance(comment, str):
        stripped_comment = comment.strip()
        if stripped_comment:
            comment_value = stripped_comment

    call_log.user_id = int(token_user_id)
    call_log.feedback = rating
    if comment_value is not None:
        call_log.feedback_comment = comment_value
    call_log.feedback_at = func.now()

    db.session.add(call_log)
    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        warning("POST /api/feedback/ai failed to persist")
        return jsonify({"error": "Failed to store feedback."}), 500

    info(
        "POST /api/feedback/ai success",
        extra={
            "ai_call_log_id": call_id,
            "feature": feature or call_log.agent,
            "comment_length": len(comment_value) if comment_value else 0,
        },
    )
    return jsonify({"status": "ok"}), 200
