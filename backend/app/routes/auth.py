"""Authentication endpoints."""

from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token
from werkzeug.security import check_password_hash, generate_password_hash

from .. import db
from ..models import User, UserAuth
from ..utils.logger import error, info, warning

auth_bp = Blueprint("auth", __name__)


@auth_bp.post("/register")
def register():
    info("POST /api/auth/register start")
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        warning("POST /api/auth/register invalid JSON payload")
        return jsonify({"error": "Invalid JSON payload."}), 400

    email = payload.get("email")
    display_name = payload.get("display_name")
    password = payload.get("password")

    if not email or not display_name or not password:
        warning("POST /api/auth/register missing required fields")
        return jsonify({"error": "'email', 'display_name', and 'password' are required."}), 400

    existing_user = User.query.filter_by(email=email).first()
    if existing_user is not None:
        warning("POST /api/auth/register email already exists")
        return jsonify({"error": "Email already exists."}), 409

    user = User(name=display_name, email=email, profile_json={})
    password_hash = generate_password_hash(password)
    auth_record = UserAuth(user=user, password_hash=password_hash)

    db.session.add(user)
    db.session.add(auth_record)

    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        error("POST /api/auth/register failed to persist", exc_info=True)
        return jsonify({"error": "Failed to create user."}), 500

    info("POST /api/auth/register success", extra={"user_id": user.id})
    return jsonify({"user_id": user.id, "email": user.email, "display_name": user.name}), 201


@auth_bp.post("/login")
def login():
    info("POST /api/auth/login start")
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        warning("POST /api/auth/login invalid JSON payload")
        return jsonify({"error": "Invalid JSON payload."}), 400

    email = payload.get("email")
    password = payload.get("password")

    if not email or not password:
        warning("POST /api/auth/login missing required fields")
        return jsonify({"error": "'email' and 'password' are required."}), 400

    user = User.query.filter_by(email=email).first()
    if user is None or user.auth is None:
        warning("POST /api/auth/login invalid credentials")
        return jsonify({"error": "Invalid credentials."}), 401

    if not check_password_hash(user.auth.password_hash, password):
        warning("POST /api/auth/login invalid credentials")
        return jsonify({"error": "Invalid credentials."}), 401

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={"user_id": user.id},
    )

    info("POST /api/auth/login success", extra={"user_id": user.id})
    return jsonify({"access_token": access_token, "user_id": user.id}), 200
