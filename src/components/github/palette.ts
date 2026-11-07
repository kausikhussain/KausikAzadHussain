import type { CSSProperties } from "react";
import type { LanguageBreakdown } from "@/lib/github";

/**
 * Language colours come from the site's theme tokens (never GitHub's linguist colours).
 * Fixed slot order, assigned by the primary-language ranking, so a language keeps its
 * colour in every chart and list in this section. Everything past the fourth slot folds
 * into a hatched neutral "Other", so identity never relies on a fifth similar hue.
 * Slots were checked with a palette validator: adjacent pairs clear the CVD and normal-vision
 * separation floors and 3:1 contrast on both themes (the brand tokens sit outside the ideal
 * lightness band, and ink-soft is intentionally neutral), so identity is also carried by the
 * legend table that lists every language by name.
 */
const SLOTS = ["var(--signal)", "var(--signal-2)", "var(--planned)", "var(--ink-soft)"] as const;

export const OTHER_STYLE: CSSProperties = {
  backgroundColor: "color-mix(in oklab, var(--muted-foreground) 35%, transparent)",
  backgroundImage:
    "repeating-linear-gradient(135deg, var(--muted-foreground) 0 1.5px, transparent 1.5px 4px)",
};

export type LanguageColors = Map<string, string>;

export function buildLanguageColors(primary: LanguageBreakdown): LanguageColors {
  return new Map(primary.items.slice(0, SLOTS.length).map((item, i) => [item.language, SLOTS[i]]));
}

/** Inline style for a swatch / bar segment / dot. */
export function languageStyle(language: string | null, colors: LanguageColors): CSSProperties {
  const c = language ? colors.get(language) : undefined;
  return c ? { backgroundColor: c } : OTHER_STYLE;
}
