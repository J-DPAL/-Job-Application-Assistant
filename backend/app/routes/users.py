"""User-related endpoints."""

from flask import Blueprint, jsonify, request
from sqlalchemy.exc import IntegrityError

from .. import db
from ..models import User
from ..utils.logger import error, info, warning

users_bp = Blueprint("users", __name__)


def _serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "profile_json": user.profile_json,
    }


@users_bp.post("/users")
def create_user():
    info("POST /api/users start")
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        warning("POST /api/users invalid JSON payload")
        return jsonify({"error": "Invalid JSON payload."}), 400

    name = payload.get("name")
    email = payload.get("email")
    profile_json = payload.get("profile_json")

    if not name or not email:
        warning("POST /api/users missing required fields")
        return jsonify({"error": "'name' and 'email' are required."}), 400

    user = User(name=name, email=email, profile_json=profile_json)
    db.session.add(user)

    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        error("POST /api/users email already exists", exc_info=True)
        return jsonify({"error": "Email already exists."}), 409

    info("POST /api/users success", extra={"user_id": user.id})
    return jsonify(_serialize_user(user)), 201


@users_bp.get("/users/<int:user_id>")
def get_user(user_id: int):
    info("GET /api/users/%s start", user_id)
    user = User.query.get(user_id)
    if user is None:
        warning("GET /api/users/%s not found", user_id)
        return jsonify({"error": "User not found."}), 404

    info("GET /api/users/%s success", user_id)
    return jsonify(_serialize_user(user)), 200
