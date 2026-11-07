"use client";

import { useEffect, useReducer } from "react";
import { motion } from "motion/react";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { C, FONT, Label, NS, Place, VisualFrame, mix, type VisualProps } from "./shared";
import { useVisualRuntime } from "./use-visual";

/*
 * TripSync: three clients on one shared packing checklist.
 * Server-authoritative, as in the real app: a client emits a change, the
 * Express + Socket.IO server writes it to the trip document, logs an activity
 * entry and broadcasts to every client in the trip room, including the sender.
 * Demo data only (names, items, trip code).
 */

const MEMBERS = ["Anu", "Ravi", "Meera"] as const;
const ITEMS = [
  { name: "Passport", cat: "Documents", by: "A" },
  { name: "Phone charger", cat: "Electronics", by: "R" },
  { name: "Sunscreen", cat: "Essentials", by: "M" },
  { name: "Rain jacket", cat: "Clothes", by: "—" },
] as const;
const TRIP_CODE = "7F3A1C";

const DEVICE = { y: 13, w: 44, h: 47 };
const DEVICE_X = [6, 58, 110] as const;
const HUB = { x: 80, y: 76 };
const PORT_Y = DEVICE.y + DEVICE.h;
const portX = (d: number) => DEVICE_X[d] + DEVICE.w / 2;

/** Autoplay script: who changes which item next. */
const SCRIPT = [
  { origin: 1, item: 1 },
  { origin: 2, item: 2 },
  { origin: 0, item: 3 },
  { origin: 1, item: 2 },
  { origin: 2, item: 0 },
  { origin: 0, item: 1 },
] as const;

/** emit → server write/log → broadcast → settled */
const PHASE_MS = [650, 520, 760, 1500] as const;

interface Ev {
  origin: number;
  item: number;
  value: boolean;
  user: boolean;
}
interface State {
  items: boolean[];
  ev: Ev;
  phase: 0 | 1 | 2 | 3;
  queue: number[];
  script: number;
  feed: { id: number; text: string }[];
  n: number;
  live: string;
}

type Action = { type: "tick" } | { type: "user"; item: number } | { type: "applyNow"; item: number };

const feedText = (ev: Ev) => `${ev.origin === 0 ? "You" : MEMBERS[ev.origin]} ${ev.value ? "packed" : "unpacked"} ${ITEMS[ev.item].name}`;

function nextEvent(s: State): Pick<State, "ev" | "queue" | "script"> {
  if (s.queue.length > 0) {
    const [item, ...rest] = s.queue;
    return { ev: { origin: 0, item, value: !s.items[item], user: true }, queue: rest, script: s.script };
  }
  const step = SCRIPT[s.script % SCRIPT.length];
  return { ev: { ...step, value: !s.items[step.item], user: false }, queue: s.queue, script: s.script + 1 };
}

function apply(s: State, ev: Ev): State {
  const items = s.items.map((v, i) => (i === ev.item ? ev.value : v));
  const n = s.n + 1;
  return {
    ...s,
    items,
    n,
    feed: [{ id: n, text: feedText(ev) }, ...s.feed].slice(0, 2),
    live: ev.user ? `${ITEMS[ev.item].name} marked ${ev.value ? "packed" : "not packed"} and synced to every traveller.` : s.live,
  };
}

function reducer(s: State, a: Action): State {
  if (a.type === "applyNow") {
    return apply(s, { origin: 0, item: a.item, value: !s.items[a.item], user: true });
  }
  if (a.type === "user") {
    if (s.queue.includes(a.item) || (s.ev.user && s.ev.item === a.item && s.phase < 3)) return s;
    // If the room is idle, start right away; otherwise queue behind the in-flight change.
    if (s.phase === 3) {
      const ev: Ev = { origin: 0, item: a.item, value: !s.items[a.item], user: true };
      return { ...s, ev, phase: 0 };
    }
    return { ...s, queue: [...s.queue, a.item] };
  }
  if (s.phase < 2) return { ...s, phase: (s.phase + 1) as State["phase"] };
  if (s.phase === 2) return { ...apply(s, s.ev), phase: 3 };
  return { ...s, ...nextEvent(s), phase: 0 };
}

const INITIAL: State = {
  items: [true, false, false, true],
  ev: { origin: 1, item: 1, value: true, user: false },
  phase: 3,
  queue: [],
  script: 0,
  feed: [
    { id: -1, text: "Meera joined with the trip code" },
    { id: -2, text: "Anu packed Passport" },
  ],
  n: 0,
  live: "",
};

const LABEL =
  "Illustrative demo of TripSync with made-up data: three travellers' screens show one shared packing checklist. When one person checks an item, the change goes to the Socket.IO trip room on the server, which saves it, logs it in the activity feed and broadcasts it to every screen, so all three update together.";

