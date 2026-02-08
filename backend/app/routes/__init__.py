"""Route blueprints and registration."""

from flask import Flask

from .answers import answers_bp
from .applications import applications_bp
from .auth import auth_bp
from .autofill import autofill_bp
from .dashboard import dashboard_bp
from .feedback import feedback_bp
from .health import health_bp
from .metrics import metrics_bp
from .profile import profile_bp
from .resume import resume_bp
from .users import users_bp


def register_blueprints(app: Flask) -> None:
    """Register all route blueprints on the Flask app."""
    app.register_blueprint(users_bp, url_prefix="/api")
    app.register_blueprint(resume_bp, url_prefix="/api/resume")
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(answers_bp, url_prefix="/api/generate")
    app.register_blueprint(autofill_bp, url_prefix="/api/generate")
    app.register_blueprint(profile_bp, url_prefix="/api")
    app.register_blueprint(applications_bp, url_prefix="/api")
    app.register_blueprint(dashboard_bp, url_prefix="/api")
    app.register_blueprint(feedback_bp, url_prefix="/api")
    app.register_blueprint(metrics_bp, url_prefix="/api")
    app.register_blueprint(health_bp)
