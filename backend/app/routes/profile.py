"""Profile-related endpoints."""

from email.utils import parseaddr

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt, jwt_required
from sqlalchemy.exc import IntegrityError

from .. import db
from ..models import User
from ..utils.logger import error, info, warning

profile_bp = Blueprint("profile", __name__)


def _is_valid_email(value: str) -> bool:
    name, addr = parseaddr(value)
    if not addr or "@" not in addr or " " in addr:
        return False
    local, _, domain = addr.partition("@")
    if not local or not domain or "." not in domain:
        return False
    return addr == value


@profile_bp.route("/profile", methods=["POST", "PUT"])
@jwt_required()
def upsert_profile():
    info("%s /api/profile start", request.method)
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        warning("%s /api/profile invalid JSON payload", request.method)
        return jsonify({"error": "Invalid JSON payload."}), 400

    token_user_id = get_jwt().get("user_id")
    if not token_user_id:
        warning("%s /api/profile missing user_id in token", request.method)
        return jsonify({"error": "Invalid token."}), 401

    user_id = payload.get("user_id")
    if user_id is not None and int(user_id) != int(token_user_id):
        warning("%s /api/profile user mismatch", request.method, extra={"user_id": user_id})
        return jsonify({"error": "Forbidden."}), 403

    profile_data = {k: v for k, v in payload.items() if k != "user_id"}
    if not profile_data:
        warning("%s /api/profile missing profile data", request.method)
        return jsonify({"error": "Profile data is required."}), 400

    user = User.query.get(token_user_id)
    if user is None:
        warning("%s /api/profile user not found", request.method, extra={"user_id": user_id})
        return jsonify({"error": "User not found."}), 404

    name_value = profile_data.get("name")
    if isinstance(name_value, str) and name_value.strip():
        user.name = name_value.strip()

    email_value = profile_data.get("email")
    if isinstance(email_value, str) and email_value.strip():
        normalized_email = email_value.strip()
        if not _is_valid_email(normalized_email):
            warning("%s /api/profile invalid email", request.method)
            return jsonify({"error": "Invalid email format."}), 400
        user.email = normalized_email

    user.profile_json = profile_data

    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        error("%s /api/profile email already exists", request.method, exc_info=True)
        return jsonify({"error": "Email already exists."}), 409
    except Exception:
        db.session.rollback()
        error("%s /api/profile failed to persist", request.method, exc_info=True)
        return jsonify({"error": "Failed to save profile."}), 500

    info("%s /api/profile success", request.method, extra={"user_id": user.id})
    return jsonify({"user_id": user.id, "profile": user.profile_json}), 200


@profile_bp.get("/profile/<int:user_id>")
@jwt_required()
def get_profile(user_id: int):
    info("GET /api/profile/%s start", user_id)
    token_user_id = get_jwt().get("user_id")
    if not token_user_id:
        warning("GET /api/profile/%s missing user_id in token", user_id)
        return jsonify({"error": "Invalid token."}), 401

    if int(token_user_id) != int(user_id):
        warning("GET /api/profile/%s forbidden", user_id)
        return jsonify({"error": "Forbidden."}), 403

    user = User.query.get(user_id)
    if user is None:
        warning("GET /api/profile/%s not found", user_id)
        return jsonify({"error": "User not found."}), 404

    info("GET /api/profile/%s success", user_id)
    return jsonify({"user_id": user.id, "profile": user.profile_json or {}}), 200
