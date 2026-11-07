/**
 * KAI answer engine: turns a validated request into wire-protocol events.
 *
 *   guard (private-data shortcut) → retrieve → LLM stream (mode "llm")
 *                                            ↘ deterministic fallback (mode "fallback")
 *
 * - `meta` is always the first event, so the UI knows the mode before any text arrives.
 * - If the provider fails before its first delta, the visitor silently gets the fallback answer
 *   (labelled as such). If it fails after text has streamed, an `error` event ends the stream.
 * - Fallback text is streamed in small word chunks so the UI behaves the same in both modes.
 */
import { buildFallbackAnswer } from "./fallback";
import { detectInjection, detectPrivateInfoRequest, privateInfoRefusal } from "./guard";
import { buildSystemPrompt } from "./prompt";
import { getProvider, type LLMProvider } from "./providers";
import { retrieve, type ScoredChunk } from "./retrieval";
import type { ChatMessage, KaiEvent, KaiRequest, KaiSource } from "./types";

export interface AnswerInput extends KaiRequest {
  signal?: AbortSignal;
}

export interface EngineDeps {
  /** Override provider resolution (tests). `null` forces fallback mode. */
  provider?: LLMProvider | null;
  /** Pause between fallback chunks, in ms (default 12). */
  chunkDelayMs?: number;
}

const MAX_SOURCES = 4;

export function topSources(chunks: ScoredChunk[], max = MAX_SOURCES): KaiSource[] {
  const seen = new Set<string>();
  const out: KaiSource[] = [];
  for (const { chunk } of chunks) {
    if (seen.has(chunk.href)) continue;
    seen.add(chunk.href);
    out.push({ title: chunk.sourceTitle, href: chunk.href });
    if (out.length === max) break;
  }
  return out;
}

/** Splits text into chunks of a few words; concatenating them restores the text exactly. */
export function chunkText(text: string, wordsPerChunk = 3): string[] {
  const pieces = text.match(/\s*\S+/g) ?? [];
  const out: string[] = [];
  for (let i = 0; i < pieces.length; i += wordsPerChunk) out.push(pieces.slice(i, i + wordsPerChunk).join(""));
  const trailing = text.match(/\s+$/)?.[0];
  if (trailing && out.length) out[out.length - 1] += trailing;
  return out;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(done, ms);
    function done() {
      clearTimeout(timer);
      signal?.removeEventListener("abort", done);
      resolve();
    }
    signal?.addEventListener("abort", done, { once: true });
  });
}

async function* streamFixed(
  text: string,
  sources: KaiSource[],
  { signal, chunkDelayMs }: { signal?: AbortSignal; chunkDelayMs: number },
): AsyncGenerator<KaiEvent> {
  yield { type: "meta", mode: "fallback", sources: sources.slice(0, MAX_SOURCES) };
  for (const piece of chunkText(text)) {
    if (signal?.aborted) return;
    yield { type: "delta", text: piece };
    await sleep(chunkDelayMs, signal);
  }
  if (signal?.aborted) return;
  yield { type: "done" };
}

export async function* answer(input: AnswerInput, deps: EngineDeps = {}): AsyncGenerator<KaiEvent> {
  const { signal, projectSlug } = input;
  const chunkDelayMs = deps.chunkDelayMs ?? 12;
  // Failed / aborted assistant turns arrive with empty content; they carry no information.
  const messages: ChatMessage[] = input.messages.filter((m) => m.content.trim().length > 0);
  const last = messages.at(-1);
  if (!last || last.role !== "user") {
    yield { type: "error", message: "The last message must be a question." };
    return;
  }

  // 1. Private data never reaches retrieval or the model.
  if (detectPrivateInfoRequest(last.content)) {
    yield* streamFixed(privateInfoRefusal(), [{ title: "Contact", href: "/#contact" }], { signal, chunkDelayMs });
    return;
  }

  const injectionSuspected = detectInjection(last.content);
  const provider = deps.provider === undefined ? getProvider() : deps.provider;

  // 2. Retrieval (never throws; dense retrieval only when a provider is configured).
  const retrieval = await retrieve(messages, { k: 8, projectSlug, provider, signal });
  if (signal?.aborted) return;

  // 3. LLM mode.
  if (provider) {
    const system = buildSystemPrompt(
      retrieval.chunks.map((c) => c.chunk),
      { injectionSuspected, projectSlug },
    );
    let started = false;
    try {
      for await (const text of provider.streamChat({ system, messages, signal })) {
        if (!started) {
          started = true;
          yield { type: "meta", mode: "llm", provider: provider.name, sources: topSources(retrieval.chunks) };
        }
        yield { type: "delta", text };
      }
    } catch (error) {
      if (signal?.aborted) return;
      // Diagnostics only: provider name and HTTP status, never message content.
      const status = (error as { status?: number }).status;
      console.error(`[kai] ${provider.name} failed${status ? ` (${status})` : ""}${started ? " mid-stream" : ""}`);
      if (started) {
        yield { type: "error", message: "The answer was interrupted. Please try again." };
        return;
      }
    }
    if (signal?.aborted) return;
    if (started) {
      yield { type: "done" };
      return;
    }
    // Provider failed (or returned nothing) before any text: fall through to the offline answer.
  }

  // 4. Deterministic fallback.
  const fallback = buildFallbackAnswer(retrieval.analysis, retrieval.chunks, { injectionSuspected });
  yield* streamFixed(fallback.text, fallback.sources, { signal, chunkDelayMs });
}
