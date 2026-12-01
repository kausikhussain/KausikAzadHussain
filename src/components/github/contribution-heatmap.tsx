import type { ContributionCalendar, ContributionDay } from "@/lib/github";
import { formatDate, MONTHS } from "./format";

const CELL = 11;
const STEP = 13; // 11px cell + 2px surface gap
const LEFT = 30; // weekday label gutter
const TOP = 18; // month label row

/** One hue, light → dark (sequential), from theme tokens only. Level 0 is a neutral well. */
const LEVEL_FILL: Record<ContributionDay["level"], { fill: string; opacity: number }> = {
  0: { fill: "color-mix(in oklab, var(--foreground) 9%, transparent)", opacity: 1 },
  1: { fill: "var(--signal)", opacity: 0.3 },
  2: { fill: "var(--signal)", opacity: 0.52 },
  3: { fill: "var(--signal)", opacity: 0.76 },
  4: { fill: "var(--signal)", opacity: 1 },
};

const WEEKDAY_LABELS: [number, string][] = [
  [1, "Mon"],
  [3, "Wed"],
  [5, "Fri"],
];

function utcParts(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, (m || 1) - 1, d || 1)).getUTCDay();
  return { year: y, month: (m || 1) - 1, weekday: Number.isFinite(weekday) ? weekday : 0 };
}

const plural = (n: number, word: string) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;

/** Month labels where the month changes, at least 3 columns apart so they never collide. */
function monthLabels(weeks: ContributionDay[][]) {
  const labels: { x: number; text: string }[] = [];
  let prevMonth = -1;
  let lastCol = -10;
  weeks.forEach((week, col) => {
    const first = week[0];
    if (!first) return;
    const { month } = utcParts(first.date);
    if (month !== prevMonth) {
      if (col - lastCol >= 3) {
        labels.push({ x: LEFT + col * STEP, text: MONTHS[month] });
        lastCol = col;
      } else if (labels.length) {
        // Prefer the newer month over a cramped partial first column.
        labels[labels.length - 1] = { x: LEFT + col * STEP, text: MONTHS[month] };
        lastCol = col;
      }
      prevMonth = month;
    }
  });
  return labels;
}

function monthlyTotals(weeks: ContributionDay[][]) {
  const map = new Map<string, { label: string; count: number }>();
  for (const day of weeks.flat()) {
    const { year, month } = utcParts(day.date);
    const key = `${year}-${String(month + 1).padStart(2, "0")}`;
    const entry = map.get(key) ?? { label: `${MONTHS[month]} ${year}`, count: 0 };
    entry.count += day.count;
    map.set(key, entry);
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => v);
}

/**
 * 53 × 7 contribution heatmap drawn from GitHub's GraphQL calendar. Static SVG (no motion).
 * The total is exactly `totalContributions`; a per-month table offers the same data as text.
 */
export function ContributionHeatmap({ calendar }: { calendar: ContributionCalendar }) {
  const weeks = calendar.weeks.filter((w) => w.length);
  const days = weeks.flat();
  const width = LEFT + weeks.length * STEP;
  const height = TOP + 7 * STEP;
  const summary = `${plural(calendar.total, "contribution")} in the last year`;
  const range = days.length ? `${formatDate(days[0].date)} to ${formatDate(days[days.length - 1].date)}` : "";
  const months = monthlyTotals(weeks);

  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span
          className="text-metal font-mono text-[clamp(2.2rem,5vw,4rem)] font-medium leading-none tracking-[-0.04em] tabular-nums"
          data-testid="contribution-total"
        >
          {calendar.total.toLocaleString("en-US")}
        </span>
        <span className="text-sm text-muted-foreground">
          {calendar.total === 1 ? "contribution" : "contributions"} in the last year
          {range ? <span className="sr-only"> ({range})</span> : null}
        </span>
      </p>

      <div
        role="region"
        aria-label="Contribution calendar (scrolls horizontally on small screens)"
        tabIndex={0}
        data-lenis-prevent
        className="mt-5 overflow-x-auto rounded-xl border border-hairline bg-background/50 p-4 shadow-[inset_0_1px_0_rgb(255_255_255/0.04)]"
      >
        <svg
          role="img"
          aria-label={`Contribution calendar: ${summary}${range ? `, ${range}` : ""}. Monthly totals are in the table below.`}
          viewBox={`0 0 ${width} ${height}`}
          className="block h-auto w-full min-w-[680px] max-w-[980px]"
        >
          {monthLabels(weeks).map((l) => (
            <text key={`${l.x}-${l.text}`} x={l.x} y={11} className="fill-muted-foreground font-mono text-[9px]">
              {l.text}
            </text>
          ))}
          {WEEKDAY_LABELS.map(([row, text]) => (
            <text key={text} x={0} y={TOP + row * STEP + 9} className="fill-muted-foreground font-mono text-[9px]">
              {text}
            </text>
          ))}
          {weeks.map((week, col) =>
            week.map((day) => {
              const { weekday } = utcParts(day.date);
              const tone = LEVEL_FILL[day.level];
              return (
                <rect
                  key={day.date}
                  x={LEFT + col * STEP}
                  y={TOP + weekday * STEP}
                  width={CELL}
                  height={CELL}
                  rx={2.5}
                  style={{ fill: tone.fill, fillOpacity: tone.opacity }}
                >
                  <title>{`${plural(day.count, "contribution")} on ${formatDate(day.date)}`}</title>
                </rect>
              );
            }),
          )}
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div aria-hidden className="flex items-center gap-1.5 font-mono text-[0.65rem] uppercase tracking-[0.14em] text-muted-foreground">
          <span className="mr-1">Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className="size-2.5 rounded-[2.5px]"
              style={{ backgroundColor: LEVEL_FILL[lvl].fill, opacity: lvl === 0 ? 1 : LEVEL_FILL[lvl].opacity }}
            />
          ))}
          <span className="ml-1">More</span>
        </div>
        <details className="group text-sm">
          <summary className="inline-flex min-h-10 cursor-pointer list-none items-center gap-2 text-ink-soft underline decoration-hairline underline-offset-[6px] hover:decoration-signal [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Show monthly totals</span>
            <span className="hidden group-open:inline">Hide monthly totals</span>
          </summary>
          <table className="mt-3 w-full min-w-56 border-collapse text-sm">
            <caption className="caption-top pb-2 text-left text-[0.8rem] text-muted-foreground">
              Contributions per month, summed from the same calendar
            </caption>
            <thead>
              <tr className="border-b border-hairline text-left">
                <th scope="col" className="label-mono pb-2 font-normal">
                  Month
                </th>
                <th scope="col" className="label-mono pb-2 text-right font-normal">
                  Contributions
                </th>
              </tr>
            </thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.label} className="border-b border-hairline last:border-b-0">
                  <th scope="row" className="py-1.5 text-left font-normal text-foreground">
                    {m.label}
                  </th>
                  <td className="py-1.5 text-right font-mono tabular-nums text-ink-soft">{m.count.toLocaleString("en-US")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </div>
    </div>
  );
}
