/**
 * Client-side types for KAI, mirroring the `/api/kai` wire protocol in docs/BUILD-BRIEF.md §5.
 * The server lives in src/ai (never imported from the client); this file is the UI's view of it.
 */

export type KaiMode = "llm" | "fallback";
export type KaiProviderName = "gemini" | "openai";

export interface KaiSource {
  title: string;
  href: string;
}

/** One NDJSON line from `POST /api/kai`. Unknown event types are dropped by the parser. */
export type KaiEvent =
  | { type: "meta"; mode: KaiMode; provider?: KaiProviderName; sources: KaiSource[] }
  | { type: "delta"; text: string }
  | { type: "done" }
  | { type: "error"; message: string };

export type KaiErrorKind =
  | "rate-limit" // 429
  | "validation" // 400
  | "server" // 5xx / missing body
  | "network" // fetch rejected
  | "stream" // `{type:"error"}` event or the stream ended without `done`
  | "interrupted"; // restored from storage while still streaming (e.g. reload mid-answer)

export interface KaiError {
  kind: KaiErrorKind;
  message: string;
  /** Seconds, for rate limits. */
  retryAfter?: number;
}

export interface KaiMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  status: "streaming" | "done" | "error";
  mode?: KaiMode;
  provider?: KaiProviderName;
  sources?: KaiSource[];
  error?: KaiError;
  /** The visitor pressed Stop before the answer finished. */
  stopped?: boolean;
}

/** Request limits enforced by the server (zod); the client trims to them before sending. */
export const KAI_LIMITS = {
  messages: 12,
  user: 1000,
  assistant: 4000,
} as const;