export function RealtimeSync({ accent, className, interactive = true, tag }: VisualProps) {
  const rt = useVisualRuntime(interactive);
  const [s, dispatch] = useReducer(reducer, INITIAL);
  const anim = !rt.reduce;

  useEffect(() => {
    if (!rt.playing) return;
    const id = window.setTimeout(() => dispatch({ type: "tick" }), PHASE_MS[s.phase]);
    return () => window.clearTimeout(id);
  }, [rt.playing, s.phase, s.n, s.ev]);

  const inFlight = anim && s.phase < 3;
  const packed = s.items.filter(Boolean).length;
  // Static (reduced-motion) frame shows the broadcast leg drawn.
  const showBroadcast = rt.reduce || s.phase === 2;
  const showEmit = rt.reduce || s.phase === 0;

  const svg = (
    <>
      {/* Socket links */}
      {DEVICE_X.map((_, d) => (
        <path
          key={d}
          d={`M${portX(d)} ${PORT_Y} C ${portX(d)} ${PORT_Y + 9}, ${HUB.x} ${HUB.y - 9}, ${HUB.x} ${HUB.y}`}
          strokeWidth={1}
          strokeDasharray="2 3"
          style={{ stroke: mix(C.fg, 22) }}
          {...NS}
        />
      ))}

      {/* Devices */}
      {DEVICE_X.map((x, d) => (
        <rect
          key={x}
          x={x}
          y={DEVICE.y}
          width={DEVICE.w}
          height={DEVICE.h}
          rx={3}
          strokeWidth={d === 0 ? 1.5 : 1}
          style={{ fill: mix(C.surface2, 90), stroke: d === 0 ? mix(C.accent, 70) : mix(C.fg, 22) }}
          {...NS}
        />
      ))}

      {/* Hub */}
      <circle cx={HUB.x} cy={HUB.y} r={7.5} strokeWidth={1} style={{ stroke: C.line }} {...NS} />
      <motion.circle
        cx={HUB.x}
        cy={HUB.y}
        r={4.5}
        strokeWidth={1.5}
        style={{ fill: mix(C.surface2, 95), stroke: C.accent }}
        animate={anim && s.phase === 1 ? { scale: [1, 1.18, 1] } : { scale: 1 }}
        transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
        {...NS}
      />

      {/* Emit: origin → hub */}
      {showEmit ? (
        anim ? (
          <motion.circle
            key={`e-${s.n}-${s.ev.origin}-${s.ev.item}`}
            r={1.2}
            style={{ fill: C.accent }}
            initial={{ cx: portX(s.ev.origin), cy: PORT_Y, opacity: 0 }}
            animate={{ cx: [portX(s.ev.origin), portX(s.ev.origin), HUB.x], cy: [PORT_Y, PORT_Y + 8, HUB.y], opacity: 1 }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
          />
        ) : null
      ) : null}

      {/* Broadcast: hub → every client (including the sender). */}
      {showBroadcast
        ? DEVICE_X.map((_, d) =>
            anim ? (
              <motion.circle
                key={`b-${s.n}-${d}`}
                r={1}
                style={{ fill: C.fg }}
                initial={{ cx: HUB.x, cy: HUB.y, opacity: 0 }}
                animate={{ cx: [HUB.x, HUB.x, portX(d)], cy: [HUB.y, HUB.y - 8, PORT_Y], opacity: 1 }}
                transition={{ duration: 0.7, ease: "easeInOut" }}
              />
            ) : (
              <circle key={d} cx={(HUB.x + portX(d)) / 2} cy={(HUB.y + PORT_Y) / 2 + 1} r={1} style={{ fill: C.fg }} />
            ),
          )
        : null}
    </>
  );

  const overlay = (
    <>
      {DEVICE_X.map((x, d) => (
        <Place
          key={x}
          x={x + 2.4}
          y={DEVICE.y + 2.2}
          w={DEVICE.w - 4.8}
          h={DEVICE.h - 4.4}
          decorative={!(rt.interactive && d === 0)}
          className="flex flex-col font-sans"
        >
          <div aria-hidden className="flex items-center justify-between" style={{ fontSize: FONT.xs }}>
            <span className="font-mono uppercase tracking-[0.12em]" style={{ color: d === 0 ? C.accent : C.muted }}>
              {d === 0 ? "You · Anu" : MEMBERS[d]}
            </span>
            <span className="flex items-center gap-[0.35em] font-mono uppercase tracking-[0.12em]" style={{ color: C.success }}>
              <span className="inline-block size-[0.5em] rounded-full" style={{ background: C.success }} />
              Live
            </span>
          </div>
          <div aria-hidden className="mt-[0.5em] h-[0.3em] w-full overflow-hidden rounded-full" style={{ background: mix(C.fg, 10) }}>
            <div
              className="h-full rounded-full transition-[width] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ width: `${(packed / ITEMS.length) * 100}%`, background: C.accent }}
            />
          </div>
          <ul className="mt-[0.45em] flex flex-1 flex-col justify-between">
            {ITEMS.map((it, i) => {
              const checked = s.items[i];
              const pending = inFlight && d === s.ev.origin && s.ev.item === i;
              const queued = d === 0 && s.queue.includes(i);
              const row = (
                <>
                  <Check checked={checked} pending={pending || queued} rippleKey={s.ev.item === i && s.phase === 3 && anim ? s.n : null} />
                  <span className="min-w-0 flex-1 truncate text-left" style={{ color: checked ? C.muted : C.fg, textDecoration: checked ? "line-through" : undefined }}>
                    {it.name}
                  </span>
                  <span
                    className="grid size-[1.35em] shrink-0 place-items-center rounded-full font-mono"
                    style={{ fontSize: "0.8em", background: mix(C.fg, 8), color: C.muted }}
                  >
                    {it.by}
                  </span>
                </>
              );
              const rowCls = "flex w-full items-center gap-[0.45em] rounded-[0.35em] px-[0.2em] py-[0.15em]";
              const rowStyle = { fontSize: FONT.sm, lineHeight: 1.2 };
              return (
                <li key={it.name}>
                  {rt.interactive && d === 0 ? (
                    <button
                      type="button"
                      aria-pressed={checked}
                      aria-label={`${it.name} packed`}
                      onClick={() => dispatch(rt.reduce ? { type: "applyNow", item: i } : { type: "user", item: i })}
                      className={`${rowCls} cursor-pointer transition-colors hover:bg-foreground/[0.06]`}
                      style={rowStyle}
                    >
                      {row}
                    </button>
                  ) : (
                    <div aria-hidden className={rowCls} style={rowStyle}>
                      {row}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Place>
      ))}

      <Label x={HUB.x + 9.5} y={HUB.y - 1.8} size="xs" color={C.fg}>
        Socket.IO trip room
      </Label>
      <Label x={HUB.x + 9.5} y={HUB.y + 1.8} size="xs" minor>
        {s.phase === 1 && anim ? "Write · log · broadcast" : `Trip ${TRIP_CODE}`}
      </Label>

      {/* Activity feed */}
      <Label x={6} y={71} size="xs" color={C.fg}>
        Activity
      </Label>
      <Place x={6} y={73.5} w={50} h={12} className="overflow-hidden">
        <ul className="space-y-[0.3em] font-sans" style={{ fontSize: FONT.xs, color: C.soft }}>
          {s.feed.map((f, i) => (
            <motion.li
              key={f.id}
              className="flex items-center gap-[0.5em] truncate"
              initial={anim && i === 0 ? { opacity: 0, x: -6 } : false}
              animate={{ opacity: i === 0 ? 1 : 0.55, x: 0 }}
              transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
            >
              <span className="inline-block size-[0.45em] shrink-0 rounded-full" style={{ background: i === 0 ? C.accent : mix(C.fg, 30) }} />
              {f.text}
            </motion.li>
          ))}
        </ul>
      </Place>
    </>
  );

  return (
    <VisualFrame
      rootRef={rt.rootRef}
      svgRef={rt.svgRef}
      interactive={rt.interactive}
      label={rt.interactive ? `${LABEL} Use the checklist buttons on your screen to toggle an item and watch it sync.` : LABEL}
      accent={accent}
      className={className}
      tag={tag}
      chips={["Demo data"]}
      svg={svg}
      overlay={overlay}
      live={s.live}
    />
  );
}

function Check({ checked, pending, rippleKey }: { checked: boolean; pending: boolean; rippleKey: number | null }) {
  return (
    <span
      aria-hidden
      className="relative grid size-[1.1em] shrink-0 place-items-center rounded-[0.25em] border transition-colors duration-500"
      style={{
        borderColor: checked ? C.accent : mix(C.fg, 35),
        background: checked ? C.accent : "transparent",
        boxShadow: pending ? `0 0 0 0.2em ${mix(C.accent, 35)}` : undefined,
      }}
    >
      {checked ? (
        <svg viewBox="0 0 10 10" className="size-[0.75em]" fill="none">
          <path d="M2 5.2 4.2 7.3 8 2.8" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: C.bg }} />
        </svg>
      ) : null}
      {rippleKey !== null ? (
        <motion.span
          key={rippleKey}
          className="absolute inset-0 rounded-[0.25em]"
          style={{ border: `1px solid ${C.accent}` }}
          initial={{ scale: 1, opacity: 0.9 }}
          animate={{ scale: 2.4, opacity: 0 }}
          transition={{ duration: 0.8, ease: EASE_OUT_EXPO }}
        />
      ) : null}
    </span>
  );
}
