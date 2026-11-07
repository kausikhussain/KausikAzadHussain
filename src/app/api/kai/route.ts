/**
 * POST /api/kai — KAI streaming answers (NDJSON). Wire protocol: docs/BUILD-BRIEF.md §5.
 *
 * Order of checks: rate limit → body size → JSON → schema → stream.
 * Message contents are never logged.
 */
import { answer } from "@/ai/engine";
import { LIMITS, parseKaiRequest } from "@/ai/guard";
import { kaiBurstLimiter, kaiSustainedLimiter } from "@/ai/rate-limits";
import type { KaiEvent } from "@/ai/types";
import { clientKey } from "@/lib/rate-limit";

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };

function jsonError(status: number, error: string, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify({ error }), { status, headers: { ...JSON_HEADERS, ...headers } });
}

/** Reads the body as text, giving up (null) as soon as it exceeds `maxBytes`. */
async function readBodyCapped(request: Request, maxBytes: number): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

export async function POST(request: Request): Promise<Response> {
  const key = clientKey(request.headers);
  for (const limiter of [kaiBurstLimiter, kaiSustainedLimiter]) {
    const result = limiter.check(key);
    if (!result.ok) {
      return jsonError(429, "Too many questions. Please wait a moment and try again.", {
        "Retry-After": String(result.retryAfter),
      });
    }
  }

  const declared = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > LIMITS.maxBodyBytes) return jsonError(413, "Request too large.");
  const raw = await readBodyCapped(request, LIMITS.maxBodyBytes);
  if (raw === null) return jsonError(413, "Request too large.");

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return jsonError(400, "Request body must be JSON.");
  }
  const parsed = parseKaiRequest(body);
  if (!parsed.ok) return jsonError(400, parsed.error);

  const encoder = new TextEncoder();
  const encode = (event: KaiEvent) => encoder.encode(`${JSON.stringify(event)}\n`);
  const events = answer({ ...parsed.data, signal: request.signal });

  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { value, done } = await events.next();
        if (done) controller.close();
        else controller.enqueue(encode(value));
      } catch {
        console.error("[kai] answer stream failed");
        controller.enqueue(encode({ type: "error", message: "Something went wrong. Please try again." }));
        controller.close();
      }
    },
    async cancel() {
      await events.return(undefined);
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
