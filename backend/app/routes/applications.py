"""Application-tracking endpoints."""

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt, jwt_required

from .. import db
from ..models import Application, User
from ..utils.logger import error, info, warning

applications_bp = Blueprint("applications", __name__)

ALLOWED_STATUSES = {
    "Not Submitted",
    "Applied",
    "Submitted",
    "In Review",
    "Interview Scheduled",
    "Interviewing",
    "Offer",
    "Offer Accepted",
    "Rejected",
    "Withdrawn",
    "On Hold",
}


def _serialize_application(application: Application) -> dict:
    return {
        "id": application.id,
        "user_id": application.user_id,
        "company": application.company,
        "role": application.role,
        "status": application.status,
    }


@applications_bp.post("/applications")
@jwt_required()
def create_application():
    info("POST /api/applications start")
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        warning("POST /api/applications invalid JSON payload")
        return jsonify({"error": "Invalid JSON payload."}), 400

    token_user_id = get_jwt().get("user_id")
    if not token_user_id:
        warning("POST /api/applications missing user_id in token")
        return jsonify({"error": "Invalid token."}), 401

    company = payload.get("company")
    role = payload.get("role")
    status = payload.get("status")

    if not company or not role or not status:
        warning("POST /api/applications missing required fields")
        return jsonify({"error": "'company', 'role', and 'status' are required."}), 400

    if status not in ALLOWED_STATUSES:
        warning("POST /api/applications invalid status", extra={"status": status})
        return jsonify({"error": "Invalid status value."}), 400

    user = User.query.get(token_user_id)
    if user is None:
        warning("POST /api/applications user not found", extra={"user_id": token_user_id})
        return jsonify({"error": "User not found."}), 404

    application = Application(
        user_id=token_user_id,
        company=company,
        role=role,
        status=status,
    )
    db.session.add(application)
    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        error("POST /api/applications failed to persist", exc_info=True)
        return jsonify({"error": "Failed to create application."}), 500

    info("POST /api/applications success", extra={"application_id": application.id})
    return jsonify(_serialize_application(application)), 201


@applications_bp.get("/applications")
@jwt_required()
def list_applications():
    info("GET /api/applications start")
    token_user_id = get_jwt().get("user_id")
    if not token_user_id:
        warning("GET /api/applications missing user_id in token")
        return jsonify({"error": "Invalid token."}), 401

    applications = (
        Application.query.filter_by(user_id=token_user_id).order_by(Application.id.asc()).all()
    )
    info(
        "GET /api/applications success",
        extra={"count": len(applications), "user_id": token_user_id},
    )
    return jsonify([_serialize_application(app) for app in applications]), 200


@applications_bp.patch("/applications/<int:application_id>")
@jwt_required()
def update_application(application_id: int):
    info("PATCH /api/applications/%s start", application_id)
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        warning("PATCH /api/applications/%s invalid JSON payload", application_id)
        return jsonify({"error": "Invalid JSON payload."}), 400

    token_user_id = get_jwt().get("user_id")
    if not token_user_id:
        warning("PATCH /api/applications/%s missing user_id in token", application_id)
        return jsonify({"error": "Invalid token."}), 401

    status = payload.get("status")
    if not status:
        warning("PATCH /api/applications/%s missing status", application_id)
        return jsonify({"error": "'status' is required."}), 400

    if status not in ALLOWED_STATUSES:
        warning("PATCH /api/applications/%s invalid status", application_id)
        return jsonify({"error": "Invalid status value."}), 400

    application = Application.query.get(application_id)
    if application is None:
        warning("PATCH /api/applications/%s not found", application_id)
        return jsonify({"error": "Application not found."}), 404

    if int(application.user_id) != int(token_user_id):
        warning("PATCH /api/applications/%s forbidden", application_id)
        return jsonify({"error": "Forbidden."}), 403

    application.status = status
    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        error("PATCH /api/applications/%s failed to persist", application_id, exc_info=True)
        return jsonify({"error": "Failed to update application."}), 500

    info("PATCH /api/applications/%s success", application_id)
    return jsonify(_serialize_application(application)), 200
