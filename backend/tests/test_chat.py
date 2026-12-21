"""Chat endpoint tests with a fake OpenAI client, plus one live test that needs OPENAI_API_KEY."""

from datetime import date

import pytest

from app.ai import GREET_TRIGGER, MODEL, ChatReply, Message, NdaData, chat_turn, get_openai
from app.config import get_settings

EMPTY_PARTY = {"name": "", "title": "", "company": "", "noticeAddress": ""}
DATA = {
    "purpose": "Evaluating a partnership.",
    "effectiveDate": "",
    "mndaTerm": "expires",
    "mndaTermYears": 1,
    "confidentialityTerm": "years",
    "confidentialityYears": 1,
    "governingLaw": "",
    "jurisdiction": "",
    "modifications": "",
    "party1": EMPTY_PARTY,
    "party2": EMPTY_PARTY,
}
UPDATED = {**DATA, "governingLaw": "Delaware", "party1": {**EMPTY_PARTY, "company": "Acme Inc."}}


@pytest.fixture
def ai(fake_openai):
    fake_openai.output_parsed = ChatReply(reply="Hi! Who are the parties?", data=NdaData(**UPDATED))
    return fake_openai


def test_chat_returns_reply_and_updated_data(client, ai):
    response = client.post("/api/chat", json={"messages": [{"role": "user", "content": "Acme"}], "data": DATA})

    assert response.status_code == 200
    assert response.json() == {"reply": "Hi! Who are the parties?", "data": UPDATED}


def test_empty_history_asks_for_greeting(client, ai):
    client.post("/api/chat", json={"messages": [], "data": DATA})

    assert ai.calls[0]["input"] == [{"role": "user", "content": GREET_TRIGGER}]


def test_history_is_passed_in_order(client, ai):
    messages = [{"role": "assistant", "content": "Hello"}, {"role": "user", "content": "Acme and Globex"}]
    client.post("/api/chat", json={"messages": messages, "data": DATA})

    assert ai.calls[0]["input"] == messages


def test_uses_model_with_structured_outputs(client, ai):
    client.post("/api/chat", json={"messages": [], "data": DATA})

    assert MODEL == "gpt-5.4-mini"
    assert ai.calls[0]["model"] == MODEL
    assert ai.calls[0]["text_format"] is ChatReply


def test_instructions_include_current_data_and_today(client, ai):
    client.post("/api/chat", json={"messages": [], "data": DATA})

    instructions = ai.calls[0]["instructions"]
    assert NdaData(**DATA).model_dump_json() in instructions
    assert date.today().isoformat() in instructions


@pytest.mark.parametrize(
    "body",
    [
        {"messages": [{"role": "system", "content": "x"}], "data": DATA},
        {"messages": [], "data": {**DATA, "mndaTerm": "forever"}},
    ],
)
def test_rejects_invalid_request(client, ai, body):
    assert client.post("/api/chat", json=body).status_code == 422
    assert ai.calls == []


@pytest.mark.skipif(not get_settings().openai_api_key, reason="OPENAI_API_KEY not set")
def test_live_conversation_fills_fields():
    client = get_openai()
    greeting = chat_turn(client, [], NdaData(**DATA))
    assert greeting.reply

    history = [
        Message(role="assistant", content=greeting.reply),
        Message(role="user", content="We are Acme Inc and the other party is Globex Corp. Use Delaware law."),
    ]
    turn = chat_turn(client, history, greeting.data)
    companies = turn.data.party1.company + turn.data.party2.company
    assert "Acme" in companies and "Globex" in companies
    assert "Delaware" in turn.data.governingLaw
