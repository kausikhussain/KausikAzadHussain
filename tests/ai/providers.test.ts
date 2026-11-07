// Runs in the default jsdom environment: tests/setup.ts touches window, so the node environment cannot load it.
import { afterEach, describe, expect, it, vi } from "vitest";
import { getProvider } from "@/ai/providers";
import { createGeminiProvider } from "@/ai/providers/gemini";
import { createOpenAIProvider } from "@/ai/providers/openai";
import { readSSE } from "@/ai/providers/sse";

/** A streamed HTTP body that delivers `parts` as separate network chunks. */
function streamOf(parts: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const p of parts) controller.enqueue(encoder.encode(p));
      controller.close();
    },
  });
}

/** Splits a string into pieces of `size` characters to force awkward boundaries. */
const split = (text: string, size: number) => text.match(new RegExp(`[\\s\\S]{1,${size}}`, "g")) ?? [];

async function collect(it: AsyncIterable<string>) {
  let out = "";
  for await (const t of it) out += t;
  return out;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("readSSE", () => {
  it("reassembles events split across chunks, CRLF endings and multi-byte characters", async () => {
    const body = 'data: {"a":"héllo"}\r\n\r\n: keep-alive\n\ndata: line1\ndata: line2\n\ndata: tail';
    const bytes = new TextEncoder().encode(body);
    // Split by bytes so the "é" is cut in half.
    const parts: Uint8Array[] = [];
    for (let i = 0; i < bytes.length; i += 3) parts.push(bytes.slice(i, i + 3));
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        parts.forEach((p) => c.enqueue(p));
        c.close();
      },
    });
    const events: string[] = [];
    for await (const e of readSSE(stream)) events.push(e);
    expect(events).toEqual(['{"a":"héllo"}', "line1\nline2", "tail"]);
  });
});

describe("Gemini provider", () => {
  it("parses an SSE stream split across chunk boundaries", async () => {
    const sse = [
      `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: "Crowd" }] } }] })}\n\n`,
      `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: "Shield " }, { text: "scores zones." }] } }] })}\n\n`,
      `data: ${JSON.stringify({ candidates: [{ content: { parts: [] }, finishReason: "STOP" }] })}\n\n`,
    ].join("");
    const fetchMock = vi.fn(async () => new Response(streamOf(split(sse, 7)), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const provider = createGeminiProvider({ apiKey: "test-key" });
    const text = await collect(
      provider.streamChat({ system: "SYS", messages: [{ role: "user", content: "hi" }, { role: "assistant", content: "yo" }, { role: "user", content: "q" }] }),
    );
    expect(text).toBe("CrowdShield scores zones.");

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("test-key");
    const body = JSON.parse(init.body as string);
    expect(body.systemInstruction.parts[0].text).toBe("SYS");
    expect(body.contents.map((c: { role: string }) => c.role)).toEqual(["user", "model", "user"]);
    expect(body.generationConfig.temperature).toBe(0.3);
  });

  it("throws on HTTP errors before yielding", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 429 })));
    const provider = createGeminiProvider({ apiKey: "k" });
    await expect(collect(provider.streamChat({ system: "", messages: [{ role: "user", content: "q" }] }))).rejects.toMatchObject({
      name: "ProviderError",
      status: 429,
    });
  });

  it("embeds in batches via batchEmbedContents", async () => {
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      const n = JSON.parse(init.body as string).requests.length;
      return Response.json({ embeddings: Array.from({ length: n }, (_, i) => ({ values: [i, 1] })) });
    });
    vi.stubGlobal("fetch", fetchMock);
    const provider = createGeminiProvider({ apiKey: "k", embedModel: "my-embed" });
    const vectors = await provider.embed(Array.from({ length: 150 }, (_, i) => `t${i}`));
    expect(vectors).toHaveLength(150);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain("models/my-embed:batchEmbedContents");
  });
});

describe("OpenAI provider", () => {
  it("parses an SSE stream until [DONE]", async () => {
    const sse = [
      `data: ${JSON.stringify({ choices: [{ delta: { role: "assistant" } }] })}\n\n`,
      `data: ${JSON.stringify({ choices: [{ delta: { content: "Victus averages " } }] })}\n\n`,
      `data: ${JSON.stringify({ choices: [{ delta: { content: "gradients." } }] })}\n\n`,
      "data: [DONE]\n\n",
      `data: ${JSON.stringify({ choices: [{ delta: { content: "ignored" } }] })}\n\n`,
    ].join("");
    const fetchMock = vi.fn(async () => new Response(streamOf(split(sse, 5)), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const provider = createOpenAIProvider({ apiKey: "sk-test" });
    const text = await collect(provider.streamChat({ system: "SYS", messages: [{ role: "user", content: "q" }] }));
    expect(text).toBe("Victus averages gradients.");

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.openai.com/v1/chat/completions");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer sk-test");
    const body = JSON.parse(init.body as string);
    expect(body).toMatchObject({ model: "gpt-4o-mini", stream: true });
    expect(body.messages[0]).toEqual({ role: "system", content: "SYS" });
  });

  it("returns embeddings in input order", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ data: [{ index: 1, embedding: [2] }, { index: 0, embedding: [1] }] })),
    );
    const provider = createOpenAIProvider({ apiKey: "k" });
    expect(await provider.embed(["a", "b"])).toEqual([[1], [2]]);
  });
});

describe("getProvider", () => {
  it("returns null without keys", () => {
    expect(getProvider({})).toBeNull();
  });

  it("prefers Gemini, honours KAI_PROVIDER and model overrides", () => {
    expect(getProvider({ GEMINI_API_KEY: "g", OPENAI_API_KEY: "o" })?.name).toBe("gemini");
    const openai = getProvider({ GEMINI_API_KEY: "g", OPENAI_API_KEY: "o", KAI_PROVIDER: "openai", KAI_MODEL: "gpt-4.1-mini" });
    expect(openai).toMatchObject({ name: "openai", model: "gpt-4.1-mini" });
    // Requested provider has no key: use the other one with its own defaults.
    const fallback = getProvider({ OPENAI_API_KEY: "o", KAI_PROVIDER: "gemini", KAI_MODEL: "gemini-2.5-pro" });
    expect(fallback).toMatchObject({ name: "openai", model: "gpt-4o-mini" });
  });
});
