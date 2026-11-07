"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const noopSubscribe = () => () => {};

/** `false` during SSR and hydration, `true` afterwards; avoids a setState-in-effect mount flag. */
export function useMounted(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/**
 * Sun/moon theme switch. The icon is chosen by CSS (`dark:` variant), so the server markup
 * is already correct; the accessible name describes the *action* and is only made specific
 * after mount, when the resolved theme is known.
 */
export function ThemeToggle({ className, withLabel = false }: { className?: string; withLabel?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const isDark = mounted ? resolvedTheme !== "light" : true;
  const actionLabel = mounted ? (isDark ? "Switch to light theme" : "Switch to dark theme") : "Toggle theme";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={withLabel ? undefined : actionLabel}
      title={withLabel ? undefined : actionLabel}
      className={cn(
        "group relative inline-flex size-10 shrink-0 items-center justify-center gap-3 rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground",
        withLabel && "h-11 w-auto rounded-full border border-hairline px-4 text-sm",
        className,
      )}
    >
      <span aria-hidden className="relative grid size-[1.1rem] place-items-center">
        {/* Dark theme shows the sun (the action is "go light"); light theme shows the moon. */}
        <Sun className="absolute size-[1.1rem] -rotate-90 scale-50 opacity-0 transition-[transform,opacity] duration-500 ease-out-expo dark:rotate-0 dark:scale-100 dark:opacity-100 dark:group-hover:rotate-45" />
        <Moon className="absolute size-[1.05rem] rotate-0 scale-100 opacity-100 transition-[transform,opacity] duration-500 ease-out-expo group-hover:-rotate-12 dark:rotate-90 dark:scale-50 dark:opacity-0 dark:group-hover:rotate-90" />
      </span>
      {withLabel ? <span>{actionLabel === "Toggle theme" ? "Theme" : actionLabel}</span> : null}
    </button>
  );
}
