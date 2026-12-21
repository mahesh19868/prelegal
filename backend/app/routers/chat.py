"""AI chat endpoint: one stateless turn of the NDA drafting conversation."""

from typing import Annotated

from fastapi import APIRouter, Depends
from openai import OpenAI
from pydantic import BaseModel

from app.ai import ChatReply, Message, NdaData, chat_turn, get_openai

router = APIRouter(prefix="/api")


class ChatRequest(BaseModel):
    messages: list[Message]
    data: NdaData


@router.post("/chat")
def chat(body: ChatRequest, client: Annotated[OpenAI, Depends(get_openai)]) -> ChatReply:
    """Send the history and current document; return the AI's reply and the updated document."""
    return chat_turn(client, body.messages, body.data)
