import { cn } from "@/lib/utils";

/**
 * KAI's mark: a four-point "signal" star with a small satellite node, echoing the
 * site's neural-lattice motif. Decorative; always pair it with a text label.
 */
export function KaiMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden focusable="false" className={cn("size-5", className)}>
      <path
        d="M11 3.5c.45 4.3 2.9 6.75 7.2 7.2-4.3.45-6.75 2.9-7.2 7.2-.45-4.3-2.9-6.75-7.2-7.2 4.3-.45 6.75-2.9 7.2-7.2Z"
        fill="currentColor"
      />
      <circle cx="19" cy="18.5" r="1.6" fill="currentColor" opacity="0.75" />
      <path d="M13.6 13.3 17.8 17.3" stroke="currentColor" strokeWidth="0.9" strokeLinecap="round" opacity="0.45" />
    </svg>
  );
}
