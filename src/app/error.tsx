"use client";

import Link from "next/link";
import { useEffect } from "react";
import { RotateCcw } from "lucide-react";

/** Segment error boundary: friendly copy, a retry, and a way home. Rendered inside the root layout. */
export default function SegmentError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    typeof error === "object" && error !== null && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <section aria-labelledby="error-title" className="flex min-h-[80svh] items-center py-32">
      <div className="container-x">
        <div className="max-w-2xl">
          <p className="label-mono flex items-center gap-3">
            <span className="text-warning">Error</span>
            <span aria-hidden className="h-px w-8 bg-hairline" />
            <span>Unexpected state</span>
          </p>
          <h1 id="error-title" className="display mt-6 text-[clamp(2.75rem,8vw,6rem)] text-foreground">
            Something <em>slipped</em>.
          </h1>
          <p className="mt-6 text-base leading-relaxed text-muted-foreground md:text-lg">
            This part of the page failed to load. It&apos;s usually temporary, so trying again tends to fix it.
            If it keeps happening, the rest of the site still works.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => retry()}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
            >
              <RotateCcw aria-hidden className="size-4" />
              Try again
            </button>
            <Link
              href="/"
              className="inline-flex h-12 items-center rounded-full border border-foreground/20 px-6 text-sm font-medium text-foreground transition-colors hover:border-foreground/50"
            >
              Back home
            </Link>
          </div>
          {digest ? <p className="mt-8 font-mono text-[0.68rem] text-muted-foreground">Reference: {digest}</p> : null}
        </div>
      </div>
    </section>
  );
}
