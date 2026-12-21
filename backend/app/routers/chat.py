"""AI chat endpoint: one stateless turn of the document drafting conversation."""

from typing import Annotated

from fastapi import APIRouter, Depends
from openai import OpenAI
from pydantic import BaseModel

from app.ai import ChatReply, DocState, Message, chat_turn, get_openai

router = APIRouter(prefix="/api")


class ChatRequest(BaseModel):
    messages: list[Message]
    doc: DocState


@router.post("/chat")
def chat(body: ChatRequest, client: Annotated[OpenAI, Depends(get_openai)]) -> ChatReply:
    """Send the history and current document state; return the AI's reply and the updated state."""
    return chat_turn(client, body.messages, body.doc)
