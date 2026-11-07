/**
 * A deliberately tiny, safe markdown renderer for KAI answers.
 *
 * Everything becomes React elements built from text nodes — there is no
 * dangerouslySetInnerHTML and no HTML passthrough, so a model (or a prompt-injected
 * answer) can never inject markup or script. Supported subset:
 *   paragraphs, single line breaks, **bold**, *italic*, `inline code`, fenced code,
 *   "-"/"*"/"•" bullet lists, "1." / "1)" ordered lists, "#" headings (rendered as
 *   strong lines) and [label](url) links. Links pass through `classifyHref`:
 *   "/path" → next/link, https:// → new tab, mailto: → mail link, anything else
 *   (javascript:, data:, http:, …) → the label as plain text.
 *
 * Partial markdown mid-stream (e.g. an unclosed "**") simply renders literally
 * until the closing marker arrives.
 */

import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { classifyHref } from "./safe-href";

type Block =
  | { type: "p"; lines: string[] }
  | { type: "heading"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[]; start: number }
  | { type: "code"; text: string; lang: string };

const FENCE = /^\s*```\s*([\w+-]*)\s*$/;
const BULLET = /^\s*[-*•]\s+(.*)$/;
const ORDERED = /^\s*(\d{1,3})[.)]\s+(.*)$/;
const HEADING = /^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/;
const QUOTE = /^\s*>\s?(.*)$/;
const RULE = /^\s*([-*_])(\s*\1){2,}\s*$/;
const CONTINUATION = /^\s{2,}\S/;

/** Splits markdown source into blocks. Exported for tests. */
export function parseBlocks(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let current: Block | null = null;

  const close = () => {
    if (current) blocks.push(current);
    current = null;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    const fence = FENCE.exec(line);
    if (fence) {
      close();
      const body: string[] = [];
      i += 1;
      while (i < lines.length && !FENCE.test(lines[i])) {
        body.push(lines[i]);
        i += 1;
      }
      blocks.push({ type: "code", text: body.join("\n"), lang: fence[1] });
      continue;
    }

    if (!line.trim()) {
      close();
      continue;
    }
    if (RULE.test(line)) {
      close();
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      close();
      blocks.push({ type: "heading", text: heading[1] });
      continue;
    }

    const bullet = BULLET.exec(line);
    if (bullet) {
      if (current?.type !== "ul") {
        close();
        current = { type: "ul", items: [] };
      }
      current.items.push(bullet[1]);
      continue;
    }

    const ordered = ORDERED.exec(line);
    if (ordered) {
      if (current?.type !== "ol") {
        close();
        current = { type: "ol", items: [], start: Number(ordered[1]) || 1 };
      }
      current.items.push(ordered[2]);
      continue;
    }

    // Indented line directly under a list item continues that item.
    if ((current?.type === "ul" || current?.type === "ol") && CONTINUATION.test(line)) {
      const items: string[] = current.items;
      items[items.length - 1] += ` ${line.trim()}`;
      continue;
    }

    const text = QUOTE.exec(line)?.[1] ?? line;
    if (current?.type !== "p") {
      close();
      current = { type: "p", lines: [] };
    }
    current.lines.push(text.trim());
  }
  close();
  return blocks;
}

/*
 * Inline tokens, in priority order at any position:
 *   1 `code`   2 **bold**   3/4 [label](url)   5 *italic*
 * Italic requires non-space characters inside the markers so "2 * 3 * 4" stays literal.
 */
const INLINE = /`([^`\n]+)`|\*\*(?=\S)([^\n]*?\S)\*\*|\[([^\]\n]+)\]\(([^()\s]+)\)|\*(?=[^\s*])([^*\n]*?[^\s*])\*/g;
const MAX_DEPTH = 4;

interface InlineOptions {
  onNavigate?: () => void;
}

const linkClass =
  "text-foreground underline decoration-signal/50 decoration-1 underline-offset-[3px] transition-colors hover:decoration-signal";

function renderLink(label: string, rawHref: string, key: string, depth: number, opts: InlineOptions): ReactNode {
  const children = renderInline(label, opts, depth + 1, key);
  const safe = classifyHref(rawHref);
  if (!safe) return <Fragment key={key}>{children}</Fragment>;

  if (safe.kind === "internal") {
    return (
      <Link key={key} href={safe.href} className={linkClass} onClick={opts.onNavigate}>
        {children}
      </Link>
    );
  }
  if (safe.kind === "mailto") {
    return (
      <a key={key} href={safe.href} className={linkClass}>
        {children}
      </a>
    );
  }
  return (
    <a key={key} href={safe.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
      {children}
      <ArrowUpRight aria-hidden className="ml-0.5 inline size-3 -translate-y-px opacity-60" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function renderInline(text: string, opts: InlineOptions, depth = 0, keyPrefix = "i"): ReactNode[] {
  if (depth > MAX_DEPTH) return [text];
  const out: ReactNode[] = [];
  const re = new RegExp(INLINE.source, "g");
  let last = 0;
  let match: RegExpExecArray | null;
  let n = 0;

  while ((match = re.exec(text))) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const key = `${keyPrefix}-${n++}`;
    const [, code, bold, label, href, italic] = match;
    if (code !== undefined) {
      out.push(
        <code key={key} className="rounded-[5px] border border-hairline bg-surface-2/70 px-1 py-px font-mono text-[0.85em]">
          {code}
        </code>,
      );
    } else if (bold !== undefined) {
      out.push(
        <strong key={key} className="font-semibold text-foreground">
          {renderInline(bold, opts, depth + 1, key)}
        </strong>,
      );
    } else if (label !== undefined && href !== undefined) {
      out.push(renderLink(label, href, key, depth, opts));
    } else if (italic !== undefined) {
      out.push(<em key={key}>{renderInline(italic, opts, depth + 1, key)}</em>);
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export interface MarkdownProps {
  content: string;
  className?: string;
  /** Rendered inline at the end of the last text block (used for the streaming caret). */
  trailing?: ReactNode;
  /** Called when an internal link is followed (the panel uses it to close the mobile sheet). */
  onNavigate?: () => void;
}

export function Markdown({ content, className, trailing, onNavigate }: MarkdownProps) {
  const blocks = parseBlocks(content);
  const opts: InlineOptions = { onNavigate };
  const lastIndex = blocks.length - 1;

  return (
    <div className={cn("space-y-3 break-words", className)}>
      {blocks.map((block, b) => {
        const tail = b === lastIndex ? trailing : null;
        switch (block.type) {
          case "p":
            return (
              <p key={b}>
                {block.lines.map((line, l) => (
                  <Fragment key={l}>
                    {l > 0 ? <br /> : null}
                    {renderInline(line, opts, 0, `${b}-${l}`)}
                  </Fragment>
                ))}
                {tail}
              </p>
            );
          case "heading":
            return (
              <p key={b} className="font-semibold text-foreground">
                {renderInline(block.text, opts, 0, `${b}`)}
                {tail}
              </p>
            );
          case "ul":
          case "ol": {
            const items = block.items.map((item, i) => (
              <li key={i} className="pl-1">
                {renderInline(item, opts, 0, `${b}-${i}`)}
                {i === block.items.length - 1 ? tail : null}
              </li>
            ));
            return block.type === "ul" ? (
              <ul key={b} className="list-disc space-y-1.5 pl-5 marker:text-signal/70">
                {items}
              </ul>
            ) : (
              <ol
                key={b}
                start={block.start !== 1 ? block.start : undefined}
                className="list-decimal space-y-1.5 pl-5 marker:font-mono marker:text-[0.8em] marker:text-muted-foreground"
              >
                {items}
              </ol>
            );
          }
          case "code":
            return (
              <Fragment key={b}>
                <pre className="overflow-x-auto rounded-lg border border-hairline bg-surface-2/60 p-3 font-mono text-[0.78rem] leading-relaxed">
                  <code data-lang={block.lang || undefined}>{block.text}</code>
                </pre>
                {tail}
              </Fragment>
            );
        }
      })}
      {blocks.length === 0 && trailing ? <p>{trailing}</p> : null}
    </div>
  );
}

/** Strips markdown syntax for screen-reader announcements. */
export function markdownToPlainText(source: string): string {
  return source
    .replace(/```[\s\S]*?(```|$)/g, " ")
    .replace(/\[([^\]\n]+)\]\([^)\s]*\)/g, "$1")
    .replace(/(\*\*|`|^#{1,6}\s+|^\s*[-*•]\s+|^\s*>\s?)/gm, "")
    .replace(/\*(?=\S)([^*\n]*?\S)\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}
