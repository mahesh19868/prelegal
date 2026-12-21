"""Shared fixtures: point the app at test static files and fake Supabase and OpenAI clients."""

import os
from pathlib import Path

os.environ["STATIC_DIR"] = str(Path(__file__).parent / "static")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.ai import get_openai  # noqa: E402
from app.db import get_supabase  # noqa: E402
from app.main import app  # noqa: E402


class FakeSupabase:
    """Records upserts and echoes them back as Supabase would, with a generated id."""

    def __init__(self):
        self.upserts = []

    def table(self, name):
        self.table_name = name
        return self

    def upsert(self, row, on_conflict):
        self.upserts.append((self.table_name, row, on_conflict))
        self.data = [{"id": "00000000-0000-0000-0000-000000000001", **row, "created_at": "2026-12-19T00:00:00Z"}]
        return self

    def execute(self):
        return self


@pytest.fixture
def fake_db():
    db = FakeSupabase()
    app.dependency_overrides[get_supabase] = lambda: db
    yield db
    app.dependency_overrides.clear()


class FakeOpenAI:
    """Records responses.parse calls and returns a canned structured reply."""

    def __init__(self):
        self.calls = []
        self.responses = self
        self.output_parsed = None

    def parse(self, **kwargs):
        self.calls.append(kwargs)
        return self


@pytest.fixture
def fake_openai():
    ai = FakeOpenAI()
    app.dependency_overrides[get_openai] = lambda: ai
    yield ai
    app.dependency_overrides.clear()


@pytest.fixture
def client():
    return TestClient(app)
