import { readSSE, withTimeout } from "./sse";
import { ProviderError, normaliseEmbedOptions, type LLMProvider, type StreamChatInput } from "./types";

const API = "https://generativelanguage.googleapis.com/v1beta";
export const GEMINI_DEFAULT_MODEL = "gemini-2.5-flash";
/**
 * `text-embedding-004` (the brief's original default) has been retired by Google;
 * `gemini-embedding-001` is its replacement. Override with KAI_EMBED_MODEL.
 */
export const GEMINI_DEFAULT_EMBED_MODEL = "gemini-embedding-001";
const REQUEST_TIMEOUT_MS = 30_000;
/** batchEmbedContents accepts at most 100 requests per call. */
const EMBED_BATCH = 100;

interface GeminiStreamChunk {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  error?: { code?: number; message?: string };
}

export function createGeminiProvider({
  apiKey,
  model = GEMINI_DEFAULT_MODEL,
  embedModel = GEMINI_DEFAULT_EMBED_MODEL,
}: {
  apiKey: string;
  model?: string;
  embedModel?: string;
}): LLMProvider {
  const headers = { "Content-Type": "application/json", "x-goog-api-key": apiKey };
  const modelPath = (m: string) => (m.startsWith("models/") ? m : `models/${m}`);

  return {
    name: "gemini",
    model,
    embedModel,

    async *streamChat({ system, messages, signal }: StreamChatInput) {
      const generationConfig: Record<string, unknown> = { temperature: 0.3, maxOutputTokens: 700 };
      // 2.5 Flash "thinks" by default and thinking tokens count against maxOutputTokens.
      // A grounded Q&A answer does not need it, so turn it off where the model allows that.
      if (/gemini-2\.5-flash/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 };

      const res = await fetch(`${API}/${modelPath(model)}:streamGenerateContent?alt=sse`, {
        method: "POST",
        headers,
        signal: withTimeout(signal, REQUEST_TIMEOUT_MS),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: messages.map((m) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }],
          })),
          generationConfig,
        }),
      });
      if (!res.ok || !res.body) {
        await res.body?.cancel().catch(() => {});
        throw new ProviderError("gemini", `Gemini request failed (${res.status})`, res.status);
      }

      for await (const payload of readSSE(res.body, signal)) {
        if (!payload || payload === "[DONE]") continue;
        let chunk: GeminiStreamChunk;
        try {
          chunk = JSON.parse(payload) as GeminiStreamChunk;
        } catch {
          continue; // ignore malformed keep-alives
        }
        if (chunk.error) {
          throw new ProviderError("gemini", `Gemini stream error (${chunk.error.code ?? "unknown"})`, chunk.error.code);
        }
        const parts = chunk.candidates?.[0]?.content?.parts ?? [];
        for (const part of parts) {
          if (part.thought) continue;
          if (typeof part.text === "string" && part.text) yield part.text;
        }
      }
    },

    async embed(texts, arg) {
      const { signal, purpose } = normaliseEmbedOptions(arg);
      const out: number[][] = [];
      for (let i = 0; i < texts.length; i += EMBED_BATCH) {
        const batch = texts.slice(i, i + EMBED_BATCH);
        const res = await fetch(`${API}/${modelPath(embedModel)}:batchEmbedContents`, {
          method: "POST",
          headers,
          signal: withTimeout(signal, REQUEST_TIMEOUT_MS),
          body: JSON.stringify({
            requests: batch.map((text) => ({
              model: modelPath(embedModel),
              content: { parts: [{ text }] },
              ...(purpose ? { taskType: purpose === "query" ? "RETRIEVAL_QUERY" : "RETRIEVAL_DOCUMENT" } : {}),
            })),
          }),
        });
        if (!res.ok) {
          await res.body?.cancel().catch(() => {});
          throw new ProviderError("gemini", `Gemini embedding failed (${res.status})`, res.status);
        }
        const json = (await res.json()) as { embeddings?: { values?: number[] }[] };
        const vectors = json.embeddings?.map((e) => e.values ?? []) ?? [];
        if (vectors.length !== batch.length || vectors.some((v) => !v.length)) {
          throw new ProviderError("gemini", "Gemini embedding returned an unexpected shape");
        }
        out.push(...vectors);
      }
      return out;
    },
  };
}
