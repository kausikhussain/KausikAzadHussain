"use client";

/**
 * Conversation engine for KAI: message state, streaming transport and persistence.
 *
 * Used once, by `KaiProvider`, so the home-page chips, every `AskKaiButton` and the
 * panel share a single conversation. All state changes go through `commit`, which
 * keeps a ref in sync so async stream handlers always see the latest messages.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { projectSlugs } from "@/content";
import { readKaiStream } from "./parse-ndjson";
import { KAI_LIMITS, type KaiError, type KaiEvent, type KaiMessage } from "./types";

export { createNdjsonParser, parseKaiEvent, readKaiStream } from "./parse-ndjson";

export const KAI_ENDPOINT = "/api/kai";
export const KAI_STORAGE_KEY = "kai:conversation:v1";
/** Upper bound on what we keep in sessionStorage. */
const MAX_STORED_MESSAGES = 40;

export interface ChatState {
  messages: KaiMessage[];
  /** Project slug the conversation is scoped to (retrieval boost on the server), if any. */
  scope: string | null;
}

export interface SendOptions {
  /** `undefined` keeps the current scope; `null` clears it; a slug re-scopes the conversation. */
  projectSlug?: string | null;
}

export interface KaiChat extends ChatState {
  isStreaming: boolean;
  send(text: string, opts?: SendOptions): void;
  stop(): void;
  clear(): void;
  /** Re-asks the user question that produced the given (failed) assistant message. */
  retry(assistantId: string): void;
  setScope(slug: string | null): void;
}

const EMPTY: ChatState = { messages: [], scope: null };

let idCounter = 0;
function uid(): string {
  idCounter += 1;
  return `${Date.now().toString(36)}-${idCounter.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function normaliseSlug(slug: string | null | undefined): string | null {
  return slug && projectSlugs.includes(slug) ? slug : null;
}

/* ------------------------------------------------------------------ persistence */

function isStoredMessage(value: unknown): value is KaiMessage {
  if (typeof value !== "object" || value === null) return false;
  const m = value as Record<string, unknown>;
  return (
    typeof m.id === "string" &&
    (m.role === "user" || m.role === "assistant") &&
    typeof m.content === "string" &&
    (m.status === "streaming" || m.status === "done" || m.status === "error")
  );
}

function restore(): ChatState {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.sessionStorage.getItem(KAI_STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as { messages?: unknown; scope?: unknown };
    const messages = (Array.isArray(parsed.messages) ? parsed.messages : [])
      .filter(isStoredMessage)
      .map<KaiMessage>((m) =>
        // A reload mid-answer leaves a "streaming" message behind; it can never complete.
        m.status === "streaming"
          ? m.content
            ? { ...m, status: "done", stopped: true }
            : { ...m, status: "error", error: { kind: "interrupted", message: "This answer was interrupted." } }
          : m,
      );
    return { messages, scope: normaliseSlug(typeof parsed.scope === "string" ? parsed.scope : null) };
  } catch {
    return EMPTY;
  }
}

function persist(state: ChatState) {
  try {
    if (state.messages.length === 0) {
      window.sessionStorage.removeItem(KAI_STORAGE_KEY);
      return;
    }
    const data: ChatState = { messages: state.messages.slice(-MAX_STORED_MESSAGES), scope: state.scope };
    window.sessionStorage.setItem(KAI_STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* storage full, disabled or unavailable (private mode): conversation stays in memory */
  }
}

/* ------------------------------------------------------------------ request */

/** Builds the request history: completed turns only, trimmed to the server's limits. */
export function toRequestMessages(messages: KaiMessage[]): { role: "user" | "assistant"; content: string }[] {
  const turns = messages
    .filter((m) => m.content.trim() && (m.role === "user" || m.status === "done"))
    .map((m) => ({
      role: m.role,
      content: m.content.slice(0, m.role === "user" ? KAI_LIMITS.user : KAI_LIMITS.assistant),
    }));
  return turns.slice(-KAI_LIMITS.messages);
}

/** Retry-After is either delta-seconds or an HTTP date. */
export function parseRetryAfter(header: string | null, now = Date.now()): number {
  if (header) {
    const seconds = Number(header);
    if (Number.isFinite(seconds) && seconds >= 0) return Math.max(1, Math.ceil(seconds));
    const date = Date.parse(header);
    if (!Number.isNaN(date)) return Math.max(1, Math.ceil((date - now) / 1000));
  }
  return 30;
}

export function rateLimitMessage(seconds: number): string {
  return `You're sending messages quickly — try again in ${seconds}s.`;
}

async function describeHttpError(res: Response): Promise<KaiError> {
  if (res.status === 429) {
    const retryAfter = parseRetryAfter(res.headers.get("Retry-After"));
    return { kind: "rate-limit", message: rateLimitMessage(retryAfter), retryAfter };
  }
  if (res.status === 400) {
    return {
      kind: "validation",
      message: "KAI couldn't process that message. Try a shorter or simpler question.",
    };
  }
  return { kind: "server", message: "KAI is unavailable right now. Please try again in a moment." };
}

/* ------------------------------------------------------------------ hook */

