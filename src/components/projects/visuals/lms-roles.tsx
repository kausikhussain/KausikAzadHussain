"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Lock } from "lucide-react";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { C, FONT, Label, NS, Place, VisualFrame, mix, useStage, type VisualProps } from "./shared";
import { useSequence, useVisualRuntime } from "./use-visual";

/*
 * Pravaah LMS (Next.js rewrite): one sign-in, a bcrypt check, a 1-day JWT
 * carrying {id, role}, and a client-side role guard that routes to the
 * student, faculty or admin dashboard (mock data). The course advisor is
 * keyword matching into fixed buckets: simulated, not AI.
 */

type Role = "student" | "faculty" | "admin";
const ROLES: readonly { id: Role; name: string; path: string }[] = [
  { id: "student", name: "Student", path: "/student" },
  { id: "faculty", name: "Faculty", path: "/faculty" },
  { id: "admin", name: "Admin", path: "/admin" },
];

const CARD = { x: 6, y: 18, w: 38, h: 56 };
const GUARD = { x: 62, y: 46 };
const PANEL = { x: 78, y: 30, w: 60, h: 37, dx: 6, dy: -7.5 };
const BUCKETS = ["Tech", "Business", "Design", "General"] as const;

const DURATIONS = [1300, 1100, 1500, 2100];
const STATIC_STEP = 3;

const LABEL =
  "Illustrative flow of the Pravaah learning platform, not a capture of the app: one sign-in checks the password with bcrypt and issues a JWT carrying the user's role; a client-side role guard routes it to the student, faculty or admin dashboard, which show mock data. A course advisor sorts a typed subject into fixed keyword buckets; it is keyword matching, not AI.";

