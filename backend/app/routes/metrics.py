"""Dashboard metrics endpoints."""

from flask import Blueprint, jsonify
from sqlalchemy import func

from .. import db
from ..models import AICallLog, Application, ResumeAnalysis, User
from ..utils.logger import info

metrics_bp = Blueprint("metrics", __name__)


def _to_iso(value):
    return value.isoformat() if value else None


@metrics_bp.get("/metrics/summary")
def metrics_summary():
    info("GET /api/metrics/summary start")
    total_users = db.session.query(func.count(User.id)).scalar() or 0
    total_applications = db.session.query(func.count(Application.id)).scalar() or 0
    total_resume_analyses = db.session.query(func.count(ResumeAnalysis.id)).scalar() or 0
    total_ai_calls = db.session.query(func.count(AICallLog.id)).scalar() or 0

    payload = {
        "total_users": total_users,
        "total_applications": total_applications,
        "total_resume_analyses": total_resume_analyses,
        "total_ai_calls": total_ai_calls,
        "total_records": total_users + total_applications + total_resume_analyses,
    }
    info("GET /api/metrics/summary success")
    return jsonify(payload), 200


@metrics_bp.get("/metrics/recent")
def metrics_recent():
    info("GET /api/metrics/recent start")
    recent_users = User.query.order_by(User.created_at.desc()).limit(5).all()
    recent_apps = Application.query.order_by(Application.created_at.desc()).limit(5).all()
    recent_analyses = ResumeAnalysis.query.order_by(ResumeAnalysis.created_at.desc()).limit(5).all()

    items = []
    items.extend(
        {
            "type": "user",
            "id": user.id,
            "created_at": _to_iso(user.created_at),
        }
        for user in recent_users
    )
    items.extend(
        {
            "type": "application",
            "id": app.id,
            "created_at": _to_iso(app.created_at),
        }
        for app in recent_apps
    )
    items.extend(
        {
            "type": "resume_analysis",
            "id": analysis.id,
            "created_at": _to_iso(analysis.created_at),
        }
        for analysis in recent_analyses
    )

    items = [item for item in items if item["created_at"]]
    items.sort(key=lambda item: item["created_at"], reverse=True)

    info("GET /api/metrics/recent success", extra={"count": len(items[:5])})
    return jsonify({"items": items[:5]}), 200


@metrics_bp.get("/metrics/ai-usage")
def metrics_ai_usage():
    info("GET /api/metrics/ai-usage start")
    total_calls = db.session.query(func.count(AICallLog.id)).scalar() or 0
    success_calls = (
        db.session.query(func.count(AICallLog.id)).filter(AICallLog.success.is_(True)).scalar() or 0
    )
    failed_calls = total_calls - success_calls

    by_agent = (
        db.session.query(AICallLog.agent, func.count(AICallLog.id)).group_by(AICallLog.agent).all()
    )

    payload = {
        "total_calls": total_calls,
        "success_calls": success_calls,
        "failed_calls": failed_calls,
        "by_agent": {agent: count for agent, count in by_agent},
    }

    info("GET /api/metrics/ai-usage success")
    return jsonify(payload), 200