export function useKaiChat(): KaiChat {
  // Reading sessionStorage in the initialiser is safe for hydration: nothing that renders
  // on the server depends on the conversation (the panel only mounts after a user action).
  const [state, setState] = useState<ChatState>(restore);
  const stateRef = useRef(state);
  const controllerRef = useRef<AbortController | null>(null);

  const commit = useCallback((updater: (s: ChatState) => ChatState) => {
    const next = updater(stateRef.current);
    stateRef.current = next;
    setState(next);
  }, []);

  /** Patches a message; with `onlyIfStreaming`, never overwrites a finalised one. */
  const patch = useCallback(
    (id: string, update: (m: KaiMessage) => KaiMessage, onlyIfStreaming = false) => {
      commit((s) => ({
        ...s,
        messages: s.messages.map((m) => (m.id === id && (!onlyIfStreaming || m.status === "streaming") ? update(m) : m)),
      }));
    },
    [commit],
  );

  const abortCurrent = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    controllerRef.current = null;
    controller.abort();
    // Finalise synchronously so the UI flips to "stopped" immediately.
    commit((s) => ({
      ...s,
      messages: s.messages.map((m) =>
        m.status === "streaming"
          ? m.content
            ? { ...m, status: "done", stopped: true }
            : { ...m, status: "error", stopped: true, error: { kind: "interrupted", message: "Stopped before KAI answered." } }
          : m,
      ),
    }));
  }, [commit]);

  const run = useCallback(
    async (assistantId: string, history: ReturnType<typeof toRequestMessages>, scope: string | null) => {
      const controller = new AbortController();
      controllerRef.current = controller;
      const fail = (error: KaiError) => patch(assistantId, (m) => ({ ...m, status: "error", error }), true);

      try {
        const res = await fetch(KAI_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/x-ndjson" },
          body: JSON.stringify(scope ? { messages: history, projectSlug: scope } : { messages: history }),
          signal: controller.signal,
        });
        if (!res.ok) return fail(await describeHttpError(res));
        if (!res.body) return fail({ kind: "server", message: "KAI returned an empty response." });

        let finished = false;
        const handle = (event: KaiEvent) => {
          switch (event.type) {
            case "meta":
              patch(
                assistantId,
                (m) => ({ ...m, mode: event.mode, provider: event.provider, sources: event.sources }),
                true,
              );
              break;
            case "delta":
              if (event.text) patch(assistantId, (m) => ({ ...m, content: m.content + event.text }), true);
              break;
            case "done": {
              finished = true;
              const current = stateRef.current.messages.find((m) => m.id === assistantId);
              if (current?.content.trim()) patch(assistantId, (m) => ({ ...m, status: "done" }), true);
              else fail({ kind: "stream", message: "KAI didn't return an answer this time." });
              break;
            }
            case "error":
              finished = true;
              fail({ kind: "stream", message: "KAI ran into a problem while answering." });
              break;
          }
        };

        for await (const event of readKaiStream(res.body)) {
          if (controller.signal.aborted) return;
          handle(event);
          if (finished) break;
        }

        if (!finished && !controller.signal.aborted) {
          const current = stateRef.current.messages.find((m) => m.id === assistantId);
          if (current?.content.trim()) patch(assistantId, (m) => ({ ...m, status: "done" }), true);
          else fail({ kind: "stream", message: "KAI's answer ended unexpectedly." });
        }
      } catch {
        // Aborts are finalised by `abortCurrent`; anything else is a network failure.
        if (!controller.signal.aborted) {
          fail({ kind: "network", message: "Couldn't reach KAI. Check your connection and try again." });
        }
      } finally {
        if (controllerRef.current === controller) controllerRef.current = null;
      }
    },
    [patch],
  );

  const send = useCallback(
    (raw: string, opts?: SendOptions) => {
      const text = raw.trim().slice(0, KAI_LIMITS.user);
      if (!text) return;
      abortCurrent();

      const scope =
        opts && opts.projectSlug !== undefined ? normaliseSlug(opts.projectSlug) : stateRef.current.scope;
      const user: KaiMessage = { id: uid(), role: "user", content: text, status: "done" };
      const assistant: KaiMessage = { id: uid(), role: "assistant", content: "", status: "streaming" };
      const history = toRequestMessages([...stateRef.current.messages, user]);

      commit((s) => ({ scope, messages: [...s.messages, user, assistant] }));
      void run(assistant.id, history, scope);
    },
    [abortCurrent, commit, run],
  );

  const retry = useCallback(
    (assistantId: string) => {
      const messages = stateRef.current.messages;
      const index = messages.findIndex((m) => m.id === assistantId);
      if (index < 0) return;
      let userIndex = -1;
      for (let i = index - 1; i >= 0; i -= 1) {
        if (messages[i].role === "user") {
          userIndex = i;
          break;
        }
      }
      if (userIndex < 0) return;
      const question = messages[userIndex].content;
      abortCurrent();
      // Drop the failed turn, then ask again so the history stays clean.
      commit((s) => ({ ...s, messages: s.messages.slice(0, userIndex) }));
      send(question);
    },
    [abortCurrent, commit, send],
  );

  const clear = useCallback(() => {
    abortCurrent();
    commit(() => EMPTY);
  }, [abortCurrent, commit]);

  const setScope = useCallback(
    (slug: string | null) => commit((s) => ({ ...s, scope: normaliseSlug(slug) })),
    [commit],
  );

  const isStreaming = state.messages.some((m) => m.status === "streaming");

  // Persist completed states only (not every streamed token).
  useEffect(() => {
    if (!isStreaming) persist(state);
  }, [state, isStreaming]);

  // Abort any in-flight request if the provider unmounts.
  useEffect(() => () => controllerRef.current?.abort(), []);

  return useMemo<KaiChat>(
    () => ({
      messages: state.messages,
      scope: state.scope,
      isStreaming,
      send,
      stop: abortCurrent,
      clear,
      retry,
      setScope,
    }),
    [state, isStreaming, send, abortCurrent, clear, retry, setScope],
  );
}
