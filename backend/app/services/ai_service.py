"""AI service integrations."""

import json
import time
from typing import Any, Dict, List, Optional

from jsonschema import ValidationError, validate

from .. import db
from ..models import AICallLog
from ..utils.logger import error, info, warning
from .ai_schemas import AUTOFILL_SCHEMA, RESUME_ANALYSIS_SCHEMA, TAILORED_ANSWER_SCHEMA
from .openai_client import AIServiceError, call_llm

# Implement AI agent/service calls here.

_DEFAULT_RESUME_ANALYSIS = {
    "match_score": 0,
    "strengths": [],
    "missing_skills": [],
    "suggestions": [],
}

_DEFAULT_TAILORED_ANSWER = (
    "I am interested in this role because it matches the way I like to work: "
    "clear goals, collaboration, and measurable outcomes. In recent projects, I "
    "partnered with teammates to deliver features on tight timelines, documented "
    "tradeoffs, and improved user-facing reliability. I focus on understanding "
    "requirements, communicating progress early, and adapting quickly when priorities "
    "shift. I would bring the same steady, detail-oriented approach here while learning "
    "your stack and contributing to the team’s goals."
)

_DEFAULT_AUTOFILL = {
    "full_name": "",
    "email": "",
    "phone": "",
    "location": "",
    "linkedin": "",
    "portfolio": "",
    "summary": "",
    "skills": [],
    "experience_highlights": [],
    "motivation": "",
}
#
# Contract: Resume-to-Job Description Analysis Agent
# Goal:
# - Compare a candidate's resume with a specific job description and identify
#   alignment, gaps, and recommendations to improve fit.
# Expected Inputs (JSON):
# - resume_text: string (full resume text)
# - job_description_text: string (full job description text)
# - candidate_profile: object (optional) with fields like name, target_role,
#   years_experience, location, and skills
# - preferences: object (optional) with fields like tone, verbosity, and focus_areas
# Output Schema (JSON only; no markdown or extra text):
# {
#   "summary": {
#     "overall_fit_score": number,
#     "fit_summary": string
#   },
#   "matches": {
#     "skills": [string],
#     "experience": [string],
#     "keywords": [string]
#   },
#   "gaps": {
#     "skills": [string],
#     "experience": [string],
#     "keywords": [string]
#   },
#   "recommendations": [
#     {
#       "area": string,
#       "action": string,
#       "priority": "low" | "medium" | "high"
#     }
#   ]
# }
# Requirement: The AI must return ONLY valid JSON matching the schema above.


def analyze_resume(
    resume_text: str,
    job_description_text: str,
    candidate_profile: Optional[Dict[str, Any]] = None,
    preferences: Optional[Dict[str, Any]] = None,
    user_id: Optional[int] = None,
) -> tuple[Dict[str, Any], Optional[Dict[str, Any]], Optional[int]]:
    """Analyze resume vs job description using an external AI service.

    Replace this placeholder with a real OpenAI call that returns the
    response schema required by the API.
    """
    prompt = build_resume_analysis_prompt(resume_text, job_description_text)

    start_time = time.monotonic()
    retries = 0
    ai_error: Optional[Dict[str, Any]] = None
    for attempt in range(2):
        try:
            raw = call_llm(prompt)
            parsed = _parse_json_response(raw)
            sanitized = _sanitize_resume_analysis(parsed)
            validate(instance=sanitized, schema=RESUME_ANALYSIS_SCHEMA)
            duration = time.monotonic() - start_time
            info(
                "AI request complete",
                extra={
                    "agent": "resume_analysis",
                    "success": True,
                    "retries": retries,
                    "duration_ms": int(duration * 1000),
                },
            )
            call_id = _record_ai_call(
                "resume_analysis", True, retries, int(duration * 1000), user_id
            )
            return sanitized, None, call_id
        except (json.JSONDecodeError, ValidationError):
            retries = attempt + 1
            warning("Resume analysis AI validation failed")
            ai_error = _ai_error_payload(
                "invalid_response",
                "AI returned an invalid response. Please try again.",
                True,
            )
            continue
        except AIServiceError as exc:
            retries = attempt + 1
            ai_error = exc.to_dict()
            error("Resume analysis AI error", exc_info=True)
            if not exc.retryable:
                break
        except Exception:
            retries = attempt + 1
            ai_error = _ai_error_payload(
                "unknown",
                "AI request failed. Please try again.",
                True,
            )
            error("Resume analysis AI error", exc_info=True)
            break

    duration = time.monotonic() - start_time
    info(
        "AI request complete",
        extra={
            "agent": "resume_analysis",
            "success": False,
            "retries": retries,
            "duration_ms": int(duration * 1000),
        },
    )
    call_id = _record_ai_call("resume_analysis", False, retries, int(duration * 1000), user_id)
    warning("Resume analysis fallback used")
    return _sanitize_resume_analysis({}), ai_error, call_id


