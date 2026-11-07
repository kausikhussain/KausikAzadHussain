/**
 * Robust NDJSON parsing for the `/api/kai` stream.
 *
 * Network chunks do not respect line boundaries: one chunk may hold several events,
 * and one event may be split across several chunks (even mid-UTF-8 sequence). The
 * parser buffers the trailing partial line, ignores blank lines, and validates every
 * event's shape, dropping malformed lines and unknown event types instead of throwing.
 */

import { classifyHref } from "./safe-href";
import type { KaiEvent, KaiSource } from "./types";

/** A runaway line (no newline for this long) is discarded rather than buffered forever. */
const MAX_BUFFER = 256 * 1024;
const MAX_SOURCES = 6;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseSources(value: unknown): KaiSource[] {
  if (!Array.isArray(value)) return [];
  const sources: KaiSource[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (!isRecord(item) || typeof item.title !== "string" || typeof item.href !== "string") continue;
    const title = item.title.trim().slice(0, 120);
    if (!title || !classifyHref(item.href) || seen.has(item.href)) continue;
    seen.add(item.href);
    sources.push({ title, href: item.href.trim() });
    if (sources.length >= MAX_SOURCES) break;
  }
  return sources;
}

/** Parses and validates one NDJSON line. Returns `null` for blank, malformed or unknown lines. */
export function parseKaiEvent(line: string): KaiEvent | null {
  const trimmed = line.trim();
  if (!trimmed) return null;
  let data: unknown;
  try {
    data = JSON.parse(trimmed);
  } catch {
    return null;
  }
  if (!isRecord(data) || typeof data.type !== "string") return null;

  switch (data.type) {
    case "meta": {
      if (data.mode !== "llm" && data.mode !== "fallback") return null;
      const provider = data.provider === "gemini" || data.provider === "openai" ? data.provider : undefined;
      return { type: "meta", mode: data.mode, provider, sources: parseSources(data.sources) };
    }
    case "delta":
      return typeof data.text === "string" ? { type: "delta", text: data.text } : null;
    case "done":
      return { type: "done" };
    case "error":
      return { type: "error", message: typeof data.message === "string" ? data.message : "" };
    default:
      // Forward-compatible: newer servers may add event types.
      return null;
  }
}

export interface NdjsonParser {
  /** Feed decoded text; returns every complete event it contained. */
  push(chunk: string): KaiEvent[];
  /** End of stream: parse whatever is left in the buffer (a final line without "\n"). */
  flush(): KaiEvent[];
}

export function createNdjsonParser(): NdjsonParser {
  let buffer = "";

  const parseLines = (lines: string[]) => {
    const events: KaiEvent[] = [];
    for (const line of lines) {
      const event = parseKaiEvent(line);
      if (event) events.push(event);
    }
    return events;
  };

  return {
    push(chunk) {
      buffer += chunk;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      if (buffer.length > MAX_BUFFER) buffer = "";
      return parseLines(lines);
    },
    flush() {
      const rest = buffer;
      buffer = "";
      return parseLines([rest]);
    },
  };
}

/**
 * Reads a byte stream and yields protocol events as they complete.
 * Decoding uses `TextDecoder` in streaming mode so multi-byte characters split
 * across chunks (e.g. Devanagari or Gurmukhi text) are reassembled correctly.
 */
export async function* readKaiStream(body: ReadableStream<Uint8Array>): AsyncGenerator<KaiEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const parser = createNdjsonParser();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      yield* parser.push(decoder.decode(value, { stream: true }));
    }
    yield* parser.push(decoder.decode());
    yield* parser.flush();
  } finally {
    // Stops the underlying fetch if the consumer exits early (e.g. after `done`).
    reader.cancel().catch(() => {});
    try {
      reader.releaseLock();
    } catch {
      /* already released */
    }
  }
}
