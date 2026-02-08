"""Flask application factory."""

import os

from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_limiter import Limiter
from flask_limiter.errors import RateLimitExceeded
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import text
from werkzeug.exceptions import RequestEntityTooLarge

from .utils.logger import warning

db = SQLAlchemy()
jwt = JWTManager()
limiter = Limiter(key_func=lambda: "anonymous")


def _rate_limit_key() -> str:
    try:
        from flask_jwt_extended import get_jwt

        claims = get_jwt()
        user_id = claims.get("user_id") if isinstance(claims, dict) else None
        if user_id:
            return f"user:{user_id}"
    except Exception:
        pass

    return request.remote_addr or "anonymous"


def create_app() -> Flask:
    """Create and configure the Flask app.

    The factory pattern enables test-friendly, environment-aware setup without
    side effects at import time.
    """
    from .config import Config
    from .routes import register_blueprints

    app = Flask(__name__)
    app.config.from_object(Config)
    Config.validate()

    CORS(
        app,
        resources={
            r"/*": {
                "origins": app.config.get("CORS_ALLOWED_ORIGINS", []),
                "methods": ["GET", "POST", "PUT", "PATCH", "DELETE"],
                "allow_headers": ["Content-Type", "Authorization"],
            }
        },
    )
    db.init_app(app)
    jwt.init_app(app)
    limiter.key_func = _rate_limit_key
    app.config["RATELIMIT_STORAGE_URI"] = app.config.get("RATE_LIMIT_STORAGE_URI")
    limiter.init_app(app)
    register_blueprints(app)

    if app.config.get("ENV") == "development" and os.getenv("AUTO_CREATE_DB", "1") == "1":
        with app.app_context():
            db.create_all()

            try:
                with db.engine.begin() as connection:
                    connection.execute(
                        text(
                            "ALTER TABLE ai_call_logs "
                            "ADD COLUMN IF NOT EXISTS user_id INTEGER"
                        )
                    )
                    connection.execute(
                        text(
                            "ALTER TABLE ai_call_logs "
                            "ADD COLUMN IF NOT EXISTS feedback VARCHAR(10)"
                        )
                    )
                    connection.execute(
                        text(
                            "ALTER TABLE ai_call_logs "
                            "ADD COLUMN IF NOT EXISTS feedback_at TIMESTAMP"
                        )
                    )
                    connection.execute(
                        text(
                            "ALTER TABLE ai_call_logs "
                            "ADD COLUMN IF NOT EXISTS feedback_comment TEXT"
                        )
                    )
            except Exception:
                warning("Failed to migrate ai_call_logs columns", exc_info=True)

    @jwt.unauthorized_loader
    def _jwt_missing_token(_: str) -> tuple[dict, int]:
        return {"error": "Unauthorized."}, 401

    @jwt.invalid_token_loader
    def _jwt_invalid_token(_: str) -> tuple[dict, int]:
        return {"error": "Unauthorized."}, 401

    @jwt.expired_token_loader
    def _jwt_expired_token(*_) -> tuple[dict, int]:
        return {"error": "Unauthorized."}, 401

    @app.errorhandler(RateLimitExceeded)
    def _rate_limit_handler(_: RateLimitExceeded):
        warning("Rate limit exceeded", extra={"path": request.path})
        return jsonify({"error": "Rate limit exceeded. Please try again later."}), 429

    @app.errorhandler(RequestEntityTooLarge)
    def _handle_request_too_large(_: RequestEntityTooLarge):
        return jsonify({"error": "Resume file exceeds the size limit."}), 413

    return app
