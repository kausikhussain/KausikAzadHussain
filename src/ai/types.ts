/**
 * Shared types for the KAI backend.
 *
 * Server-only by convention: nothing under `src/ai` may be imported from a client component
 * (the provider modules read API keys from `process.env`). The UI talks to `/api/kai` only.
 */

export type ChunkKind =
  | "profile"
  | "education"
  | "leadership"
  | "achievement"
  | "skills"
  | "contact"
  | "project"
  | "research";

export interface KnowledgeChunk {
  /** Stable id, e.g. `project:crowdshield:features`. */
  id: string;
  /** Specific heading for this passage, e.g. "CrowdShield — Features & status". */
  title: string;
  /** Page the passage lives on, e.g. `/projects/crowdshield` or `/#contact`. */
  href: string;
  /** Page-level title used when the chunk is cited as a source, e.g. "CrowdShield". */
  sourceTitle: string;
  /** Prose derived from `@/content`. Never hand-typed facts. */
  text: string;
  /** Extra search vocabulary (slug forms, categories, kind). */
  tags: string[];
  projectSlug?: string;
  kind: ChunkKind;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface KaiSource {
  title: string;
  href: string;
}

/** Wire protocol events (one JSON object per NDJSON line). See docs/BUILD-BRIEF.md. */
export type KaiEvent =
  | { type: "meta"; mode: "llm" | "fallback"; provider?: "gemini" | "openai"; sources: KaiSource[] }
  | { type: "delta"; text: string }
  | { type: "done" }
  | { type: "error"; message: string };

export interface KaiRequest {
  messages: ChatMessage[];
  projectSlug?: string;
}
