import type { ChatMessage } from "../types";

export type ProviderName = "gemini" | "openai";

export interface StreamChatInput {
  system: string;
  messages: ChatMessage[];
  signal?: AbortSignal;
}

export interface EmbedOptions {
  signal?: AbortSignal;
  /** Lets providers that support it optimise embeddings for documents vs queries. */
  purpose?: "document" | "query";
}

/**
 * Minimal LLM provider contract. Implementations use plain `fetch` (no SDKs) so the
 * backend has no extra dependencies and runs on any Node/Edge-compatible runtime.
 */
export interface LLMProvider {
  name: ProviderName;
  model: string;
  embedModel: string;
  /** Yields text deltas. Throws `ProviderError` on HTTP / protocol failure. */
  streamChat(input: StreamChatInput): AsyncIterable<string>;
  embed(texts: string[], signal?: AbortSignal | EmbedOptions): Promise<number[][]>;
}

/** Error carrying only safe diagnostics (provider + HTTP status), never request content or keys. */
export class ProviderError extends Error {
  constructor(
    readonly provider: ProviderName,
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export function normaliseEmbedOptions(arg?: AbortSignal | EmbedOptions): EmbedOptions {
  if (!arg) return {};
  if (typeof AbortSignal !== "undefined" && arg instanceof AbortSignal) return { signal: arg };
  return arg as EmbedOptions;
}
