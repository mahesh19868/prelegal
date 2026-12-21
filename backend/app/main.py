"""FastAPI entry point: serves the API under /api and the static frontend at /."""

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.routers import auth, chat, health

app = FastAPI(title="Prelegal")
app.include_router(health.router)
app.include_router(auth.router)
app.include_router(chat.router)
app.mount("/", StaticFiles(directory=get_settings().static_dir, html=True), name="static")
