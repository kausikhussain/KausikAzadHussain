"use client";

import { useEffect } from "react";
import "./globals.css";

/**
 * Replaces the root layout when it fails, so it renders its own <html>/<body>.
 * Fonts and the theme provider aren't available here; it uses the dark tokens and system fonts.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en" className="dark">
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <title>Something went wrong</title>
        <main className="flex min-h-dvh items-center px-6 py-24">
          <div className="mx-auto w-full max-w-2xl">
            <p className="label-mono">
              <span className="text-warning">Error</span> / Site unavailable
            </p>
            <h1 className="mt-6 font-serif text-[clamp(2.5rem,8vw,5rem)] leading-[0.95] tracking-tight">
              The site hit an unexpected error.
            </h1>
            <p className="mt-6 text-base leading-relaxed text-muted-foreground">
              Please try again. If the problem continues, reload the page in a minute.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => retry()}
                className="inline-flex h-12 items-center rounded-full bg-foreground px-6 text-sm font-medium text-background"
              >
                Try again
              </button>
              {/* A full reload is the point here: the root layout itself failed. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/" className="inline-flex h-12 items-center rounded-full border border-foreground/20 px-6 text-sm font-medium">
                Reload home
              </a>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
