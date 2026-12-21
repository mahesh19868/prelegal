"""Chat endpoint tests with a fake OpenAI client, plus one live test that needs OPENAI_API_KEY."""

from datetime import date

import pytest

from app.ai import (
    BLANK_NDA,
    BLANK_OTHER,
    GREET_TRIGGER,
    MODEL,
    ChatReply,
    DocState,
    Message,
    Party,
    chat_turn,
    get_openai,
    keep_active,
    system_prompt,
)
from app.config import get_settings

ACME = {"name": "", "title": "", "company": "Acme Inc.", "noticeAddress": ""}
START = DocState(documentId="none", nda=BLANK_NDA, other=BLANK_OTHER)
SLA = DocState(
    documentId="sla",
    nda=BLANK_NDA,
    other={"party1": ACME, "party2": ACME, "terms": [{"key": "Target Uptime", "value": "99.9%"}]},
)


@pytest.fixture
def ai(fake_openai):
    fake_openai.output_parsed = ChatReply(reply="Which document do you need?", doc=SLA)
    return fake_openai


def post(client, messages, doc=START):
    return client.post("/api/chat", json={"messages": messages, "doc": doc.model_dump()})


def test_chat_returns_reply_and_updated_doc(client, ai):
    response = post(client, [{"role": "user", "content": "An SLA for Acme"}])

    assert response.status_code == 200
    assert response.json() == {"reply": "Which document do you need?", "doc": SLA.model_dump()}


def test_empty_history_asks_for_greeting(client, ai):
    post(client, [])

    assert ai.calls[0]["input"] == [{"role": "user", "content": GREET_TRIGGER}]


def test_history_is_passed_in_order(client, ai):
    messages = [{"role": "assistant", "content": "Hello"}, {"role": "user", "content": "An SLA"}]
    post(client, messages)

    assert ai.calls[0]["input"] == messages


def test_uses_model_with_structured_outputs(client, ai):
    post(client, [])

    assert MODEL == "gpt-5.4-mini"
    assert ai.calls[0]["model"] == MODEL
    assert ai.calls[0]["text_format"] is ChatReply


def test_instructions_include_current_doc_and_today(client, ai):
    post(client, [], SLA)

    instructions = ai.calls[0]["instructions"]
    assert SLA.model_dump_json() in instructions
    assert date.today().isoformat() in instructions


def test_prompt_lists_every_document_and_its_keys():
    prompt = system_prompt(START)

    for doc_id in ["mutual-nda", "csa", "sla", "dpa", "design-partner", "psa", "partnership", "baa",
                   "software-license", "pilot", "ai-addendum"]:
        assert f"- {doc_id}: " in prompt
    assert "party1 is the Provider, party2 is the Customer" in prompt
    assert "  - Target Uptime: " in prompt
    assert "mndaTerm" in prompt


def test_keep_active_blanks_other_documents():
    nda_chosen = SLA.model_copy(update={"documentId": "mutual-nda", "nda": BLANK_NDA.model_copy(update={"party1": Party(**ACME)})})

    assert keep_active(SLA) == SLA
    assert keep_active(nda_chosen).other == BLANK_OTHER
    assert keep_active(nda_chosen).nda.party1.company == "Acme Inc."
    assert keep_active(SLA.model_copy(update={"documentId": "none"})).other == BLANK_OTHER


def test_reply_keeps_only_the_chosen_document(client, ai):
    ai.output_parsed = ChatReply(reply="Switched to an NDA.", doc=SLA.model_copy(update={"documentId": "mutual-nda"}))

    doc = post(client, [], SLA).json()["doc"]

    assert doc["documentId"] == "mutual-nda"
    assert doc["other"] == BLANK_OTHER.model_dump()


@pytest.mark.parametrize(
    "body",
    [
        {"messages": [{"role": "system", "content": "x"}], "doc": START.model_dump()},
        {"messages": [], "doc": {**START.model_dump(), "documentId": "employment-contract"}},
    ],
)
def test_rejects_invalid_request(client, ai, body):
    assert client.post("/api/chat", json=body).status_code == 422
    assert ai.calls == []


@pytest.mark.skipif(not get_settings().openai_api_key, reason="OPENAI_API_KEY not set")
def test_live_conversation_chooses_fills_and_switches():
    client = get_openai()
    history = []
    doc = START
    for text in [
        None,
        "I need an SLA. Acme Inc is the provider and Globex Corp the customer, with 99.9% uptime.",
        "Actually, make it a mutual NDA between the same two companies instead.",
    ]:
        if text:
            history.append(Message(role="user", content=text))
        turn = chat_turn(client, history, doc)
        history.append(Message(role="assistant", content=turn.reply))
        doc = turn.doc
        if text and "SLA" in text:
            assert doc.documentId == "sla"
            assert "Acme" in doc.other.party1.company and "Globex" in doc.other.party2.company
            assert {"key": "Target Uptime", "value": "99.9%"} in [t.model_dump() for t in doc.other.terms]

    assert doc.documentId == "mutual-nda"
    assert doc.other == BLANK_OTHER
