"""Application configuration."""

import os
from datetime import timedelta
from pathlib import Path

from dotenv import find_dotenv, load_dotenv


def _load_environment() -> None:
    env_name = os.getenv("FLASK_ENV", "production")
    if env_name != "development":
        return

    env_path = find_dotenv(filename=".env", usecwd=True)
    if env_path:
        load_dotenv(dotenv_path=Path(env_path))


def _parse_cors_origins(raw_value: str | None, env_name: str) -> list[str]:
    if raw_value:
        return [origin.strip() for origin in raw_value.split(",") if origin.strip()]

    if env_name == "development":
        return ["http://localhost:5173"]

    return []


class Config:
    """Base configuration class.

    The Flask app factory will call app.config.from_object(Config) to load
    these values at startup.
    """

    ENV = os.getenv("FLASK_ENV", "production")
    DEBUG = os.getenv("FLASK_DEBUG", "0") == "1"
    SECRET_KEY = os.getenv("SECRET_KEY", "change-me")

    # SQLAlchemy configuration for PostgreSQL connections.
    SQLALCHEMY_DATABASE_URI = os.getenv(
        "DATABASE_URL",
        "postgresql+psycopg2://postgres:postgres@localhost:5432/job_app_assistant",
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", SECRET_KEY)
    try:
        jwt_minutes = int(os.getenv("JWT_ACCESS_TOKEN_EXPIRES_MINUTES", "60"))
    except ValueError:
        jwt_minutes = 60
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=jwt_minutes)

    CORS_ALLOWED_ORIGINS = _parse_cors_origins(os.getenv("CORS_ALLOWED_ORIGINS"), ENV)

    RATE_LIMIT_STORAGE_URI = os.getenv("RATE_LIMIT_STORAGE_URI", "memory://")
    RATE_LIMIT_RESUME = os.getenv("RATE_LIMIT_RESUME", "5 per minute")
    RATE_LIMIT_ANSWER = os.getenv("RATE_LIMIT_ANSWER", "8 per minute")
    RATE_LIMIT_AUTOFILL = os.getenv("RATE_LIMIT_AUTOFILL", "6 per minute")

    try:
        resume_size_mb = int(os.getenv("RESUME_MAX_FILE_SIZE_MB", "5"))
    except ValueError:
        resume_size_mb = 5
    RESUME_MAX_FILE_SIZE_MB = resume_size_mb
    RESUME_MAX_FILE_SIZE_BYTES = resume_size_mb * 1024 * 1024
    MAX_CONTENT_LENGTH = RESUME_MAX_FILE_SIZE_BYTES

    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "").strip()
    OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

    try:
        OPENAI_TEMPERATURE = float(os.getenv("OPENAI_TEMPERATURE", "0.2"))
    except ValueError:
        OPENAI_TEMPERATURE = 0.2

    try:
        OPENAI_TIMEOUT = int(os.getenv("OPENAI_TIMEOUT", "30"))
    except ValueError:
        OPENAI_TIMEOUT = 30

    @staticmethod
    def validate() -> None:
        env_name = os.getenv("FLASK_ENV", "production")
        missing = []

        if env_name != "development" and not Config.OPENAI_API_KEY:
            missing.append("OPENAI_API_KEY")

        if env_name != "development":
            default_secret = "change-me"
            if Config.SECRET_KEY == default_secret:
                missing.append("SECRET_KEY")
            if Config.JWT_SECRET_KEY == default_secret:
                missing.append("JWT_SECRET_KEY")

            if not Config.CORS_ALLOWED_ORIGINS:
                missing.append("CORS_ALLOWED_ORIGINS")
            elif any(origin.strip() == "*" for origin in Config.CORS_ALLOWED_ORIGINS):
                raise RuntimeError(
                    "CORS_ALLOWED_ORIGINS cannot include '*' in production. "
                    "Provide explicit origins instead."
                )

        if missing:
            missing_list = ", ".join(sorted(set(missing)))
            raise RuntimeError(
                "Missing required environment variables: "
                f"{missing_list}. Configure them before starting the app."
            )


_load_environment()
