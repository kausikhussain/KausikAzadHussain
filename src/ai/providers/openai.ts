import { readSSE, withTimeout } from "./sse";
import { ProviderError, normaliseEmbedOptions, type LLMProvider, type StreamChatInput } from "./types";

const API = "https://api.openai.com/v1";
export const OPENAI_DEFAULT_MODEL = "gpt-4o-mini";
export const OPENAI_DEFAULT_EMBED_MODEL = "text-embedding-3-small";
const REQUEST_TIMEOUT_MS = 30_000;
const EMBED_BATCH = 256;

interface OpenAIStreamChunk {
  choices?: { delta?: { content?: string | null } }[];
  error?: { message?: string; code?: string };
}

export function createOpenAIProvider({
  apiKey,
  model = OPENAI_DEFAULT_MODEL,
  embedModel = OPENAI_DEFAULT_EMBED_MODEL,
}: {
  apiKey: string;
  model?: string;
  embedModel?: string;
}): LLMProvider {
  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` };

  return {
    name: "openai",
    model,
    embedModel,

    async *streamChat({ system, messages, signal }: StreamChatInput) {
      // Reasoning models (o-series, gpt-5) reject a custom temperature; gpt-4.x accepts it.
      const tunable = /^gpt-4/.test(model);
      const res = await fetch(`${API}/chat/completions`, {
        method: "POST",
        headers,
        signal: withTimeout(signal, REQUEST_TIMEOUT_MS),
        body: JSON.stringify({
          model,
          stream: true,
          max_completion_tokens: 700,
          ...(tunable ? { temperature: 0.3 } : {}),
          messages: [{ role: "system", content: system }, ...messages.map((m) => ({ role: m.role, content: m.content }))],
        }),
      });
      if (!res.ok || !res.body) {
        await res.body?.cancel().catch(() => {});
        throw new ProviderError("openai", `OpenAI request failed (${res.status})`, res.status);
      }

      for await (const payload of readSSE(res.body, signal)) {
        if (payload === "[DONE]") return;
        if (!payload) continue;
        let chunk: OpenAIStreamChunk;
        try {
          chunk = JSON.parse(payload) as OpenAIStreamChunk;
        } catch {
          continue;
        }
        if (chunk.error) throw new ProviderError("openai", `OpenAI stream error (${chunk.error.code ?? "unknown"})`);
        const text = chunk.choices?.[0]?.delta?.content;
        if (typeof text === "string" && text) yield text;
      }
    },

    async embed(texts, arg) {
      const { signal } = normaliseEmbedOptions(arg);
      const out: number[][] = [];
      for (let i = 0; i < texts.length; i += EMBED_BATCH) {
        const batch = texts.slice(i, i + EMBED_BATCH);
        const res = await fetch(`${API}/embeddings`, {
          method: "POST",
          headers,
          signal: withTimeout(signal, REQUEST_TIMEOUT_MS),
          body: JSON.stringify({ model: embedModel, input: batch }),
        });
        if (!res.ok) {
          await res.body?.cancel().catch(() => {});
          throw new ProviderError("openai", `OpenAI embedding failed (${res.status})`, res.status);
        }
        const json = (await res.json()) as { data?: { index: number; embedding: number[] }[] };
        const data = [...(json.data ?? [])].sort((a, b) => a.index - b.index);
        if (data.length !== batch.length) throw new ProviderError("openai", "OpenAI embedding returned an unexpected shape");
        out.push(...data.map((d) => d.embedding));
      }
      return out;
    },
  };
}