#
# Contract: Tailored Answer Generation Agent
# Goal:
# - Generate tailored responses to application questions using resume context
#   and job description alignment.
# Expected Inputs (JSON):
# - question: string (single application question)
# - resume_text: string (full resume text)
# - job_description_text: string (full job description text)
# - analysis: object (optional) from the analysis agent output
# - constraints: object (optional) with fields like max_words, tone, and format
# Output Schema (JSON only; no markdown or extra text):
# {
#   "question": string,
#   "answer": string,
#   "metadata": {
#     "word_count": number,
#     "tone": string,
#     "highlights": [string]
#   }
# }
# Requirement: The AI must return ONLY valid JSON matching the schema above.


def generate_tailored_answer(
    question: str,
    resume_text: Optional[str] = None,
    job_description_text: Optional[str] = None,
    analysis: Optional[Dict[str, Any]] = None,
    constraints: Optional[Dict[str, Any]] = None,
    user_id: Optional[int] = None,
) -> tuple[Dict[str, Any], Optional[Dict[str, Any]], Optional[int]]:
    """Generate a tailored answer using an external AI service.

    Replace this placeholder with a real OpenAI call that returns the
    response schema required by the API.
    """
    if not job_description_text:
        raise ValueError("Job description is required for answer generation.")

    profile_context = {
        "resume_text": resume_text,
        "analysis": analysis,
        **(constraints or {}),
    }

    prompt = build_tailored_answer_prompt(question, profile_context, job_description_text)

    start_time = time.monotonic()
    retries = 0
    ai_error: Optional[Dict[str, Any]] = None
    for attempt in range(2):
        try:
            raw = call_llm(prompt)
            parsed = _parse_json_response(raw)
            sanitized = _sanitize_tailored_answer(parsed)
            validate(instance=sanitized, schema=TAILORED_ANSWER_SCHEMA)
            duration = time.monotonic() - start_time
            info(
                "AI request complete",
                extra={
                    "agent": "tailored_answer",
                    "success": True,
                    "retries": retries,
                    "duration_ms": int(duration * 1000),
                },
            )
            call_id = _record_ai_call(
                "tailored_answer", True, retries, int(duration * 1000), user_id
            )
            return sanitized, None, call_id
        except (json.JSONDecodeError, ValidationError):
            retries = attempt + 1
            warning("Tailored answer AI validation failed")
            ai_error = _ai_error_payload(
                "invalid_response",
                "AI returned an invalid response. Please try again.",
                True,
            )
            continue
        except AIServiceError as exc:
            retries = attempt + 1
            ai_error = exc.to_dict()
            error("Tailored answer AI error", exc_info=True)
            if not exc.retryable:
                break
        except Exception:
            retries = attempt + 1
            ai_error = _ai_error_payload(
                "unknown",
                "AI request failed. Please try again.",
                True,
            )
            error("Tailored answer AI error", exc_info=True)
            break

    duration = time.monotonic() - start_time
    info(
        "AI request complete",
        extra={
            "agent": "tailored_answer",
            "success": False,
            "retries": retries,
            "duration_ms": int(duration * 1000),
        },
    )
    call_id = _record_ai_call("tailored_answer", False, retries, int(duration * 1000), user_id)
    warning("Tailored answer fallback used")
    return {"answer": _DEFAULT_TAILORED_ANSWER}, ai_error, call_id


def generate_autofill_suggestions(
    profile: Dict[str, Any],
    job_details: Optional[Dict[str, Any]] = None,
    user_id: Optional[int] = None,
) -> tuple[Dict[str, Any], Optional[Dict[str, Any]], Optional[int]]:
    """Generate autofill suggestions for job application forms."""
    prompt = build_autofill_prompt(profile, job_details or {})

    start_time = time.monotonic()
    retries = 0
    ai_error: Optional[Dict[str, Any]] = None
    for attempt in range(2):
        try:
            raw = call_llm(prompt)
            parsed = _parse_json_response(raw)
            sanitized = _sanitize_autofill(parsed, profile, job_details or {})
            validate(instance=sanitized, schema=AUTOFILL_SCHEMA)
            duration = time.monotonic() - start_time
            info(
                "AI request complete",
                extra={
                    "agent": "autofill_agent",
                    "success": True,
                    "retries": retries,
                    "duration_ms": int(duration * 1000),
                },
            )
            call_id = _record_ai_call(
                "autofill_agent", True, retries, int(duration * 1000), user_id
            )
            return sanitized, None, call_id
        except (json.JSONDecodeError, ValidationError):
            retries = attempt + 1
            warning("Autofill AI validation failed")
            ai_error = _ai_error_payload(
                "invalid_response",
                "AI returned an invalid response. Please try again.",
                True,
            )
            continue
        except AIServiceError as exc:
            retries = attempt + 1
            ai_error = exc.to_dict()
            error("Autofill AI error", exc_info=True)
            if not exc.retryable:
                break
        except Exception:
            retries = attempt + 1
            ai_error = _ai_error_payload(
                "unknown",
                "AI request failed. Please try again.",
                True,
            )
            error("Autofill AI error", exc_info=True)
            break

    duration = time.monotonic() - start_time
    info(
        "AI request complete",
        extra={
            "agent": "autofill_agent",
            "success": False,
            "retries": retries,
            "duration_ms": int(duration * 1000),
        },
    )
    call_id = _record_ai_call(
        "autofill_agent", False, retries, int(duration * 1000), user_id
    )
    warning("Autofill fallback used")
    return _sanitize_autofill({}, profile, job_details or {}), ai_error, call_id