export function LmsRoles({ accent, className, interactive = true, tag }: VisualProps) {
  const rt = useVisualRuntime(interactive);
  const [picked, setPicked] = useState<Role | null>(null);
  const seq = useSequence(DURATIONS, rt.playing);
  const step = rt.reduce ? STATIC_STEP : seq.step;
  const anim = !rt.reduce;
  const role: Role = picked ?? (rt.reduce ? "student" : ROLES[seq.loop % ROLES.length].id);
  const roleIdx = ROLES.findIndex((r) => r.id === role);
  const routed = step >= 2;
  const advisorOn = role === "student" && routed;
  // Stacking order of the three dashboards: the routed one moves to the front.
  const order = routed ? [roleIdx, ...[0, 1, 2].filter((i) => i !== roleIdx)] : [0, 1, 2];

  const pick = (r: Role) => {
    setPicked(r);
    seq.restart();
  };

  const svg = (
    <>
      {/* Sign-in card */}
      <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} rx={2.4} strokeWidth={1} style={{ fill: mix(C.surface2, 90), stroke: mix(C.fg, 22) }} {...NS} />
      {/* Token lane */}
      <line x1={CARD.x + CARD.w} x2={GUARD.x - 3.4} y1={GUARD.y} y2={GUARD.y} strokeWidth={1} strokeDasharray="2 3" style={{ stroke: mix(C.fg, 28) }} {...NS} />
      <line x1={GUARD.x + 3.4} x2={PANEL.x} y1={GUARD.y} y2={GUARD.y} strokeWidth={1} strokeDasharray="2 3" style={{ stroke: routed ? C.accent : mix(C.fg, 28), transition: "stroke 500ms ease" }} {...NS} />
      {/* Guard */}
      <path
        d={`M${GUARD.x} ${GUARD.y - 3.6} L${GUARD.x + 3.6} ${GUARD.y} L${GUARD.x} ${GUARD.y + 3.6} L${GUARD.x - 3.6} ${GUARD.y} Z`}
        strokeWidth={1.25}
        style={{ fill: mix(C.accent, step >= 1 ? 22 : 8), stroke: C.accent, transition: "fill 400ms ease" }}
        {...NS}
      />
    </>
  );

  const overlay = (
    <>
      {/* Sign-in card content */}
      <Place x={CARD.x + 2.6} y={CARD.y + 2.6} w={CARD.w - 5.2} h={CARD.h - 5.2} decorative={!rt.interactive} className="flex flex-col font-sans">
        <p aria-hidden className="font-mono uppercase tracking-[0.14em]" style={{ fontSize: FONT.xs, color: C.fg }}>
          Sign in
        </p>
        <div aria-hidden className="mt-[0.7em] space-y-[0.5em]" style={{ fontSize: FONT.sm }}>
          <Field label="Email" value="name@college.edu" anim={anim} k={`e-${seq.loop}`} />
          <Field label="Password" value="••••••••" anim={anim} k={`p-${seq.loop}`} delay={0.35} />
        </div>
        <p aria-hidden className="mt-[0.8em] font-mono uppercase tracking-[0.14em]" style={{ fontSize: FONT.xs, color: C.muted }}>
          Role
        </p>
        <div className="mt-[0.35em] flex gap-[0.25em]" role={rt.interactive ? "group" : undefined} aria-label={rt.interactive ? "Sign in as" : undefined}>
          {ROLES.map((r) => {
            const on = r.id === role;
            const cls = "flex-1 rounded-[0.35em] px-[0.2em] py-[0.4em] text-center leading-none transition-colors duration-300";
            const st = { fontSize: FONT.xs, background: on ? C.accent : mix(C.fg, 7), color: on ? C.bg : C.soft };
            return rt.interactive ? (
              <button
                key={r.id}
                type="button"
                aria-pressed={on}
                aria-label={`Sign in as ${r.name}`}
                onClick={() => pick(r.id)}
                className={`${cls} cursor-pointer hover:opacity-85`}
                style={st}
              >
                {r.name}
              </button>
            ) : (
              <span key={r.id} aria-hidden className={cls} style={st}>
                {r.name}
              </span>
            );
          })}
        </div>
        <div
          aria-hidden
          className="mt-auto rounded-[0.4em] py-[0.5em] text-center transition-colors duration-300"
          style={{ fontSize: FONT.sm, background: step === 0 && anim ? C.fg : mix(C.fg, 85), color: C.bg }}
        >
          Log in
        </div>
        <p aria-hidden className="mt-[0.5em] text-center font-mono uppercase tracking-[0.12em] @max-[26rem]:hidden" style={{ fontSize: FONT.xs, color: C.muted }}>
          bcrypt · /api/auth/login
        </p>
      </Place>

      {/* Guard */}
      <Label x={GUARD.x} y={GUARD.y + 6} anchor="middle" size="xs" color={C.fg}>
        Role guard
      </Label>
      <Label x={GUARD.x} y={GUARD.y + 9.4} anchor="middle" size="xs" minor>
        client-side
      </Label>

      {/* Dashboards, layered; the routed role comes to the front. */}
      {ROLES.map((r, i) => (
        <RolePanel key={r.id} role={r} rank={order.indexOf(i)} active={routed && i === roleIdx} anim={anim} />
      ))}

      {/* JWT chip travelling card → guard → dashboard */}
      <Token step={step} role={ROLES[roleIdx].name} anim={anim} loop={seq.loop} />

      {/* Advisor */}
      <Label x={48} y={75.5} size="xs" color={C.fg} minor>
        Course advisor · keyword matching (not AI)
      </Label>
      <Advisor on={advisorOn || rt.reduce} anim={anim} />
    </>
  );

  return (
    <VisualFrame
      rootRef={rt.rootRef}
      svgRef={rt.svgRef}
      interactive={rt.interactive}
      label={rt.interactive ? `${LABEL} Use the role buttons to sign in as a different role.` : LABEL}
      accent={accent}
      className={className}
      tag={tag}
      chips={["Mock dashboards"]}
      svg={svg}
      overlay={overlay}
      live={picked ? `Signed in as ${ROLES[roleIdx].name}; routed to ${ROLES[roleIdx].path}.` : undefined}
    />
  );
}

/** A form field whose value "types in" at the start of each loop. */
function Field({ label, value, anim, k, delay = 0 }: { label: string; value: string; anim: boolean; k: string; delay?: number }) {
  return (
    <div>
      <p className="font-mono uppercase tracking-[0.12em]" style={{ fontSize: FONT.xs, color: C.muted }}>
        {label}
      </p>
      <div className="mt-[0.2em] overflow-hidden whitespace-nowrap border-b pb-[0.25em]" style={{ borderColor: mix(C.fg, 25), color: C.fg }}>
        <motion.span
          key={k}
          className="inline-block"
          initial={anim ? { clipPath: "inset(0 100% 0 0)" } : false}
          animate={{ clipPath: "inset(0 0% 0 0)" }}
          transition={{ duration: 0.6, delay, ease: "linear" }}
        >
          {value}
        </motion.span>
      </div>
    </div>
  );
}

