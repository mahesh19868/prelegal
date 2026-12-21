"use client";

import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from "react";
import { sendChat, withUserMessage, type ChatMessage } from "@/lib/chat";
import type { DocState } from "@/lib/documents";

type Props = {
  doc: DocState;
  onChange: (doc: DocState) => void;
};

/** Freeform chat with the AI, which picks the document and fills in its fields. */
export function DocumentChat({ doc, onChange }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(true);
  const [error, setError] = useState(false);
  const started = useRef(false);
  const listRef = useRef<HTMLDivElement>(null);

  async function run(history: ChatMessage[]) {
    setPending(true);
    setError(false);
    try {
      const { reply, doc: updated } = await sendChat(history, doc);
      setMessages([...history, { role: "assistant", content: reply }]);
      onChange(updated);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  const greet = useEffectEvent(() => run([]));

  useEffect(() => {
    // Guards against the double effect run in React Strict Mode.
    if (started.current) return;
    started.current = true;
    greet();
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending || !input.trim()) return;
    const history = withUserMessage(messages, input);
    setMessages(history);
    setInput("");
    run(history);
  }

  return (
    <div className="flex h-[32rem] flex-col rounded-lg border border-zinc-200 bg-white shadow-sm lg:h-[calc(100vh-14rem)]">
      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((message, i) => (
          <p
            key={i}
            className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm ${
              message.role === "user" ? "ml-auto bg-primary text-white" : "bg-zinc-100 text-zinc-900"
            }`}
          >
            {message.content}
          </p>
        ))}
        {pending && <p className="text-sm text-muted">Thinking...</p>}
        {error && (
          <p className="text-sm text-red-600">
            Something went wrong.{" "}
            <button type="button" onClick={() => run(messages)} className="font-semibold underline">
              Retry
            </button>
          </p>
        )}
      </div>
      <form onSubmit={submit} className="flex gap-2 border-t border-zinc-200 p-3">
        <input
          aria-label="Message"
          className="flex-1 rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          placeholder="Type your answer..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button
          type="submit"
          disabled={pending || !input.trim()}
          className="rounded-md bg-secondary px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}
