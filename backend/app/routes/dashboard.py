"""Dashboard aggregation endpoints."""

from collections import defaultdict

from flask import Blueprint, jsonify
from flask_jwt_extended import get_jwt, jwt_required

from ..models import Application
from ..utils.logger import info, warning

dashboard_bp = Blueprint("dashboard", __name__)


STATUS_ORDER = [
    "Not Submitted",
    "Submitted",
    "Interview Requested",
    "Onsite / Video Interview",
    "Rejected",
    "Offer",
]


@dashboard_bp.get("/dashboard/summary")
@jwt_required()
def dashboard_summary():
    info("GET /api/dashboard/summary start")
    token_user_id = get_jwt().get("user_id")
    if not token_user_id:
        warning("GET /api/dashboard/summary missing user_id in token")
        return jsonify({"error": "Unauthorized."}), 401

    applications = (
        Application.query.filter_by(user_id=token_user_id)
        .order_by(Application.id.asc())
        .all()
    )

    grouped = defaultdict(list)
    for app in applications:
        grouped[app.status].append(
            {
                "id": app.id,
                "company": app.company,
                "role": app.role,
                "status": app.status,
            }
        )

    status_counts = {status: len(grouped.get(status, [])) for status in STATUS_ORDER}
    unknown_statuses = sorted(status for status in grouped.keys() if status not in STATUS_ORDER)

    pipeline = [
        {
            "status": status,
            "count": status_counts[status],
            "applications": grouped.get(status, []),
        }
        for status in STATUS_ORDER
    ]

    if unknown_statuses:
        pipeline.append(
            {
                "status": "Other",
                "count": sum(len(grouped[status]) for status in unknown_statuses),
                "applications": [
                    app
                    for status in unknown_statuses
                    for app in grouped.get(status, [])
                ],
            }
        )

    payload = {
        "status_order": STATUS_ORDER,
        "status_counts": status_counts,
        "pipeline": pipeline,
        "total_applications": len(applications),
    }

    info("GET /api/dashboard/summary success", extra={"user_id": token_user_id})
    return jsonify(payload), 200
