"use client";

import { useEffect, useReducer } from "react";
import { motion } from "motion/react";
import { Check, X } from "lucide-react";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { C, FONT, Label, NS, Place, VisualFrame, mix, type VisualProps } from "./shared";
import { useVisualRuntime } from "./use-visual";

/*
 * VariomeX: the consent loop that exists today, in Next.js route handlers over
 * a JSON file: owner uploads a VCF → researcher requests access → owner
 * approves or rejects → every step appends an audit entry (newest first).
 * Sign-in is mocked and the routes do not check the caller.
 * A separate dashed lane shows the concept's IPFS, smart-contract consent and
 * ZK proof layers, which are NOT built. Dataset names are made up.
 */

type Phase = 0 | 1 | 2 | 3 | 4; // upload · request · awaiting decision · result · settle
type Decision = "approve" | "reject";

interface Entry {
  id: number;
  action: string;
  actor: string;
  target: string;
}

interface State {
  phase: Phase;
  n: number;
  decision: Decision | null;
  log: Entry[];
  seq: number;
  live: string;
}

type Action = { type: "tick" } | { type: "decide"; choice: Decision; user: boolean };

const dataset = (n: number) => `sample-${String(n).padStart(2, "0")}.vcf`;

function push(s: State, action: string, actor: string): Pick<State, "log" | "seq"> {
  const seq = s.seq + 1;
  return { seq, log: [{ id: seq, action, actor, target: dataset(s.n) }, ...s.log].slice(0, 3) };
}

function decide(s: State, choice: Decision, user: boolean): State {
  const action = choice === "approve" ? "Access approved" : "Access rejected";
  return {
    ...s,
    ...push(s, action, "Owner"),
    phase: 3,
    decision: choice,
    live: user
      ? `${action}. The researcher now sees ${choice === "approve" ? "Granted" : "Rejected"}, and an audit entry was added.`
      : s.live,
  };
}

function reducer(s: State, a: Action): State {
  if (a.type === "decide") return s.phase === 2 ? decide(s, a.choice, a.user) : s;
  switch (s.phase) {
    case 0:
      return { ...s, ...push(s, "Access requested", "Researcher"), phase: 1 };
    case 1:
      return { ...s, phase: 2 };
    case 2:
      // Nobody decided: the demo owner alternates approve / reject.
      return decide(s, s.n % 2 === 1 ? "approve" : "reject", false);
    case 3:
      return { ...s, phase: 4 };
    case 4: {
      const next = { ...s, n: s.n + 1, decision: null };
      return { ...next, ...push(next, "Dataset uploaded", "Owner"), phase: 0 };
    }
  }
}

const INITIAL: State = {
  phase: 2,
  n: 1,
  decision: null,
  log: [
    { id: 2, action: "Access requested", actor: "Researcher", target: dataset(1) },
    { id: 1, action: "Dataset uploaded", actor: "Owner", target: dataset(1) },
  ],
  seq: 2,
  live: "",
};

/* Geometry (stage units) */
const OWNER = { x: 6, y: 14, w: 34, h: 44 };
const SERVER = { x: 52, y: 24, w: 24, h: 20 };
const RESEARCHER = { x: 88, y: 14, w: 32, h: 44 };
const AUDIT = { x: 6, y: 63, w: 114, h: 20 };
const LANE = { x: 125, y: 14, w: 31, h: 68 };
const MID = SERVER.y + SERVER.h / 2;
const PLANNED = ["Encrypted IPFS storage", "Smart-contract consent", "ZK variant proof"] as const;

const LEG = {
  ownerToServer: [OWNER.x + OWNER.w, SERVER.x] as const,
  serverToResearcher: [SERVER.x + SERVER.w, RESEARCHER.x] as const,
};

const LABEL =
  "Illustrative prototype flow of VariomeX with made-up data: a data owner uploads a VCF file, a researcher requests access, the owner approves or rejects, and each step appends an entry to an audit log stored in a JSON file. Sign-in is mocked. A separate lane shows encrypted IPFS storage, smart-contract consent and zero-knowledge variant proofs as planned and not built.";