function RolePanel({ role, rank, active, anim }: { role: (typeof ROLES)[number]; rank: number; active: boolean; anim: boolean }) {
  const s = useStage();
  const x = PANEL.x + rank * PANEL.dx;
  const y = PANEL.y + rank * PANEL.dy;
  return (
    <motion.div
      aria-hidden
      className="absolute flex flex-col overflow-hidden rounded-[0.6em] border font-sans"
      initial={false}
      animate={{ left: s.left(x), top: s.top(y), opacity: rank === 0 ? 1 : rank === 1 ? 0.75 : 0.5 }}
      transition={{ duration: anim ? 0.8 : 0, ease: EASE_OUT_EXPO }}
      style={{
        width: s.width(PANEL.w),
        height: s.height(PANEL.h),
        zIndex: 3 - rank,
        background: mix(C.surface2, 96),
        borderColor: active ? mix(C.accent, 70) : mix(C.fg, 20),
        padding: "0.55em 0.7em",
        fontSize: FONT.xs,
      }}
    >
      <div className="flex items-center justify-between font-mono uppercase tracking-[0.14em]">
        <span style={{ color: active ? C.accent : C.muted }}>{role.name} portal</span>
        <span className="flex items-center gap-[0.35em]" style={{ color: C.muted }}>
          {active ? null : <Lock aria-hidden className="size-[1em]" />}
          {active ? role.path : "redirect"}
        </span>
      </div>
      <div className="mt-[0.7em] grid flex-1 grid-cols-3 gap-[0.45em]">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-[0.35em] p-[0.45em]" style={{ background: mix(C.fg, 6) }}>
            <div className="h-[0.4em] w-3/4 rounded-full" style={{ background: mix(i === 0 && active ? C.accent : C.fg, 30) }} />
            <div className="mt-[0.4em] h-[0.3em] w-1/2 rounded-full" style={{ background: mix(C.fg, 14) }} />
            <div className="mt-[0.9em] h-[0.3em] w-full rounded-full" style={{ background: mix(C.fg, 10) }}>
              <div className="h-full rounded-full" style={{ width: `${40 + i * 20}%`, background: mix(C.fg, 30) }} />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-[0.5em] font-mono uppercase tracking-[0.14em]" style={{ color: C.muted }}>
        Mock data
      </p>
    </motion.div>
  );
}

function Token({ step, role, anim, loop }: { step: number; role: string; anim: boolean; loop: number }) {
  const s = useStage();
  // card edge → guard → dashboard edge
  const stops = [
    { x: CARD.x + CARD.w - 2, o: 0 },
    { x: GUARD.x - 10, o: 1 },
    { x: PANEL.x - 2, o: 1 },
    { x: PANEL.x - 2, o: 0.0 },
  ];
  const at = stops[Math.min(step, 3)];
  return (
    <motion.span
      key={`tok-${loop}`}
      aria-hidden
      className="absolute z-10 whitespace-nowrap rounded-full border px-[0.6em] py-[0.35em] font-mono uppercase leading-none tracking-[0.1em]"
      initial={anim ? { left: s.left(stops[0].x), opacity: 0 } : false}
      animate={{ left: s.left(at.x), opacity: anim ? at.o : 1 }}
      transition={{ duration: anim ? 0.9 : 0, ease: EASE_OUT_EXPO }}
      style={{
        top: s.top(GUARD.y - 6.2),
        translate: "-50% -50%",
        fontSize: FONT.xs,
        background: mix(C.bg, 85),
        borderColor: mix(C.accent, 60),
        color: C.accent,
      }}
    >
      JWT · role: {role.toLowerCase()}
    </motion.span>
  );
}

function Advisor({ on, anim }: { on: boolean; anim: boolean }) {
  const s = useStage();
  return (
    <div
      aria-hidden
      className="absolute flex items-center gap-[0.5em] font-mono uppercase tracking-[0.1em] transition-opacity duration-500"
      style={{ left: s.left(48), top: s.top(81), translate: "0 -50%", fontSize: FONT.xs, opacity: on ? 1 : 0.45, color: C.muted }}
    >
      <span className="rounded-full border px-[0.6em] py-[0.3em] normal-case tracking-normal" style={{ borderColor: mix(C.fg, 25), color: C.fg }}>
        “web design”
      </span>
      <span>→</span>
      {BUCKETS.map((b) => {
        const hit = on && b === "Design";
        return (
          <span
            key={b}
            className={anim ? "rounded-[0.3em] px-[0.45em] py-[0.3em] transition-colors duration-500" : "rounded-[0.3em] px-[0.45em] py-[0.3em]"}
            style={{
              background: hit ? C.accent : "transparent",
              color: hit ? C.bg : C.muted,
              border: `1px solid ${hit ? "transparent" : C.line}`,
            }}
          >
            {b}
          </span>
        );
      })}
      <span className="@max-[30rem]:hidden">→ 3 fixed picks</span>
    </div>
  );
}
