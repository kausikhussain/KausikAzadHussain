"use client";

/**
 * KAI client state, shared by the whole app (mounted once in the root layout).
 *
 * Two contexts on purpose:
 *  - `KaiControlContext` (the public `KaiApi`: open/close/ask) changes only when the
 *    panel opens or closes, so sections that just need `ask()` never re-render while
 *    an answer streams.
 *  - `KaiChatContext` carries the live conversation and is read by the panel only.
 */

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { useKaiChat, type KaiChat } from "./use-kai-chat";

export interface KaiApi {
  isOpen: boolean;
  open(): void;
  close(): void;
  toggle(): void;
  /** Opens the panel and immediately sends `question`. `projectSlug` scopes retrieval to that case study. */
  ask(question: string, opts?: { projectSlug?: string }): void;
}

const KaiControlContext = createContext<KaiApi | null>(null);
const KaiChatContext = createContext<KaiChat | null>(null);

export function KaiProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const chat = useKaiChat();
  const { send } = chat;

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((v) => !v), []);
  const ask = useCallback(
    (question: string, opts?: { projectSlug?: string }) => {
      setIsOpen(true);
      // A general question (no slug) clears any project scope from an earlier "Ask about this project".
      send(question, { projectSlug: opts?.projectSlug ?? null });
    },
    [send],
  );

  const api = useMemo<KaiApi>(() => ({ isOpen, open, close, toggle, ask }), [isOpen, open, close, toggle, ask]);

  return (
    <KaiControlContext.Provider value={api}>
      <KaiChatContext.Provider value={chat}>{children}</KaiChatContext.Provider>
    </KaiControlContext.Provider>
  );
}

const noop = () => {};
const DETACHED: KaiApi = { isOpen: false, open: noop, close: noop, toggle: noop, ask: noop };

/**
 * Public KAI API. Outside a `KaiProvider` (e.g. an isolated error boundary) it degrades
 * to a no-op instead of crashing the page.
 */
export function useKai(): KaiApi {
  return useContext(KaiControlContext) ?? DETACHED;
}

/** Internal: the live conversation, for KAI's own UI. */
export function useKaiConversation(): KaiChat {
  const ctx = useContext(KaiChatContext);
  if (!ctx) throw new Error("useKaiConversation() must be used inside <KaiProvider>.");
  return ctx;
}