def _ai_error_payload(code: str, message: str, retryable: bool) -> Dict[str, Any]:
    return {
        "type": "ai_error",
        "code": code,
        "message": message,
        "retryable": retryable,
    }


def _parse_json_response(raw: str) -> Dict[str, Any]:
    """Parse a JSON-only response, with a safe fallback extraction."""
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        start = raw.find("{")
        end = raw.rfind("}")
        if start == -1 or end == -1 or end <= start:
            raise
        return json.loads(raw[start : end + 1])


def _sanitize_resume_analysis(payload: Dict[str, Any]) -> Dict[str, Any]:
    result = dict(_DEFAULT_RESUME_ANALYSIS)
    if not isinstance(payload, dict):
        return result

    match_score = payload.get("match_score")
    if isinstance(match_score, (int, float)):
        result["match_score"] = max(0, min(100, float(match_score)))

    result["strengths"] = _string_list(payload.get("strengths"))
    result["missing_skills"] = _string_list(payload.get("missing_skills"))
    result["suggestions"] = _string_list(payload.get("suggestions"))

    return result


def _sanitize_tailored_answer(payload: Dict[str, Any]) -> Dict[str, Any]:
    answer = ""
    if isinstance(payload, dict):
        value = payload.get("answer")
        if isinstance(value, str):
            answer = value.strip()

    if not answer:
        answer = _DEFAULT_TAILORED_ANSWER

    answer = _enforce_word_range(answer, 120, 180)
    return {"answer": answer}


def _sanitize_autofill(
    payload: Dict[str, Any],
    profile: Optional[Dict[str, Any]],
    job_details: Optional[Dict[str, Any]],
) -> Dict[str, Any]:
    result = dict(_DEFAULT_AUTOFILL)
    profile = profile or {}
    job_details = job_details or {}

    def pick_string(value: Any) -> str:
        return value.strip() if isinstance(value, str) else ""

    def pick_profile_string(*keys: str) -> str:
        for key in keys:
            value = pick_string(profile.get(key))
            if value:
                return value
        return ""

    def format_location(value: Any) -> str:
        if isinstance(value, dict):
            city = pick_string(value.get("city"))
            country = pick_string(value.get("country"))
            return ", ".join(part for part in [city, country] if part)
        return pick_string(value)

    if isinstance(payload, dict):
        result["full_name"] = pick_string(payload.get("full_name"))
        result["email"] = pick_string(payload.get("email"))
        result["phone"] = pick_string(payload.get("phone"))
        result["location"] = pick_string(payload.get("location"))
        result["linkedin"] = pick_string(payload.get("linkedin"))
        result["portfolio"] = pick_string(payload.get("portfolio"))
        result["summary"] = pick_string(payload.get("summary"))
        result["skills"] = _string_list(payload.get("skills"))
        result["experience_highlights"] = _string_list(
            payload.get("experience_highlights")
        )
        result["motivation"] = pick_string(payload.get("motivation"))

    if not result["full_name"]:
        result["full_name"] = pick_profile_string("name", "full_name")
    if not result["email"]:
        result["email"] = pick_profile_string("email")
    if not result["phone"]:
        result["phone"] = pick_profile_string("phone_number", "phone")
    if not result["location"]:
        result["location"] = format_location(profile.get("location"))
    if not result["linkedin"]:
        result["linkedin"] = pick_profile_string("linkedin_url", "linkedin")
    if not result["portfolio"]:
        result["portfolio"] = pick_profile_string("portfolio_url", "portfolio")
    if not result["summary"]:
        result["summary"] = pick_profile_string("summary", "experience")
    if not result["skills"]:
        result["skills"] = _parse_skills(profile.get("skills"))
    if not result["experience_highlights"]:
        experience = pick_string(profile.get("experience"))
        if experience:
            result["experience_highlights"] = [experience]
    if not result["motivation"]:
        role = pick_string(job_details.get("role"))
        company = pick_string(job_details.get("company"))
        if role or company:
            target = " at ".join([part for part in [role, company] if part])
            result["motivation"] = (
                f"Interested in the {target} role because it aligns with my background."
            )
        else:
            result["motivation"] = (
                "Interested in this role because it aligns with my background."
            )

    return result


