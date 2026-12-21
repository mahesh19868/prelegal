import { afterEach, describe, expect, it, vi } from "vitest";
import { sendChat, withUserMessage, type ChatMessage } from "./chat";
import { defaultNdaData } from "./nda";

const history: ChatMessage[] = [{ role: "assistant", content: "Hi! Who are the parties?" }];

describe("withUserMessage", () => {
  it("appends the trimmed user message without mutating the history", () => {
    const next = withUserMessage(history, "  Acme and Globex ");
    expect(next).toEqual([...history, { role: "user", content: "Acme and Globex" }]);
    expect(history).toHaveLength(1);
  });
});

describe("sendChat", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("posts the history and current data to /api/chat", async () => {
    const reply = { reply: "Thanks!", data: defaultNdaData };
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(reply)));
    vi.stubGlobal("fetch", fetchMock);

    await expect(sendChat(history, defaultNdaData)).resolves.toEqual(reply);
    const [path, init] = fetchMock.mock.calls[0];
    expect(path).toBe("/api/chat");
    expect(JSON.parse(init.body)).toEqual({ messages: history, data: defaultNdaData });
  });
});
