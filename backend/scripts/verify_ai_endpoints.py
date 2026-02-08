"""Manual verification script for AI endpoints."""

from __future__ import annotations

import json
import os
import tempfile
import urllib.error
import urllib.request
import uuid
from typing import Any, Dict, Iterable, Tuple

BASE_URL = os.getenv("API_BASE_URL", "http://localhost:5000")
DEFAULT_JOB_DESCRIPTION = "Backend engineer role working on APIs and data models."
DEFAULT_QUESTION = "Tell us about a project you are proud of."


def _request_json(
    method: str,
    path: str,
    payload: Dict[str, Any],
    token: str | None = None,
) -> Dict[str, Any]:
    url = f"{BASE_URL}{path}"
    data = json.dumps(payload).encode("utf-8")
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _request_multipart(
    path: str,
    fields: Dict[str, str],
    files: Iterable[Tuple[str, str, str, bytes]],
    token: str | None = None,
) -> Dict[str, Any]:
    url = f"{BASE_URL}{path}"
    boundary = f"----Boundary{uuid.uuid4().hex}"
    body_parts: list[bytes] = []
    for name, value in fields.items():
        body_parts.extend(
            [
                f"--{boundary}\r\n".encode("utf-8"),
                f'Content-Disposition: form-data; name="{name}"\r\n\r\n'.encode(
                    "utf-8"
                ),
                value.encode("utf-8"),
                b"\r\n",
            ]
        )

    for field_name, filename, content_type, content in files:
        body_parts.extend(
            [
                f"--{boundary}\r\n".encode("utf-8"),
                (
                    f"Content-Disposition: form-data; name=\"{field_name}\"; "
                    f"filename=\"{filename}\"\r\n"
                ).encode("utf-8"),
                f"Content-Type: {content_type}\r\n\r\n".encode("utf-8"),
                content,
                b"\r\n",
            ]
        )

    body_parts.append(f"--{boundary}--\r\n".encode("utf-8"))
    body = b"".join(body_parts)
    headers = {"Content-Type": f"multipart/form-data; boundary={boundary}"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, data=body, headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _create_temp_resume() -> Tuple[str, bytes]:
    pdf_bytes = (
        b"%PDF-1.4\n"
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n"
        b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
        b"/Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n"
        b"4 0 obj\n<< /Length 48 >>\nstream\nBT /F1 24 Tf 72 720 Td "
        b"(Sample Resume) Tj ET\nendstream\nendobj\n"
        b"5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n"
        b"xref\n0 6\n0000000000 65535 f\n"
        b"0000000010 00000 n\n0000000064 00000 n\n0000000117 00000 n\n"
        b"0000000270 00000 n\n0000000379 00000 n\n"
        b"trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n479\n%%EOF\n"
    )

    temp = tempfile.NamedTemporaryFile(delete=False, suffix=".pdf")
    temp.write(pdf_bytes)
    temp.flush()
    temp.close()
    return temp.name, pdf_bytes


def _detect_content_type(resume_path: str) -> str:
    lower = resume_path.lower()
    if lower.endswith(".docx"):
        return "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    return "application/pdf"


def _register_or_login(email: str, password: str) -> Tuple[int, str]:
    try:
        response = _request_json(
            "POST",
            "/api/auth/register",
            {"email": email, "display_name": "Demo User", "password": password},
        )
        user_id = int(response["user_id"])
    except urllib.error.HTTPError as exc:
        if exc.code != 409:
            payload = exc.read().decode("utf-8")
            raise ValueError(f"Registration failed: {payload}") from exc
        user_id = 0

    login_response = _request_json(
        "POST",
        "/api/auth/login",
        {"email": email, "password": password},
    )
    token = login_response.get("access_token")
    if not token:
        raise ValueError("Login response missing access_token.")

    if not user_id:
        user_id = int(login_response.get("user_id"))

    return user_id, token


def _ensure_auth() -> Tuple[int, str]:
    email = os.getenv("USER_EMAIL")
    password = os.getenv("USER_PASSWORD")
    if not email or not password:
        suffix = uuid.uuid4().hex[:8]
        email = email or f"demo-{suffix}@example.com"
        password = password or f"demo-{suffix}-Pass!"

    return _register_or_login(email, password)


def _validate_resume_response(data: Dict[str, Any]) -> None:
    required = {"match_score", "strengths", "missing_skills", "suggestions"}
    if not required.issubset(data.keys()):
        raise ValueError("Resume analysis response missing required fields.")


def _validate_answer_response(data: Dict[str, Any]) -> None:
    if "answer" not in data or not isinstance(data["answer"], str):
        raise ValueError("Tailored answer response missing 'answer' string.")


def _call_endpoints(
    user_id: int,
    token: str,
    resume_path: str,
) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    with open(resume_path, "rb") as handle:
        resume_bytes = handle.read()
    content_type = _detect_content_type(resume_path)

    resume_payload = {
        "user_id": str(user_id),
        "job_description": os.getenv("JOB_DESCRIPTION", DEFAULT_JOB_DESCRIPTION),
    }
    resume_response = _request_multipart(
        "/api/resume/analyze",
        resume_payload,
        files=[("resume", os.path.basename(resume_path), content_type, resume_bytes)],
        token=token,
    )
    _validate_resume_response(resume_response)

    answer_payload = {
        "user_id": user_id,
        "job_description": os.getenv("JOB_DESCRIPTION", DEFAULT_JOB_DESCRIPTION),
        "question": os.getenv("QUESTION", DEFAULT_QUESTION),
    }
    answer_response = _request_json(
        "POST", "/api/generate/answer", answer_payload, token=token
    )
    _validate_answer_response(answer_response)

    return resume_response, answer_response


def main() -> None:
    temp_path = None
    try:
        user_id, token = _ensure_auth()
        resume_path = os.getenv("RESUME_PATH")
        if not resume_path:
            temp_path, _ = _create_temp_resume()
            resume_path = temp_path
        elif not os.path.isfile(resume_path):
            raise ValueError(f"RESUME_PATH does not exist: {resume_path}")

        first_resume, first_answer = _call_endpoints(user_id, token, resume_path)
        second_resume, second_answer = _call_endpoints(user_id, token, resume_path)

        if set(first_resume.keys()) != set(second_resume.keys()):
            raise ValueError("Resume analysis response keys are inconsistent.")
        if set(first_answer.keys()) != set(second_answer.keys()):
            raise ValueError("Tailored answer response keys are inconsistent.")

        print("Resume analysis response:")
        print(json.dumps(first_resume, indent=2))
        print("\nTailored answer response:")
        print(json.dumps(first_answer, indent=2))
        print("\nVerification complete.")
    except urllib.error.HTTPError as exc:
        payload = exc.read().decode("utf-8")
        print(f"HTTP error {exc.code}: {payload}")
        raise SystemExit(1) from exc
    except Exception as exc:
        print(f"Verification failed: {exc}")
        raise SystemExit(1) from exc
    finally:
        if temp_path and os.path.isfile(temp_path):
            os.unlink(temp_path)


if __name__ == "__main__":
    main()
