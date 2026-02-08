"""JSON schema for user profile data.

This schema documents the expected shape of profile data stored in User.profile_json.
All fields are optional to preserve backward compatibility with existing profiles.
"""

PROFILE_SCHEMA = {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "title": "UserProfile",
    "type": "object",
    "additionalProperties": True,
    "properties": {
        "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 120,
            "description": "Full name used on applications.",
        },
        "email": {
            "type": "string",
            "format": "email",
            "maxLength": 320,
            "description": "Primary contact email address.",
        },
        "skills": {
            "description": "Skills as a comma-separated string or list of items.",
            "anyOf": [
                {"type": "string", "maxLength": 2000},
                {
                    "type": "array",
                    "items": {"type": "string", "minLength": 1, "maxLength": 100},
                    "maxItems": 200,
                },
            ],
        },
        "experience": {
            "type": "string",
            "maxLength": 5000,
            "description": "Short freeform experience summary.",
        },
        "phone_number": {
            "type": "string",
            "minLength": 7,
            "maxLength": 32,
            "description": "Primary contact phone number.",
        },
        "location": {
            "description": "Location as a string or structured city/country.",
            "anyOf": [
                {"type": "string", "maxLength": 200},
                {
                    "type": "object",
                    "additionalProperties": False,
                    "properties": {
                        "city": {"type": "string", "minLength": 1, "maxLength": 100},
                        "country": {"type": "string", "minLength": 1, "maxLength": 100},
                    },
                },
            ],
        },
        "linkedin_url": {
            "type": "string",
            "format": "uri",
            "maxLength": 300,
            "description": "LinkedIn profile URL.",
        },
        "portfolio_url": {
            "type": "string",
            "format": "uri",
            "maxLength": 300,
            "description": "Portfolio or personal website URL.",
        },
        "github_url": {
            "type": "string",
            "format": "uri",
            "maxLength": 300,
            "description": "GitHub profile URL (optional).",
        },
        "work_authorization": {
            "type": "string",
            "maxLength": 200,
            "description": "Work authorization status (e.g., Citizen, H1B, OPT).",
        },
        "years_of_experience": {
            "type": "number",
            "minimum": 0,
            "maximum": 60,
            "description": "Total years of professional experience.",
        },
        "preferred_roles": {
            "type": "array",
            "items": {"type": "string", "minLength": 1, "maxLength": 120},
            "maxItems": 50,
            "description": "Target role titles for applications.",
        },
        "education": {
            "type": "array",
            "maxItems": 20,
            "description": "Education entries for applications.",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "properties": {
                    "degree": {"type": "string", "minLength": 1, "maxLength": 160},
                    "institution": {"type": "string", "minLength": 1, "maxLength": 200},
                    "year": {"type": "integer", "minimum": 1900, "maximum": 2100},
                },
            },
        },
        "work_experience": {
            "type": "array",
            "maxItems": 50,
            "description": "Work experience entries for applications.",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "properties": {
                    "company": {"type": "string", "minLength": 1, "maxLength": 200},
                    "title": {"type": "string", "minLength": 1, "maxLength": 200},
                    "dates": {"type": "string", "minLength": 1, "maxLength": 120},
                    "description": {"type": "string", "maxLength": 4000},
                },
            },
        },
    },
}
