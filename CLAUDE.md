# Prelegal Project

## Overview

This is a SaaS product to allow users to draft legal agreements based on templates in the templates directory.
The user can carry out AI chat in order to establish what document they want and how to fill in the fields.
The available documents are covered in the catalog.json file in the project root, included here:

@catalog.json

The current implementation (PL-5) drafts the Mutual NDA through AI chat, with fake login. The other document types, real authentication and document persistence are not built yet.

## Development process

When instructed to build a feature:
1. Use your Atlassian tools to read the feature instructions from Jira
2. Develop the feature - do not skip any step from the feature-dev 7 step process
3. Thoroughly test the feature with unit tests and integration tests and fix any issues
4. Submit a PR using your github tools

## AI design

When writing code to make calls to LLMs, use your OpenAI API skill to call the `gpt-5.4-mini` model as the inference provider. You should use Structured Outputs so that you can interpret the results and populate fields in the legal document.

There is an OPENAI_API_KEY in the .env file in the project root.

## Technical design

The entire project should be packaged into a Docker container.  
The backend should be in backend/ and be a uv project, using FastAPI.  
The frontend should be in frontend/  
The database should use SUPABASE. SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and SUPABASE_SERVICE_ROLE_KEY are specified in the .env file   
Consider statically building the frontend and serving it via FastAPI, if that will work.  
There should be scripts in scripts/ for:  
```bash
# Mac
scripts/start-mac.sh    # Start
scripts/stop-mac.sh     # Stop

# Linux
scripts/start-linux.sh
scripts/stop-linux.sh

# Windows
scripts/start-windows.ps1
scripts/stop-windows.ps1
```
Backend available at http://localhost:8000

## Color Scheme
- Accent Yellow: `#ecad0a`
- Blue Primary: `#209dd7`
- Purple Secondary: `#753991` (submit buttons)
- Dark Navy: `#032147` (headings)
- Gray Text: `#888888`

## Implementation Status

### Completed (PL-3)
- Next.js Mutual NDA creator: manual form with live preview, rendered from templates/Mutual-NDA.md
- "Print / Save as PDF" via the browser print dialog

### Completed (PL-4)
- Docker multi-stage build (Node frontend + Python backend)
- FastAPI backend with Supabase (`users` table, see backend/schema.sql)
- Next.js static export served by FastAPI at localhost:8000
- Fake login: `/login` page; any email is upserted into Supabase, the password is ignored, the session lives in localStorage
- App shell with the signed-in user and sign out (client-side only)
- Start/stop scripts for Mac, Linux, Windows
- Tests: backend pytest (health, auth, static), frontend tests for session and NDA logic

### Completed (PL-5)
- AI chat replaces the manual NDA form: the AI greets the user, asks about the fields and fills in the live preview
- OpenAI `gpt-5.4-mini` via the Responses API with Structured Outputs (backend/app/ai.py); each turn returns the reply and the complete updated NDA data
- Stateless: the frontend holds the chat history and sends it with the current data every turn
- Tests: mocked chat endpoint tests, a live OpenAI test (skipped without OPENAI_API_KEY), frontend chat helper tests

### Not yet implemented
- Document types other than the Mutual NDA
- Real authentication (password hashing, tokens) and document persistence

### Current API Endpoints
- `POST /api/auth/signin` - Fake sign-in: upserts the user by email and returns `{id, email}`
- `POST /api/chat` - One AI chat turn: takes `{messages, data}`, returns `{reply, data}`; empty `messages` returns the greeting
- `GET /api/health` - Health check
