import { ArrowUpRight, ExternalLink, FileText, PlayCircle } from "lucide-react";
import type { ExternalLink as Link, LinkKind } from "@/content";
import { cn } from "@/lib/utils";

/** lucide no longer ships brand marks, so the GitHub mark is inlined. */
export function GitHubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={cn("size-4 fill-current", className)}>
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

function LinkIcon({ kind, className }: { kind: LinkKind; className?: string }) {
  switch (kind) {
    case "github":
      return <GitHubMark className={className} />;
    case "live":
      return <span aria-hidden className={cn("size-2 rounded-full bg-success", className)} />;
    case "paper":
      return <FileText aria-hidden className={cn("size-4", className)} />;
    case "demo":
      return <PlayCircle aria-hidden className={cn("size-4", className)} />;
    default:
      return <ExternalLink aria-hidden className={cn("size-4", className)} />;
  }
}

const KIND_LABEL: Record<LinkKind, string> = {
  github: "Source",
  live: "Live site",
  paper: "Paper",
  demo: "Demo",
  other: "Link",
};

/** Hero link buttons (GitHub first, then live, then the rest). Renders nothing when empty. */
export function LinkButtons({ links, className }: { links: Link[]; className?: string }) {
  if (links.length === 0) return null;
  const order: LinkKind[] = ["github", "live", "demo", "paper", "other"];
  const sorted = [...links].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  return (
    <ul className={cn("flex flex-wrap gap-3", className)}>
      {sorted.map((link, i) => (
        <li key={link.href}>
          <a
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "group inline-flex h-11 items-center gap-2.5 rounded-full px-5 text-sm font-medium transition-colors duration-300",
              i === 0
                ? "bg-foreground text-background hover:bg-foreground/85"
                : "border border-hairline text-foreground hover:border-foreground/30 hover:bg-surface-2/60",
            )}
          >
            <LinkIcon kind={link.kind} />
            {link.label}
            <ArrowUpRight
              aria-hidden
              className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Larger link cards for the closing "Links" section. */
export function LinkCards({ links }: { links: Link[] }) {
  return (
    // minmax(0,1fr): an implicit `auto` column would grow to the URL's width and overflow phones.
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
      {links.map((link) => (
        <li key={link.href} className="min-w-0">
          <a
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex h-full items-center gap-4 rounded-2xl border border-hairline bg-card/60 p-5 transition-colors duration-300 hover:border-foreground/25 hover:bg-card"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-full border border-hairline text-foreground">
              <LinkIcon kind={link.kind} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="label-mono block text-[0.62rem]">{KIND_LABEL[link.kind]}</span>
              <span className="mt-1 block text-base text-foreground">{link.label}</span>
              <span className="mt-0.5 block truncate font-mono text-[0.7rem] text-muted-foreground">
                {link.href.replace(/^https?:\/\//, "").replace(/\/$/, "")}
              </span>
            </span>
            <ArrowUpRight
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground"
            />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
