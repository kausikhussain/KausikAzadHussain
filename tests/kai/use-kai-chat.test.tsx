import { beforeEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  KAI_STORAGE_KEY,
  parseRetryAfter,
  toRequestMessages,
  useKaiChat,
} from "@/components/kai/use-kai-chat";
import { followUpSuggestions } from "@/components/kai/suggestions";
import { KAI_LIMITS, type KaiMessage } from "@/components/kai/types";

const msg = (partial: Partial<KaiMessage> & Pick<KaiMessage, "role" | "content">): KaiMessage => ({
  id: Math.random().toString(36),
  status: "done",
  ...partial,
});

describe("toRequestMessages", () => {
  it("keeps the last 12 completed turns and trims content to the server limits", () => {
    const history: KaiMessage[] = [];
    for (let i = 0; i < 10; i += 1) {
      history.push(msg({ role: "user", content: `q${i} ${"x".repeat(1200)}` }));
      history.push(msg({ role: "assistant", content: `a${i} ${"y".repeat(5000)}` }));
    }
    history.push(msg({ role: "user", content: "final" }));
    const out = toRequestMessages(history);
    expect(out).toHaveLength(KAI_LIMITS.messages);
    expect(out[out.length - 1]).toEqual({ role: "user", content: "final" });
    for (const m of out) {
      expect(m.content.length).toBeLessThanOrEqual(m.role === "user" ? KAI_LIMITS.user : KAI_LIMITS.assistant);
    }
  });

  it("drops failed and empty assistant turns", () => {
    const out = toRequestMessages([
      msg({ role: "user", content: "a" }),
      msg({ role: "assistant", content: "", status: "error", error: { kind: "network", message: "x" } }),
      msg({ role: "user", content: "b" }),
    ]);
    expect(out).toEqual([
      { role: "user", content: "a" },
      { role: "user", content: "b" },
    ]);
  });
});

describe("parseRetryAfter", () => {
  it("accepts delta-seconds and HTTP dates, defaulting sensibly", () => {
    expect(parseRetryAfter("12")).toBe(12);
    expect(parseRetryAfter("0.2")).toBe(1);
    expect(parseRetryAfter(new Date(1_000_000 + 20_000).toUTCString(), 1_000_000)).toBe(20);
    expect(parseRetryAfter(null)).toBe(30);
    expect(parseRetryAfter("soon")).toBe(30);
  });
});

describe("followUpSuggestions", () => {
  it("prefers prompts from cited projects and never repeats an asked question", () => {
    const messages = [
      msg({ role: "user", content: "Who is Kausik?" }),
      msg({
        role: "assistant",
        content: "…",
        mode: "fallback",
        sources: [{ title: "Victus", href: "/projects/victus" }],
      }),
    ];
    const out = followUpSuggestions(messages, null);
    expect(out.length).toBeGreaterThanOrEqual(2);
    expect(out.length).toBeLessThanOrEqual(3);
    expect(out).not.toContain("Who is Kausik?");
  });
});

describe("useKaiChat persistence", () => {
  beforeEach(() => window.sessionStorage.clear());

  it("restores a conversation from sessionStorage and marks interrupted answers", () => {
    window.sessionStorage.setItem(
      KAI_STORAGE_KEY,
      JSON.stringify({
        scope: "crowdshield",
        messages: [
          { id: "1", role: "user", content: "Explain CrowdShield", status: "done" },
          { id: "2", role: "assistant", content: "", status: "streaming" },
        ],
      }),
    );
    const { result } = renderHook(() => useKaiChat());
    expect(result.current.scope).toBe("crowdshield");
    expect(result.current.messages[1].status).toBe("error");
    expect(result.current.messages[1].error?.kind).toBe("interrupted");
    expect(result.current.isStreaming).toBe(false);
  });

  it("ignores corrupt storage and clears it on clear()", () => {
    window.sessionStorage.setItem(KAI_STORAGE_KEY, "{not json");
    const { result } = renderHook(() => useKaiChat());
    expect(result.current.messages).toEqual([]);
    act(() => result.current.clear());
    expect(window.sessionStorage.getItem(KAI_STORAGE_KEY)).toBeNull();
  });
});
