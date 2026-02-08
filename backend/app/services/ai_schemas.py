"""JSON schemas for AI agent outputs."""

RESUME_ANALYSIS_SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "required": ["match_score", "strengths", "missing_skills", "suggestions"],
    "properties": {
        "match_score": {"type": "number"},
        "strengths": {"type": "array", "items": {"type": "string"}},
        "missing_skills": {"type": "array", "items": {"type": "string"}},
        "suggestions": {"type": "array", "items": {"type": "string"}},
    },
}

TAILORED_ANSWER_SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "required": ["answer"],
    "properties": {
        "answer": {"type": "string"},
    },
}

AUTOFILL_SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "required": [
        "full_name",
        "email",
        "phone",
        "location",
        "linkedin",
        "portfolio",
        "summary",
        "skills",
        "experience_highlights",
        "motivation",
    ],
    "properties": {
        "full_name": {"type": "string"},
        "email": {"type": "string"},
        "phone": {"type": "string"},
        "location": {"type": "string"},
        "linkedin": {"type": "string"},
        "portfolio": {"type": "string"},
        "summary": {"type": "string"},
        "skills": {"type": "array", "items": {"type": "string"}},
        "experience_highlights": {"type": "array", "items": {"type": "string"}},
        "motivation": {"type": "string"},
    },
}
