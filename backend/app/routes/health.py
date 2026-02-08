"""Health check endpoint."""

from flask import Blueprint, jsonify

from ..utils.logger import info

health_bp = Blueprint("health", __name__)


@health_bp.get("/health")
def health_check():
    """Confirm the service is running."""
    info("GET /health start")
    info("GET /health success")
    return jsonify({"status": "ok"}), 200
