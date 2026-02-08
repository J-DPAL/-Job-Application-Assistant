# Job Application Assistant

Job Application Assistant is a full-stack web app and browser extension that helps job seekers manage applications, analyze resumes, and generate tailored responses. It includes a Flask API, a React (Vite) frontend, and a Chrome extension for autofilling job application forms.

## Features

- User authentication with JWT
- Profile management and saved preferences
- Application tracking with dashboard summaries
- Resume upload and analysis (PDF/DOCX)
- AI-generated tailored answers and autofill data
- Feedback capture for AI outputs
- Chrome extension to autofill application forms

## Tech Stack

**Backend**
- Python, Flask, SQLAlchemy, PostgreSQL
- JWT auth, CORS, rate limiting
- OpenAI API integration

**Frontend**
- React, Vite, Tailwind CSS

**Extension**
- Chrome Extension (Manifest V3)

## Project Structure

- backend/: Flask API, database models, AI services
- frontend/: React app
- extension/: Chrome extension for autofill
- docker-compose.yml: local containerized setup

## Quick Start (Docker)

1. Create a .env file in the project root (optional for local dev).
2. Start services:

```
docker compose up --build
```

Frontend: http://localhost:5173
Backend: http://localhost:5000

## Local Development

### Backend

1. Create a virtual environment and install dependencies:

```
python -m venv .venv
. .venv/bin/activate
pip install -r backend/requirements.txt
```

2. Set environment variables (see Configuration below).
3. Run the API:

```
python backend/run.py
```

### Frontend

```
cd frontend
npm install
npm run dev
```

### Extension

1. Open Chrome and go to chrome://extensions
2. Enable Developer mode.
3. Load unpacked and select the extension/ folder.
4. Open the popup, paste your JWT, and set a default job description.

## Configuration

The backend reads configuration from environment variables. In development, .env is loaded when FLASK_ENV=development.

Required in production:
- OPENAI_API_KEY
- SECRET_KEY
- JWT_SECRET_KEY
- CORS_ALLOWED_ORIGINS (comma-separated list, no *)

Common settings:
- DATABASE_URL (default: local Postgres)
- OPENAI_MODEL (default: gpt-4o-mini)
- OPENAI_TEMPERATURE (default: 0.2)
- OPENAI_TIMEOUT (default: 30)
- RESUME_MAX_FILE_SIZE_MB (default: 5)
- RATE_LIMIT_* (resume, answer, autofill)

## Useful Scripts

Frontend:
- npm run dev
- npm run build
- npm run lint
- npm run format

Backend:
- ruff check .
- ruff format .

## Notes

- The API enforces rate limits per user or client IP.
- Resume uploads larger than RESUME_MAX_FILE_SIZE_MB are rejected.
- The extension can sync auth token and job description from the web app.
