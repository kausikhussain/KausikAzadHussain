/**
 * URL allow-list for anything KAI renders as a link (markdown links and source chips).
 *
 *  - internal: a same-origin path starting with a single "/" (rendered with next/link)
 *  - external: an absolute https:// URL (new tab, rel="noopener noreferrer")
 *  - mailto:   an email address
 *
 * Everything else (javascript:, data:, vbscript:, http:, protocol-relative "//host",
 * backslash tricks like "/\host", whitespace/control characters) is rejected and the
 * caller renders plain text instead.
 */

export type SafeHref =
  | { kind: "internal"; href: string }
  | { kind: "external"; href: string }
  | { kind: "mailto"; href: string };

// Whitespace, control characters and backslashes never appear in a link we want to follow.
const UNSAFE_CHARS = /[\s\u0000-\u001f\u007f\\<>"'`]/;

export function classifyHref(raw: string): SafeHref | null {
  const href = raw.trim();
  if (!href || href.length > 2048 || UNSAFE_CHARS.test(href)) return null;

  if (href.startsWith("/")) {
    // "//evil.com" is protocol-relative, i.e. external over whatever scheme the page uses.
    if (href.startsWith("//")) return null;
    return { kind: "internal", href };
  }

  if (/^https:\/\//i.test(href)) {
    try {
      const url = new URL(href);
      if (url.protocol === "https:" && url.hostname) return { kind: "external", href: url.href };
    } catch {
      /* fall through */
    }
    return null;
  }

  if (/^mailto:/i.test(href)) {
    const address = href.slice("mailto:".length).split("?")[0];
    if (/^[^@\s/]+@[^@\s/]+\.[^@\s/]+$/.test(address)) return { kind: "mailto", href };
    return null;
  }

  return null;
}
