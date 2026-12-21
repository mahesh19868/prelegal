"""Keeps templates/documents.json in sync with the templates and catalog."""

import json
import re
from pathlib import Path

import pytest

from app.documents import load_documents

TEMPLATES = Path(__file__).parents[2] / "templates"
VARIABLE = re.compile(r'<span class="(?:keyterms|coverpage|orderform|businessterms|sow)_link">([^<]*)</span>')
GENERIC = [d for d in load_documents().values() if d.roles]


def variables(template: str) -> set[str]:
    """Distinct variable names in a template, without possessives."""
    text = (TEMPLATES / template).read_text(encoding="utf-8")
    return {re.sub(r"[’']s$", "", name) for name in VARIABLE.findall(text)}


def test_registry_covers_every_catalog_template():
    catalog = json.loads((TEMPLATES.parent / "catalog.json").read_text(encoding="utf-8"))
    templates = {Path(entry["filename"]).name for entry in catalog} - {"Mutual-NDA-coverpage.md"}
    assert {d.template for d in load_documents().values()} == templates
    assert len(load_documents()) == 11


@pytest.mark.parametrize("doc", GENERIC, ids=lambda d: d.id)
def test_registry_lists_every_template_variable(doc):
    known = set(doc.roles) | {t.key for t in doc.terms} | {"Notice Address"}
    missing = {v for v in variables(doc.template) if not {v, v.removesuffix("s"), v + "s"} & known}
    assert not missing, f"{doc.template} variables missing from documents.json: {missing}"


@pytest.mark.parametrize("doc", GENERIC, ids=lambda d: d.id)
def test_registry_terms_appear_in_template(doc):
    found = variables(doc.template)
    extra = {t.key for t in doc.terms if t.key not in found and t.key + "s" not in found}
    assert not extra, f"{doc.id} terms not used in {doc.template}: {extra}"
