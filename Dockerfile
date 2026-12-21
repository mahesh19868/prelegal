# Stage 1: build the static Next.js export. templates/ is needed at build time.
FROM node:24-slim AS frontend
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY templates /build/templates
COPY frontend ./
RUN npm run build

# Stage 2: FastAPI backend serving the API and the static frontend.
FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:latest /uv /bin/uv
WORKDIR /app
COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --frozen --no-dev
COPY backend/app ./app
COPY templates/documents.json ./documents.json
COPY --from=frontend /build/frontend/out ./static
ENV PATH="/app/.venv/bin:$PATH" STATIC_DIR=/app/static DOCUMENTS_FILE=/app/documents.json
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
