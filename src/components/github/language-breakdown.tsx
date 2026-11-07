import type { LanguageBreakdown as Breakdown } from "@/lib/github";
import { formatBytes, formatPercent } from "./format";
import { languageStyle, OTHER_STYLE, type LanguageColors } from "./palette";

/**
 * Proportional bar + legend table. The bar is decorative (aria-hidden); the table is the
 * accessible, exact version of the same numbers and doubles as the legend.
 */
export function LanguageBreakdown({
  breakdown,
  colors,
  caption,
}: {
  breakdown: Breakdown;
  colors: LanguageColors;
  /** Exact description of what was counted, e.g. "Primary language of 14 original repos". */
  caption: string;
}) {
  const isBytes = breakdown.basis === "bytes";
  const formatValue = (v: number) => (isBytes ? formatBytes(v) : String(v));

  if (!breakdown.items.length || breakdown.total <= 0) {
    return (
      <p className="text-sm text-muted-foreground">
        GitHub reports no primary language for these repositories, so there is nothing to chart.
      </p>
    );
  }

  const named = breakdown.items.filter((i) => colors.has(i.language));
  const rest = breakdown.items.filter((i) => !colors.has(i.language));
  const restValue = rest.reduce((a, b) => a + b.value, 0);
  const segments = [
    ...named.map((i) => ({ key: i.language, label: i.language, value: i.value, share: i.share, style: languageStyle(i.language, colors) })),
    ...(restValue > 0
      ? [{ key: "__other", label: `Other (${rest.length})`, value: restValue, share: restValue / breakdown.total, style: OTHER_STYLE }]
      : []),
  ];

  return (
    <div>
      {/* Proportional bar: 2px surface gaps between segments, rounded ends. */}
      <div aria-hidden className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full" data-testid={`language-bar-${breakdown.basis}`}>
        {segments.map((s) => (
          <span
            key={s.key}
            title={`${s.label}: ${formatValue(s.value)} (${formatPercent(s.share)})`}
            className="h-full min-w-1 first:rounded-l-full last:rounded-r-full"
            style={{ ...s.style, flexGrow: s.value, flexBasis: 0 }}
          />
        ))}
      </div>

      <table className="mt-5 w-full border-collapse text-sm">
        <caption className="caption-top pb-3 text-left text-[0.8rem] leading-relaxed text-muted-foreground">
          {caption}
        </caption>
        <thead>
          <tr className="border-b border-hairline text-left">
            <th scope="col" className="label-mono pb-2 font-normal">
              Language
            </th>
            <th scope="col" className="label-mono pb-2 text-right font-normal">
              {isBytes ? "Bytes" : "Repos"}
            </th>
            <th scope="col" className="label-mono pb-2 pl-4 text-right font-normal">
              Share
            </th>
          </tr>
        </thead>
        <tbody>
          {breakdown.items.map((item) => (
            <tr key={item.language} className="border-b border-hairline last:border-b-0">
              <th scope="row" className="py-2.5 text-left font-normal text-foreground">
                <span className="inline-flex items-center gap-2.5">
                  <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={languageStyle(item.language, colors)} />
                  {item.language}
                  {colors.has(item.language) ? null : <span className="sr-only"> (grouped as Other in the bar)</span>}
                </span>
              </th>
              <td className="py-2.5 text-right font-mono tabular-nums text-ink-soft">{formatValue(item.value)}</td>
              <td className="py-2.5 pl-4 text-right font-mono tabular-nums text-muted-foreground">{formatPercent(item.share)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
