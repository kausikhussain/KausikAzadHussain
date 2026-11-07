import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { KaiLaunchButton } from "@/components/layout/site-header";

export const metadata: Metadata = {
  title: "Signal lost",
  description: "This page doesn't exist.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <section aria-labelledby="not-found-title" className="relative isolate flex min-h-[100svh] items-center overflow-hidden py-32">
      {/* Measurement plane with a broken trace: the signal stops mid-grid. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="hairline-grid absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_60%_55%_at_50%_45%,black,transparent_75%)]" />
        <div className="absolute left-0 top-[46%] h-px w-[46%] bg-linear-to-r from-transparent via-signal/50 to-signal" />
        <div className="absolute left-[46%] top-[46%] size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal shadow-[0_0_18px_var(--signal)] motion-safe:animate-pulse-soft" />
        <div className="absolute left-[calc(46%+1.5rem)] top-[46%] h-px w-[30%] bg-[repeating-linear-gradient(to_right,var(--hairline)_0_6px,transparent_6px_14px)]" />
      </div>

      <div className="container-x">
        <div className="max-w-3xl">
          <p className="label-mono flex items-center gap-3">
            <span className="text-signal">404</span>
            <span aria-hidden className="h-px w-8 bg-hairline" />
            <span>No route</span>
          </p>
          <h1 id="not-found-title" className="display mt-6 text-[clamp(3.25rem,10vw,8rem)] text-foreground">
            Signal <em className="text-gradient-signal pr-[0.06em]">lost</em>.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
            The page you were looking for isn&apos;t on this network. It may have moved, or the link may have a
            typo. Head back home, browse the projects, or ask KAI where to find it.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="group inline-flex h-12 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
            >
              <ArrowLeft aria-hidden className="size-4 transition-transform duration-500 ease-out-expo group-hover:-translate-x-0.5" />
              Back home
            </Link>
            <Link
              href="/projects"
              className="group inline-flex h-12 items-center gap-2 rounded-full border border-foreground/20 px-6 text-sm font-medium text-foreground transition-colors hover:border-foreground/50"
            >
              All projects
              <ArrowRight aria-hidden className="size-4 transition-transform duration-500 ease-out-expo group-hover:translate-x-0.5" />
            </Link>
            <KaiLaunchButton className="h-12 px-5 text-sm" />
          </div>
        </div>
      </div>
    </section>
  );
}
