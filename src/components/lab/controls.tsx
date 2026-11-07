"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Range                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Native range input styled as an instrument fader: 2px hairline track filled
 * with the signal colour up to the thumb, 44px tall hit area. `touch-pan-y`
 * keeps vertical page scrolling working when a drag starts on the slider.
 */
const RANGE = cn(
  "block h-11 w-full cursor-pointer appearance-none bg-transparent touch-pan-y",
  "[--track:color-mix(in_oklab,var(--foreground)_16%,transparent)]",
  "[&::-webkit-slider-runnable-track]:h-0.5 [&::-webkit-slider-runnable-track]:rounded-full",
  "[&::-webkit-slider-runnable-track]:bg-[linear-gradient(to_right,var(--signal)_var(--fill),var(--track)_var(--fill))]",
  "[&::-webkit-slider-thumb]:-mt-[7px] [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none",
  "[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-background",
  "[&::-webkit-slider-thumb]:bg-signal [&::-webkit-slider-thumb]:shadow-[0_0_0_1px_var(--signal)]",
  "[&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:duration-200 active:[&::-webkit-slider-thumb]:scale-125",
  "[&::-moz-range-track]:h-0.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-[var(--track)]",
  "[&::-moz-range-progress]:h-0.5 [&::-moz-range-progress]:rounded-full [&::-moz-range-progress]:bg-signal",
  "[&::-moz-range-thumb]:size-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2",
  "[&::-moz-range-thumb]:border-background [&::-moz-range-thumb]:bg-signal",
);

export function RangeControl({
  id,
  label,
  value,
  min,
  max,
  step,
  onChange,
  display,
  valueText,
  ticks,
  className,
}: {
  id: string;
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  /** Visible read-out next to the label. */
  display: string;
  /** Spoken value (aria-valuetext); defaults to `display`. */
  valueText?: string;
  /** Annotated positions along the track, in slider units. */
  ticks?: { at: number; label: string }[];
  className?: string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className={cn("min-w-0", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="label-mono text-[0.66rem] text-ink-soft">
          {label}
        </label>
        <output htmlFor={id} className="font-mono text-xs tabular-nums text-foreground">
          {display}
        </output>
      </div>
      <div className="relative">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={valueText ?? display}
          onChange={(e) => onChange(Number(e.currentTarget.value))}
          className={RANGE}
          style={{ "--fill": `${pct}%` } as CSSProperties}
        />
        {ticks?.length ? (
          <div aria-hidden className="pointer-events-none absolute inset-x-2 bottom-0.5 h-3">
            {ticks.map((t) => (
              <span
                key={t.label}
                className="absolute top-0 flex -translate-x-1/2 flex-col items-center font-mono text-[0.55rem] uppercase leading-none tracking-[0.12em] text-muted-foreground"
                style={{ left: `${((t.at - min) / (max - min)) * 100}%` }}
              >
                <span className="mb-0.5 h-1 w-px bg-muted-foreground/60" />
                <span className="whitespace-nowrap">{t.label}</span>
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Buttons                                                                     */
/* -------------------------------------------------------------------------- */

const BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 font-mono text-[0.68rem] uppercase tracking-[0.14em] transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-40";

export function ActionButton({
  children,
  onClick,
  disabled,
  className,
  title,
  "aria-label": ariaLabel,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  title?: string;
  "aria-label"?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      className={cn(
        BUTTON,
        "border-hairline text-foreground hover:border-foreground/30 hover:bg-foreground/[0.04] [&_svg]:size-3.5 [&_svg]:shrink-0",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** On/off switch with a visible state word. */
export function SwitchControl({
  checked,
  onChange,
  label,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        BUTTON,
        "gap-3 pl-3",
        checked ? "border-signal/50 text-foreground" : "border-hairline text-ink-soft hover:border-foreground/30",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "relative h-4 w-7 rounded-full border transition-colors duration-300",
          checked ? "border-signal bg-signal/20" : "border-foreground/25",
        )}
      >
        <span
          className={cn(
            "absolute left-0.5 top-1/2 size-2.5 -translate-y-1/2 rounded-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
            checked ? "translate-x-3 bg-signal" : "bg-foreground/50",
          )}
        />
      </span>
      {label}
      <span aria-hidden className={cn("tabular-nums", checked ? "text-signal" : "text-muted-foreground")}>
        {checked ? "On" : "Off"}
      </span>
    </button>
  );
}

/** A small group of mutually exclusive options rendered as pressed/unpressed buttons. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("inline-flex rounded-full border border-hairline p-0.5", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "min-h-10 rounded-full px-3.5 font-mono text-[0.68rem] uppercase tracking-[0.14em] transition-colors duration-300",
              active ? "bg-foreground text-background" : "text-ink-soft hover:text-foreground",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Read-outs                                                                   */
/* -------------------------------------------------------------------------- */

export interface Readout {
  label: string;
  value: ReactNode;
  /** Secondary mono line under the value. */
  note?: ReactNode;
  tone?: "signal" | "muted" | "warning";
}

/** Instrument read-out strip: hairline-divided cells with mono labels. */
export function Readouts({ items, className }: { items: Readout[]; className?: string }) {
  return (
    <dl
      className={cn(
        "grid grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] border-t border-l border-hairline",
        className,
      )}
    >
      {items.map((it) => (
        <div key={it.label} className="min-w-0 border-r border-b border-hairline px-3.5 py-3">
          <dt className="label-mono text-[0.6rem]">{it.label}</dt>
          <dd
            className={cn(
              "mt-1.5 font-mono text-sm tabular-nums",
              it.tone === "signal" ? "text-signal" : it.tone === "warning" ? "text-warning" : "text-foreground",
            )}
          >
            {it.value}
          </dd>
          {it.note ? <dd className="mt-0.5 font-mono text-[0.66rem] text-muted-foreground">{it.note}</dd> : null}
        </div>
      ))}
    </dl>
  );
}

/** Small legend row; purely visual (the figure's aria-label already explains the encoding). */
export function Legend({ items, className }: { items: { swatch: ReactNode; label: string }[]; className?: string }) {
  return (
    <ul aria-hidden className={cn("flex flex-wrap gap-x-5 gap-y-2 font-mono text-[0.66rem] text-muted-foreground", className)}>
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-2">
          {it.swatch}
          {it.label}
        </li>
      ))}
    </ul>
  );
}

/** "Live" / "Still" indicator for a bench header. */
export function RunState({ live, reduce }: { live: boolean; reduce: boolean }) {
  return (
    <span className="label-mono flex items-center gap-2 text-[0.6rem]">
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full",
          live ? "bg-signal shadow-[0_0_0_3px_color-mix(in_oklab,var(--signal)_20%,transparent)]" : "bg-muted-foreground/50",
        )}
      />
      {reduce ? "Static · reduced motion" : live ? "Running" : "Paused"}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Hooks                                                                       */
/* -------------------------------------------------------------------------- */

/** `value`, but only after it has stopped changing for `delay` ms (for polite live regions). */
export function useSettled<T>(value: T, delay = 500): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return settled;
}
