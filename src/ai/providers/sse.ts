/**
 * Server-Sent Events helpers shared by the providers.
 *
 * Network chunks do not respect line or event boundaries: a single `data:` line can be split
 * across many chunks (even inside a multi-byte UTF-8 character), and one chunk can carry many
 * events. The parser buffers partial lines and decodes with `stream: true` to handle both.
 */

/** Yields the `data` payload of each SSE event (multi-line data joined with "\n"). */
export async function* readSSE(body: ReadableStream<Uint8Array>, signal?: AbortSignal): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let data: string[] = [];

  const flushEvent = function* () {
    if (data.length) {
      const payload = data.join("\n");
      data = [];
      yield payload;
    }
  };

  const handleLine = function* (rawLine: string) {
    const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
    if (line === "") {
      yield* flushEvent();
      return;
    }
    if (line.startsWith(":")) return; // comment / keep-alive
    const colon = line.indexOf(":");
    const field = colon === -1 ? line : line.slice(0, colon);
    let value = colon === -1 ? "" : line.slice(colon + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "data") data.push(value);
  };

  try {
    while (true) {
      if (signal?.aborted) throw signal.reason ?? new DOMException("Aborted", "AbortError");
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline = buffer.indexOf("\n");
      while (newline !== -1) {
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);
        yield* handleLine(line);
        newline = buffer.indexOf("\n");
      }
    }
    buffer += decoder.decode();
    if (buffer) yield* handleLine(buffer);
    yield* flushEvent();
  } finally {
    // Stop the upstream body if the consumer bailed out early (abort, error, early return).
    reader.cancel().catch(() => {});
  }
}

/** Combines the caller's signal with a hard timeout, where the runtime supports it. */
export function withTimeout(signal: AbortSignal | undefined, ms: number): AbortSignal | undefined {
  const hasTimeout = typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function";
  const hasAny = typeof AbortSignal !== "undefined" && typeof AbortSignal.any === "function";
  if (!hasTimeout) return signal;
  const timeout = AbortSignal.timeout(ms);
  if (!signal) return timeout;
  return hasAny ? AbortSignal.any([signal, timeout]) : signal;
}
