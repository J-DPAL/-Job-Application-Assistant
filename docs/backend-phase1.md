# Backend Phase 1 Artifacts

## Architecture Diagram

The system architecture diagram is maintained in:
- docs/Job Application Assistant diagram.puml

If you need a rendered image, use a PlantUML renderer to generate a PNG/SVG from the file above.

## Deployment Plan (Local First, Production-Ready Later)

### Local Development

- Use docker compose with three services: postgres, backend, frontend.
- Backend environment variables are loaded from .env (development).
- Ports:
  - Backend: 5000
  - Frontend: 5173
  - Postgres: 5432

### Containerized Local Stack

- Build and run all services using docker compose.
- Backend container uses Python 3.13 slim and installs requirements.
- Frontend container uses Node 20 and runs Vite dev server.

### Production Considerations (Plan)

- Run backend as a production WSGI server (gunicorn or uvicorn workers).
- Move secrets to a managed secret store (not .env).
- Restrict CORS to explicit origins.
- Configure HTTPS termination at a reverse proxy or managed load balancer.
- Use managed Postgres (cloud) instead of local container.

## Logging and Observability Plan

### Logging

- Log all requests at endpoint entry with user context (user_id when available).
- Log AI call success/failure and duration without logging prompts or full outputs.
- Log rate limit violations and validation errors.

### Metrics

- Track counts for users, applications, resume analyses, and AI calls.
- Track AI success vs failure counts and per-agent usage.

### Health Checks

- Provide a simple /health endpoint returning {"status": "ok"}.

### Error Handling

- Return consistent JSON errors with HTTP status codes.
- Handle request size limits for resume uploads.
- Use defensive validation for inputs and AI responses.