def _enforce_word_range(text: str, min_words: int, max_words: int) -> str:
    words = text.split()
    if len(words) > max_words:
        return " ".join(words[:max_words])
    if len(words) < min_words:
        return _DEFAULT_TAILORED_ANSWER
    return text


def _string_list(value: Any) -> List[str]:
    if isinstance(value, list):
        return [item for item in value if isinstance(item, str) and item.strip()]
    return []


def _parse_skills(value: Any) -> List[str]:
    if isinstance(value, list):
        return _string_list(value)
    if isinstance(value, str):
        return [item.strip() for item in value.split(",") if item.strip()]
    return []


def _record_ai_call(
    agent: str,
    success: bool,
    retries: int,
    duration_ms: int,
    user_id: Optional[int] = None,
) -> Optional[int]:
    """Persist AI usage metrics without storing prompts or responses."""
    try:
        record = AICallLog(
            agent=agent,
            user_id=user_id,
            success=success,
            retries=retries,
            duration_ms=duration_ms,
        )
        db.session.add(record)
        db.session.commit()
        return record.id
    except Exception:
        db.session.rollback()
        warning("Failed to record AI usage metrics")
        return None


def build_resume_analysis_prompt(resume_text: str, job_description_text: str) -> str:
    """Build a deterministic prompt for resume vs job description analysis."""
    return (
        "You are an objective hiring analyst. "
        "Evaluate the resume against the job description and respond ONLY with valid JSON. "
        "Do not include explanations, markdown, or extra text.\n\n"
        "Scoring rubric:\n"
        "- 90-100: Excellent match (strong skills/experience alignment)\n"
        "- 70-89: Good match (most requirements met, some gaps)\n"
        "- 50-69: Partial match (key gaps present)\n"
        "- 0-49: Poor match (insufficient alignment)\n\n"
        "Return JSON with this exact schema and no additional properties:\n"
        "{\n"
        '  "match_score": number,\n'
        '  "strengths": string[],\n'
        '  "missing_skills": string[],\n'
        '  "suggestions": string[]\n'
        "}\n\n"
        "Resume:\n"
        f"{resume_text}\n\n"
        "Job Description:\n"
        f"{job_description_text}\n"
    )


def build_tailored_answer_prompt(
    question: str,
    user_profile: Dict[str, Any],
    job_description_text: str,
) -> str:
    """Build a deterministic prompt for tailored answer generation."""
    profile_json = json.dumps(user_profile or {}, ensure_ascii=True)

    return (
        "You are a professional career coach writing a job application answer. "
        "Write a concise, specific response using the user's profile and the job description. "
        "Use a professional tone, avoid buzzwords, and include concrete examples. "
        "The response must be 120-180 words. "
        'Return ONLY valid JSON with the exact schema {"answer": "string"}. '
        "Do not include markdown, explanations, or extra keys.\n\n"
        "User profile (JSON):\n"
        f"{profile_json}\n\n"
        "Job description:\n"
        f"{job_description_text}\n\n"
        "Question:\n"
        f"{question}\n"
    )


def build_autofill_prompt(profile: Dict[str, Any], job_details: Dict[str, Any]) -> str:
    """Build a deterministic prompt for job application autofill output."""
    profile_json = json.dumps(profile or {}, ensure_ascii=True)
    job_json = json.dumps(job_details or {}, ensure_ascii=True)

    return (
        "You are an assistant generating job application autofill values. "
        "Use the candidate profile and job details. "
        "Return ONLY valid JSON with the exact schema below. "
        "Do not include markdown, explanations, or extra keys.\n\n"
        "Schema:\n"
        "{\n"
        '  "full_name": "string",\n'
        '  "email": "string",\n'
        '  "phone": "string",\n'
        '  "location": "string",\n'
        '  "linkedin": "string",\n'
        '  "portfolio": "string",\n'
        '  "summary": "string",\n'
        '  "skills": ["string"],\n'
        '  "experience_highlights": ["string"],\n'
        '  "motivation": "string"\n'
        "}\n\n"
        "Candidate profile (JSON):\n"
        f"{profile_json}\n\n"
        "Job details (JSON):\n"
        f"{job_json}\n"
    )
