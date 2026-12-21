"""AI chat that picks a supported document and drafts it with OpenAI Structured Outputs."""

from datetime import date
from functools import lru_cache
from typing import Literal

from openai import OpenAI
from pydantic import BaseModel

from app.config import get_settings
from app.documents import DocumentDef, load_documents

MODEL = "gpt-5.4-mini"
GREET_TRIGGER = "Begin the conversation."
NDA_ID = "mutual-nda"

DocumentId = Literal[("none", *load_documents())]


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


class TermValue(BaseModel):
    key: str
    value: str


class GenericData(BaseModel):
    """Fields for every document except the Mutual NDA: two parties and the key terms."""

    party1: Party
    party2: Party
    terms: list[TermValue]


class DocState(BaseModel):
    """The chosen document ("none" until chosen) and its fields. Mirrors DocState in frontend/lib/documents.ts."""

    documentId: DocumentId
    nda: NdaData
    other: GenericData


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatReply(BaseModel):
    """The model's structured output: the next chat message and the complete updated document state."""

    reply: str
    doc: DocState


EMPTY_PARTY = Party(name="", title="", company="", noticeAddress="")
BLANK_NDA = NdaData(
    purpose="Evaluating whether to enter into a business relationship with the other party.",
    effectiveDate="",
    mndaTerm="expires",
    mndaTermYears=1,
    confidentialityTerm="years",
    confidentialityYears=1,
    governingLaw="",
    jurisdiction="",
    modifications="",
    party1=EMPTY_PARTY,
    party2=EMPTY_PARTY,
)
BLANK_OTHER = GenericData(party1=EMPTY_PARTY, party2=EMPTY_PARTY, terms=[])

PROMPT = """You are Prelegal's assistant. Through a friendly freeform chat you help the user choose and \
draft one of these Common Paper legal documents (id: name - summary):
{catalog}

Choosing a document:
- If the input is "{greet}", greet the user briefly, list a few of the documents you can draft and ask \
what they need.
- Once the user's need is clear, set documentId to the matching document.
- If they ask for a document not in the list, say you can't generate it, offer the closest document \
from the list and explain why it fits. Keep documentId unchanged until they agree.
- The user may switch to another document at any time. The new document starts with empty fields; \
only fill what the user tells you for it. Write its values into the new document's section (`nda` for \
mutual-nda, `other` for the rest): values left in the previous document's section are discarded.

Drafting:
- Ask one or two short questions at a time. Accept several facts in one message.
- Never invent party details, governing law or courts. Suggest sensible defaults for the other terms.
- Always return the COMPLETE doc: copy unchanged fields exactly, update only what the user told you.
- Resolve relative dates against today's date. Write the reply as plain text.
- When every field is filled, say the document is ready to review, print or download.

{section}

Today's date: {today}
Current document state (JSON): {doc}"""

NDA_SECTION = """mutual-nda: fill `nda`.
- party1 and party2: company, signatory name, title, notice address (email or postal)
- purpose: how Confidential Information may be used
- effectiveDate: ISO yyyy-mm-dd; leave empty to mean today
- mndaTerm: "expires" after mndaTermYears years, or "untilTerminated"
- confidentialityTerm: confidentialityYears years ("years") or "perpetual"
- governingLaw: a US state; jurisdiction: the courts, e.g. "courts located in New Castle, DE"
- modifications: optional changes to the Standard Terms (empty means none)"""


def generic_section(doc: DocumentDef) -> str:
    """Prompt section listing the parties and key terms of a non-NDA document."""
    terms = "\n".join(f"  - {t.key}: {t.description}" for t in doc.terms)
    return f"""{doc.id}: fill `other`.
- party1 is the {doc.roles[0]}, party2 is the {doc.roles[1]}: company, signatory name, title, notice address
- terms: one entry per key below, using these exact keys; value is empty until known
{terms}"""


def fields_section() -> str:
    """Fields of every document, so the model knows the exact keys in the turn a document is chosen."""
    generic = [generic_section(d) for d in load_documents().values() if d.id != NDA_ID]
    return "\n\n".join(["Fields per document. Only fill the chosen document's fields.", NDA_SECTION, *generic])


def system_prompt(doc: DocState) -> str:
    """Instructions for the model: the catalog, every document's fields, today's date and the state."""
    catalog = "\n".join(f"- {d.id}: {d.name} - {d.summary}" for d in load_documents().values())
    return PROMPT.format(
        catalog=catalog,
        greet=GREET_TRIGGER,
        section=fields_section(),
        today=date.today().isoformat(),
        doc=doc.model_dump_json(),
    )


def keep_active(doc: DocState) -> DocState:
    """Blank the fields of documents other than the chosen one, so a switch always starts fresh."""
    nda = doc.nda if doc.documentId == NDA_ID else BLANK_NDA
    other = doc.other if doc.documentId not in ("none", NDA_ID) else BLANK_OTHER
    return doc.model_copy(update={"nda": nda, "other": other})


@lru_cache
def get_openai() -> OpenAI:
    """Create the OpenAI client on first use."""
    return OpenAI(api_key=get_settings().openai_api_key)


def chat_turn(client: OpenAI, messages: list[Message], doc: DocState) -> ChatReply:
    """Run one chat turn. An empty history asks the model for its greeting."""
    history = [m.model_dump() for m in messages] or [{"role": "user", "content": GREET_TRIGGER}]
    response = client.responses.parse(
        model=MODEL,
        instructions=system_prompt(doc),
        input=history,
        text_format=ChatReply,
    )
    reply = response.output_parsed
    return reply.model_copy(update={"doc": keep_active(reply.doc)})
