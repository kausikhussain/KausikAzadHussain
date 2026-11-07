"use client";

import { useSyncExternalStore } from "react";
import { formatDate, formatRelative } from "./format";

const MINUTE = 60_000;

function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, MINUTE);
  return () => window.clearInterval(id);
}

// Bucketed to the minute so consecutive reads are stable between ticks.
const getSnapshot = (): number | null => Math.floor(Date.now() / MINUTE) * MINUTE;
// The server (and the cached prerender) never knows "now": it renders the absolute date.
const getServerSnapshot = (): number | null => null;

/**
 * Renders an absolute UTC date on the server and during hydration, then switches to
 * "x days ago" on the client. The absolute date stays available as the tooltip.
 */
export function RelativeTime({ iso, className }: { iso: string; className?: string }) {
  const now = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const absolute = formatDate(iso);
  return (
    <time dateTime={iso} title={absolute} className={className}>
      {now === null ? absolute : formatRelative(iso, now)}
    </time>
  );
}
