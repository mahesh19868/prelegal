"""Registry of supported documents, loaded from templates/documents.json."""

import json
from functools import lru_cache
from pathlib import Path

from pydantic import BaseModel

from app.config import get_settings


class Term(BaseModel):
    key: str
    description: str


class DocumentDef(BaseModel):
    id: str
    name: str
    summary: str
    template: str
    roles: list[str]
    terms: list[Term]


@lru_cache
def load_documents() -> dict[str, DocumentDef]:
    """All supported documents keyed by id, in registry order."""
    raw = json.loads(Path(get_settings().documents_file).read_text(encoding="utf-8"))
    return {d["id"]: DocumentDef(**d) for d in raw}
