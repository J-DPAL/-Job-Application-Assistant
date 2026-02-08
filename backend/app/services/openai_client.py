"""Centralized OpenAI client wrapper."""

import os
from typing import Optional

from openai import OpenAI

try:  # pragma: no cover - optional depending on OpenAI version
    from openai import APIConnectionError, APIStatusError, APITimeoutError, RateLimitError
except ImportError:  # pragma: no cover
    APIConnectionError = None
    APITimeoutError = None
    APIStatusError = None
    RateLimitError = None


class AIServiceError(Exception):
    """Structured AI error for consistent API responses."""

    def __init__(self, code: str, message: str, retryable: bool) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.retryable = retryable

    def to_dict(self) -> dict:
        return {
            "type": "ai_error",
            "code": self.code,
            "message": self.message,
            "retryable": self.retryable,
        }


def _get_client() -> OpenAI:
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        raise AIServiceError("invalid_input", "Missing OpenAI API key.", False)

    timeout = _get_timeout()
    return OpenAI(api_key=api_key, timeout=timeout)


def _get_model() -> str:
    return os.getenv("OPENAI_MODEL", "gpt-4o-mini")


def _get_temperature() -> float:
    try:
        return float(os.getenv("OPENAI_TEMPERATURE", "0.2"))
    except ValueError:
        return 0.2


def _get_timeout() -> int:
    try:
        return int(os.getenv("OPENAI_TIMEOUT", "30"))
    except ValueError:
        return 30


def call_llm(prompt: str) -> str:
    """Call the OpenAI API with a prompt and return the text output.

    This function intentionally avoids logging sensitive content.
    """
    if not prompt:
        raise AIServiceError("invalid_input", "Prompt is required.", False)

    client = _get_client()
    model = _get_model()
    temperature = _get_temperature()

    try:
        response = client.responses.create(
            model=model,
            input=prompt,
            temperature=temperature,
        )
    except Exception as exc:
        raise _map_openai_error(exc) from exc

    output_text = response.output_text if hasattr(response, "output_text") else None
    if not output_text:
        raise AIServiceError("invalid_response", "AI response was empty.", True)

    return output_text


def _map_openai_error(exc: Exception) -> AIServiceError:
    if RateLimitError is not None and isinstance(exc, RateLimitError):
        return AIServiceError("quota", "AI quota exceeded. Please try again later.", True)
    if APITimeoutError is not None and isinstance(exc, APITimeoutError):
        return AIServiceError("timeout", "AI request timed out. Please try again.", True)
    if APIConnectionError is not None and isinstance(exc, APIConnectionError):
        return AIServiceError("timeout", "AI service is unavailable. Please try again.", True)
    if APIStatusError is not None and isinstance(exc, APIStatusError):
        status_code: Optional[int] = getattr(exc, "status_code", None)
        if status_code == 429:
            return AIServiceError("quota", "AI quota exceeded. Please try again later.", True)
        if status_code == 400:
            return AIServiceError("invalid_input", "AI request was rejected.", False)

    return AIServiceError("unknown", "AI request failed. Please try again.", True)
