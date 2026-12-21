"""AI chat that drafts a Mutual NDA with OpenAI Structured Outputs."""

from datetime import date
from functools import lru_cache
from typing import Literal

from openai import OpenAI
from pydantic import BaseModel

from app.config import get_settings

MODEL = "gpt-5.4-mini"
GREET_TRIGGER = "Begin the conversation."


class Party(BaseModel):
    name: str
    title: str
    company: str
    noticeAddress: str


class NdaData(BaseModel):
    """Mirrors NdaData in frontend/lib/nda.ts (camelCase keys)."""

    purpose: str
    effectiveDate: str
    mndaTerm: Literal["expires", "untilTerminated"]
    mndaTermYears: int
    confidentialityTerm: Literal["years", "perpetual"]
    confidentialityYears: int
    governingLaw: str
    jurisdiction: str
    modifications: str
    party1: Party
    party2: Party


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatReply(BaseModel):
    """The model's structured output: the next chat message and the complete updated document."""

    reply: str
    data: NdaData


PROMPT = """You are Prelegal's assistant. Through a friendly freeform chat you help the user draft a \
Common Paper Mutual Non-Disclosure Agreement (MNDA). It is the only document available; if asked for \
another, say only the Mutual NDA is supported for now.

Fields to collect:
- party1 and party2: company, signatory name, title, notice address (email or postal)
- purpose: how Confidential Information may be used
- effectiveDate: ISO yyyy-mm-dd; leave empty to mean today
- mndaTerm: "expires" after mndaTermYears years, or "untilTerminated"
- confidentialityTerm: confidentialityYears years ("years") or "perpetual"
- governingLaw: a US state; jurisdiction: the courts, e.g. "courts located in New Castle, DE"
- modifications: optional changes to the Standard Terms (empty means none)

Rules:
- Ask one or two short questions at a time. Accept several facts in one message.
- Never invent party details, governing law or jurisdiction. Suggest defaults for optional fields.
- Always return the COMPLETE data: copy unchanged fields exactly, update only what the user told you.
- Resolve relative dates against today's date. Write the reply as plain text.
- When every field is filled, say the document is ready to review, print or download.
- If the input is "{greet}", greet the user briefly, explain what you will do and ask the first question.

Today's date: {today}
Current document data (JSON): {data}"""


@lru_cache
def get_openai() -> OpenAI:
    """Create the OpenAI client on first use."""
    return OpenAI(api_key=get_settings().openai_api_key)


def system_prompt(data: NdaData) -> str:
    """Instructions for the model, including today's date and the current document."""
    return PROMPT.format(greet=GREET_TRIGGER, today=date.today().isoformat(), data=data.model_dump_json())


def chat_turn(client: OpenAI, messages: list[Message], data: NdaData) -> ChatReply:
    """Run one chat turn. An empty history asks the model for its greeting."""
    history = [m.model_dump() for m in messages] or [{"role": "user", "content": GREET_TRIGGER}]
    response = client.responses.parse(
        model=MODEL,
        instructions=system_prompt(data),
        input=history,
        text_format=ChatReply,
    )
    return response.output_parsed
