import { apiPost } from "./api";
import type { NdaData } from "./nda";

export type ChatMessage = { role: "user" | "assistant"; content: string };

export type ChatReply = { reply: string; data: NdaData };

/** One AI chat turn. An empty history asks the AI for its greeting. */
export function sendChat(messages: ChatMessage[], data: NdaData): Promise<ChatReply> {
  return apiPost<ChatReply>("/api/chat", { messages, data });
}

/** The history with the user's trimmed message appended. */
export function withUserMessage(history: ChatMessage[], text: string): ChatMessage[] {
  return [...history, { role: "user", content: text.trim() }];
}