export function ConsentLedger({ accent, className, interactive = true, tag }: VisualProps) {
  const rt = useVisualRuntime(interactive);
  const [s, dispatch] = useReducer(reducer, INITIAL);
  const anim = !rt.reduce;
  // With buttons, the flow waits longer for the owner before the demo decides.
  const hold = rt.interactive ? 6500 : 2400;
  const ms = [1300, 1500, hold, 1500, 1900][s.phase];

  useEffect(() => {
    if (!rt.playing) return;
    const id = window.setTimeout(() => dispatch({ type: "tick" }), ms);
    return () => window.clearTimeout(id);
  }, [rt.playing, ms, s.phase, s.seq]);

  const pending = s.phase === 2;
  const status =
    s.phase === 0 ? "Available" : s.phase <= 2 ? "Pending" : s.decision === "approve" ? "Granted" : "Rejected";
  const statusColor = status === "Granted" ? C.success : status === "Rejected" ? C.danger : status === "Pending" ? C.warning : C.muted;

  /** A packet along the middle line, from x0 to x1, re-keyed per phase. */
  const packet = (key: string, x0: number, x1: number, delay = 0) =>
    anim ? (
      <motion.circle
        key={`${key}-${s.seq}`}
        cy={MID}
        r={1.2}
        style={{ fill: C.accent }}
        initial={{ cx: x0, opacity: 0 }}
        animate={{ cx: [x0, x1], opacity: [0, 1, 1, 0] }}
        transition={{ duration: 0.7, delay, ease: "easeInOut" }}
      />
    ) : null;

  const svg = (
    <>
      {/* Links */}
      {[LEG.ownerToServer, LEG.serverToResearcher].map(([a, b]) => (
        <line key={a} x1={a} x2={b} y1={MID} y2={MID} strokeWidth={1} strokeDasharray="2 3" style={{ stroke: mix(C.fg, 28) }} {...NS} />
      ))}
      <line x1={SERVER.x + SERVER.w / 2} x2={SERVER.x + SERVER.w / 2} y1={SERVER.y + SERVER.h} y2={AUDIT.y} strokeWidth={1} strokeDasharray="2 3" style={{ stroke: mix(C.fg, 28) }} {...NS} />
      {/* Not wired to the planned layer */}
      <line x1={RESEARCHER.x + RESEARCHER.w} x2={LANE.x} y1={MID} y2={MID} strokeWidth={1} strokeDasharray="1 4" style={{ stroke: mix(C.planned, 45) }} {...NS} />

      {/* Cards */}
      {[OWNER, RESEARCHER].map((b, i) => (
        <rect
          key={i}
          x={b.x}
          y={b.y}
          width={b.w}
          height={b.h}
          rx={2.4}
          strokeWidth={i === 0 && pending ? 1.5 : 1}
          style={{
            fill: mix(C.surface2, 90),
            stroke: i === 0 && pending ? mix(C.accent, 70) : mix(C.fg, 22),
            transition: "stroke 400ms ease",
          }}
          {...NS}
        />
      ))}
      <rect x={SERVER.x} y={SERVER.y} width={SERVER.w} height={SERVER.h} rx={2} strokeWidth={1.25} style={{ fill: mix(C.accent, 9), stroke: mix(C.accent, 55) }} {...NS} />
      <rect x={AUDIT.x} y={AUDIT.y} width={AUDIT.w} height={AUDIT.h} rx={2} strokeWidth={1} style={{ fill: mix(C.bg, 55), stroke: C.line }} {...NS} />

      {/* Planned lane: dashed, never active */}
      <rect x={LANE.x} y={LANE.y} width={LANE.w} height={LANE.h} rx={2} strokeWidth={1} strokeDasharray="4 4" style={{ fill: mix(C.planned, 5), stroke: mix(C.planned, 55) }} {...NS} />
      {PLANNED.map((p, i) => (
        <rect
          key={p}
          x={LANE.x + 2.5}
          y={LANE.y + 9 + i * 19}
          width={LANE.w - 5}
          height={14}
          rx={1.6}
          strokeWidth={1}
          strokeDasharray="3 3"
          style={{ stroke: mix(C.planned, 50) }}
          {...NS}
        />
      ))}

      {/* Packets */}
      {s.phase === 0 ? packet("up", LEG.ownerToServer[0], LEG.ownerToServer[1]) : null}
      {s.phase === 1 ? (
        <>
          {packet("rq", LEG.serverToResearcher[1], LEG.serverToResearcher[0])}
          {packet("rq2", LEG.ownerToServer[1], LEG.ownerToServer[0], 0.6)}
        </>
      ) : null}
      {s.phase === 3 ? (
        <>
          {packet("dc", LEG.ownerToServer[0], LEG.ownerToServer[1])}
          {packet("dc2", LEG.serverToResearcher[0], LEG.serverToResearcher[1], 0.6)}
        </>
      ) : null}
      {anim && pending ? (
        <rect x={OWNER.x} y={OWNER.y} width={OWNER.w} height={OWNER.h} rx={2.4} strokeWidth={1} style={{ stroke: C.accent }} {...NS}>
          <animate attributeName="opacity" values="0;0.8;0" dur="1.8s" repeatCount="indefinite" />
        </rect>
      ) : null}
    </>
  );

  const card = "flex flex-col font-sans";
  const header = "font-mono uppercase tracking-[0.12em]";
  const pill = (text: string, color: string) => (
    <span
      className="inline-flex items-center rounded-full px-[0.55em] py-[0.25em] font-mono uppercase leading-none tracking-[0.1em] transition-colors duration-500"
      style={{ fontSize: FONT.xs, background: mix(color, 16), color }}
    >
      {text}
    </span>
  );

  const decisionButton = (choice: Decision) => {
    const approve = choice === "approve";
    const Icon = approve ? Check : X;
    const cls =
      "flex flex-1 items-center justify-center gap-[0.35em] rounded-[0.4em] border py-[0.45em] leading-none transition-colors duration-300";
    const st = {
      fontSize: FONT.xs,
      borderColor: approve ? mix(C.success, 55) : mix(C.danger, 45),
      color: approve ? C.success : C.danger,
      opacity: pending ? 1 : 0.4,
    };
    const body = (
      <>
        <Icon aria-hidden className="size-[1.1em]" />
        {approve ? "Approve" : "Reject"}
      </>
    );
    return rt.interactive ? (
      <button
        key={choice}
        type="button"
        disabled={!pending}
        aria-label={`${approve ? "Approve" : "Reject"} the researcher's access request`}
        onClick={() => dispatch({ type: "decide", choice, user: true })}
        className={`${cls} cursor-pointer hover:bg-foreground/[0.06] disabled:cursor-default`}
        style={st}
      >
        {body}
      </button>
    ) : (
      <span key={choice} aria-hidden className={cls} style={st}>
        {body}
      </span>
    );
  };

  const overlay = (
    <>
      {/* Data owner */}
      <Place x={OWNER.x + 2.4} y={OWNER.y + 2.4} w={OWNER.w - 4.8} h={OWNER.h - 4.8} decorative={!rt.interactive} className={card}>
        <div aria-hidden className="flex items-baseline justify-between gap-[0.4em]" style={{ fontSize: FONT.xs }}>
          <span className={header} style={{ color: C.fg }}>
            Data owner
          </span>
          <span className="@max-[26rem]:hidden" style={{ color: C.muted }}>
            mock sign-in
          </span>
        </div>
        <div aria-hidden className="mt-[0.6em] flex items-center justify-between gap-[0.4em] rounded-[0.35em] px-[0.45em] py-[0.35em]" style={{ fontSize: FONT.xs, background: mix(C.fg, 6), color: C.soft }}>
          <span className="truncate font-mono">{dataset(s.n)}</span>
          <span style={{ color: C.muted }}>uploaded</span>
        </div>
        <p aria-hidden className={`${header} mt-[0.7em]`} style={{ fontSize: FONT.xs, color: C.muted }}>
          Requests
        </p>
        <div aria-hidden className="mt-[0.3em] flex items-center justify-between gap-[0.4em]" style={{ fontSize: FONT.xs, color: C.soft }}>
          <span className="truncate">{s.phase === 0 ? "None yet" : "Researcher · variant study"}</span>
          {s.phase >= 3 ? pill(s.decision === "approve" ? "Approved" : "Rejected", s.decision === "approve" ? C.success : C.danger) : null}
          {s.phase === 1 || s.phase === 2 ? pill("Pending", C.warning) : null}
        </div>
        <div className="mt-auto flex gap-[0.35em]" role={rt.interactive ? "group" : undefined} aria-label={rt.interactive ? "Owner decision" : undefined}>
          {decisionButton("approve")}
          {decisionButton("reject")}
        </div>
      </Place>

      {/* Server */}
      <Label x={SERVER.x + SERVER.w / 2} y={SERVER.y + 5} anchor="middle" size="xs" color={C.fg}>
        Route handlers
      </Label>
      <Label x={SERVER.x + SERVER.w / 2} y={SERVER.y + 9.4} anchor="middle" size="xs" color={C.accent}>
        db.json
      </Label>
      <Label x={SERVER.x + SERVER.w / 2} y={SERVER.y + 14.2} anchor="middle" size="xs" minor mono={false}>
        no caller check
      </Label>

      {/* Researcher */}
      <Place x={RESEARCHER.x + 2.4} y={RESEARCHER.y + 2.4} w={RESEARCHER.w - 4.8} h={RESEARCHER.h - 4.8} className={card}>
        <span className={header} style={{ fontSize: FONT.xs, color: C.fg }}>
          Researcher
        </span>
        <div className="mt-[0.6em] rounded-[0.35em] px-[0.45em] py-[0.4em]" style={{ fontSize: FONT.xs, background: mix(C.fg, 6), color: C.soft }}>
          <span className="block truncate font-mono">{dataset(s.n)}</span>
          <span className="mt-[0.4em] block">{pill(status, statusColor)}</span>
        </div>
        <span
          className="mt-auto rounded-[0.4em] py-[0.45em] text-center leading-none"
          style={{ fontSize: FONT.xs, background: s.phase === 1 && anim ? C.fg : mix(C.fg, 12), color: s.phase === 1 && anim ? C.bg : C.soft }}
        >
          Request access
        </span>
      </Place>

      {/* Audit log */}
      <Label x={AUDIT.x + 2.4} y={AUDIT.y + 3} size="xs" color={C.fg}>
        Audit log · newest first
      </Label>
      <Label x={AUDIT.x + AUDIT.w - 2.4} y={AUDIT.y + 3} anchor="end" size="xs" minor>
        JSON file · not on a chain
      </Label>
      <Place x={AUDIT.x + 2.4} y={AUDIT.y + 5.6} w={AUDIT.w - 4.8} h={AUDIT.h - 7} className="overflow-hidden">
        <ul className="space-y-[0.3em] font-mono" style={{ fontSize: FONT.xs }}>
          {s.log.map((e, i) => (
            <motion.li
              key={e.id}
              className="grid grid-cols-[1.2fr_0.8fr_1fr] gap-[0.8em] truncate"
              style={{ color: i === 0 ? C.fg : C.muted }}
              initial={anim && i === 0 ? { opacity: 0, y: -4 } : false}
              animate={{ opacity: i === 0 ? 1 : 0.7, y: 0 }}
              transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
            >
              <span className="truncate">{e.action}</span>
              <span className="truncate">{e.actor}</span>
              <span className="truncate @max-[26rem]:hidden">{e.target}</span>
            </motion.li>
          ))}
        </ul>
      </Place>

      {/* Planned lane */}
      <Label x={LANE.x + 2.5} y={LANE.y + 4} size="xs" color={C.planned}>
        Planned · not built
      </Label>
      {PLANNED.map((p, i) => (
        <Label key={p} x={LANE.x + 4.4} y={LANE.y + 13.6 + i * 19} size="xs" mono={false} color={C.soft} width={LANE.w - 8}>
          {p}
        </Label>
      ))}
      {PLANNED.map((p, i) => (
        <Label key={`${p}-tag`} x={LANE.x + 4.4} y={LANE.y + 19.8 + i * 19} size="xs" color={C.planned} minor>
          Planned
        </Label>
      ))}
    </>
  );

  return (
    <VisualFrame
      rootRef={rt.rootRef}
      svgRef={rt.svgRef}
      interactive={rt.interactive}
      label={rt.interactive ? `${LABEL} Use the Approve and Reject buttons to decide the pending request.` : LABEL}
      accent={accent}
      className={className}
      tag={tag}
      chips={["Prototype flow · chain/ZK planned"]}
      svg={svg}
      overlay={overlay}
      live={s.live}
    />
  );
}
