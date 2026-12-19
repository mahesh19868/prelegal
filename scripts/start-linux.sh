#!/usr/bin/env bash
# Build and start Prelegal in Docker at http://localhost:8000
set -e
cd "$(dirname "$0")/.."
docker build -t prelegal .
docker rm -f prelegal >/dev/null 2>&1 || true
docker run -d --name prelegal --env-file .env -p 8000:8000 prelegal
echo "Prelegal is running at http://localhost:8000"
