# prelegal
A platform for drafting common legal agreements

> **Status: Work in progress** — this project is under active development and is expected to be completed by **December 25, 2026** (one week from December 18, 2026).

## Architecture

- `frontend/` - Next.js app, statically exported to `frontend/out`
- `backend/` - FastAPI (uv project) serving `/api/*` and the static frontend
- AI chat - OpenAI `gpt-5.4-mini` with Structured Outputs drafts any of 11 Common Paper documents (`templates/documents.json`) from a conversation
- Database - Supabase (`users` table, see `backend/schema.sql`)
- One Docker image runs everything at http://localhost:8000

Sign-in is a placeholder for now: any email and password brings you into the platform.

## Setup

1. Create `.env` in the project root with `OPENAI_API_KEY`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (the Supabase secret key, `sb_secret_...`). Do not quote values; `docker run --env-file` keeps quotes literally.
2. Run `backend/schema.sql` once in the Supabase SQL Editor.

## Run

```bash
scripts/start-mac.sh       # or start-linux.sh / start-windows.ps1
scripts/stop-mac.sh        # or stop-linux.sh / stop-windows.ps1
```

## Develop and test

```bash
cd frontend && npm install && npm run build && npm test
cd backend && uv run pytest
cd backend && uv run uvicorn app.main:app --reload   # serves ../frontend/out at :8000
```
