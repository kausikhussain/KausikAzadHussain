import { NextResponse } from "next/server";
import {
  CONTACT_HONEYPOT_FIELD,
  CONTACT_MIN_FILL_MS,
  contactFieldErrors,
  contactMetaSchema,
  contactSchema,
  type ContactMessage,
  type ContactResponse,
} from "@/lib/contact-schema";
import { clientKey, createRateLimiter } from "@/lib/rate-limit";

/**
 * POST /api/contact
 *
 * Order of checks, cheapest and least informative first:
 *  1. JSON body                → 400 invalid_json
 *  2. honeypot / time-trap     → silent 200 (bots learn nothing)
 *  3. rate limit (5 / hour)    → 429 + Retry-After
 *  4. field validation (zod)   → 400 with per-field messages
 *  5. delivery configured?     → 503 not_configured (UI offers a mailto: link instead)
 *  6. Resend REST API          → 200, or 502 delivery_failed
 *
 * The message is delivered as plain text only. Nothing the visitor typed is ever
 * interpolated into HTML.
 */

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const DELIVERY_TIMEOUT_MS = 10_000;

const limiter = createRateLimiter({ limit: 5, windowMs: 60 * 60 * 1000 });

function json(body: ContactResponse, status = 200, headers?: HeadersInit) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

/** Strip line breaks and control characters from anything that ends up in a header-like field. */
function singleLine(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
}

function looksAutomated(body: unknown): boolean {
  const meta = contactMetaSchema.safeParse(body);
  if (!meta.success) return true;
  const { startedAt, submittedAt } = meta.data;
  if ((meta.data[CONTACT_HONEYPOT_FIELD] ?? "").trim() !== "") return true;
  if (startedAt === undefined) return true;
  // Elapsed time on the client's own clock (immune to client/server clock skew), falling back to ours.
  const elapsed = (submittedAt ?? Date.now()) - startedAt;
  return elapsed < CONTACT_MIN_FILL_MS;
}

function buildEmail(message: ContactMessage) {
  const subjectLine = singleLine(message.subject) || "New message";
  const subject = `Portfolio contact: ${subjectLine} (from ${singleLine(message.name)})`.slice(0, 200);
  const text = [
    `Name:    ${singleLine(message.name)}`,
    `Email:   ${message.email}`,
    `Subject: ${subjectLine}`,
    "",
    message.message,
    "",
    "--",
    "Sent from the contact form on the portfolio. Reply to this email to answer the visitor directly.",
  ].join("\n");
  return { subject, text };
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return json({ error: "invalid_json" }, 400);
  }

  // Bots: pretend everything went fine and do nothing.
  if (looksAutomated(body)) return json({ ok: true });

  const rate = limiter.check(clientKey(request.headers));
  if (!rate.ok) {
    return json({ error: "rate_limited" }, 429, { "Retry-After": String(rate.retryAfter) });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return json({ error: "invalid", fieldErrors: contactFieldErrors(parsed.error) }, 400);
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL;
  if (!apiKey || !to || !from) {
    // Honest failure: the UI shows a direct mailto: link. Never a fake success.
    return json({ error: "not_configured" }, 503);
  }

  const { subject, text } = buildEmail(parsed.data);
  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: to.split(",").map((s) => s.trim()).filter(Boolean),
        reply_to: parsed.data.email,
        subject,
        text,
      }),
      signal: AbortSignal.timeout(DELIVERY_TIMEOUT_MS),
    });
    if (!res.ok) {
      console.error(`[contact] Resend responded ${res.status}`);
      return json({ error: "delivery_failed" }, 502);
    }
  } catch (error) {
    console.error("[contact] Delivery request failed", error instanceof Error ? error.message : error);
    return json({ error: "delivery_failed" }, 502);
  }

  return json({ ok: true });
}
