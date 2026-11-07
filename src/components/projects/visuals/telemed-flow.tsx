"use client";

import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { C, FONT, Label, Marker, NS, Place, VisualFrame, mix, type VisualProps } from "./shared";
import { useSequence, useVisualRuntime } from "./use-visual";

/*
 * JanSehat: an illustrative three-screen flow.
 *   01 language (Kausik: saved EN / HI / PA choice via i18next)
 *   02 symptom check (team: LLM chat, prototype) with an urgency flag
 *   03 nearby pharmacies (Kausik: pharmacy search + Google Maps hand-off)
 * The language switch re-labels every screen live; Kausik's parts carry a marker.
 */

type Lang = "en" | "hi" | "pa";
const LANGS: readonly { id: Lang; short: string; name: string }[] = [
  { id: "en", short: "EN", name: "English" },
  { id: "hi", short: "हिं", name: "Hindi" },
  { id: "pa", short: "ਪੰ", name: "Punjabi" },
];

const T: Record<Lang, Record<string, string>> = {
  en: {
    chooseRole: "Choose your role",
    patient: "Patient",
    doctor: "Doctor",
    pharmacist: "Pharmacist",
    asha: "ASHA worker",
    symptoms: "Symptom check",
    userMsg: "Fever and headache since yesterday",
    guidance: "Preliminary guidance: rest, fluids, and see a doctor if the fever persists.",
    urgency: "Urgency: moderate",
    nearby: "Nearby pharmacies",
    you: "You",
    pharmacy: "Pharmacy",
    open: "Directions",
  },
  hi: {
    chooseRole: "अपनी भूमिका चुनें",
    patient: "मरीज़",
    doctor: "डॉक्टर",
    pharmacist: "फार्मासिस्ट",
    asha: "आशा कार्यकर्ता",
    symptoms: "लक्षण जाँच",
    userMsg: "कल से बुखार और सिरदर्द",
    guidance: "प्रारंभिक सलाह: आराम करें, पानी पिएँ, बुखार बना रहे तो डॉक्टर से मिलें।",
    urgency: "तात्कालिकता: मध्यम",
    nearby: "नज़दीकी फार्मेसी",
    you: "आप",
    pharmacy: "फार्मेसी",
    open: "रास्ता",
  },
  pa: {
    chooseRole: "ਆਪਣੀ ਭੂਮਿਕਾ ਚੁਣੋ",
    patient: "ਮਰੀਜ਼",
    doctor: "ਡਾਕਟਰ",
    pharmacist: "ਫਾਰਮਾਸਿਸਟ",
    asha: "ਆਸ਼ਾ ਵਰਕਰ",
    symptoms: "ਲੱਛਣ ਜਾਂਚ",
    userMsg: "ਕੱਲ੍ਹ ਤੋਂ ਬੁਖਾਰ ਅਤੇ ਸਿਰਦਰਦ",
    guidance: "ਮੁੱਢਲੀ ਸਲਾਹ: ਆਰਾਮ ਕਰੋ, ਪਾਣੀ ਪੀਓ, ਬੁਖਾਰ ਰਹੇ ਤਾਂ ਡਾਕਟਰ ਨੂੰ ਮਿਲੋ।",
    urgency: "ਜ਼ਰੂਰੀਤਾ: ਦਰਮਿਆਨੀ",
    nearby: "ਨੇੜਲੀਆਂ ਫਾਰਮੇਸੀਆਂ",
    you: "ਤੁਸੀਂ",
    pharmacy: "ਫਾਰਮੇਸੀ",
    open: "ਰਸਤਾ",
  },
};

/** Phone frames (stage units). */
const PHONE = { w: 40, h: 72, y: 14, r: 4.5 };
const PHONE_X = [10, 60, 110] as const;
const STEPS = ["Language", "Symptoms", "Pharmacy"] as const;
const DURATIONS = [2800, 3200, 3600];
const STATIC_STEP = 2;

/* Mini map inside phone 3 (stage units). */
const MAP = { x: 113, y: 30, w: 34, h: 26 };
const USER: readonly [number, number] = [119, 50];
const PHARMACIES: readonly (readonly [number, number])[] = [
  [139, 36],
  [128, 33],
  [143, 50],
];
const ROUTE = "M119 50 L119 41 L133 41 L133 36 L139 36";

const LABEL =
  "Illustrative three-screen flow of JanSehat, not a screenshot: a language switch re-labels the interface between English, Hindi and Punjabi; a symptom-check chat returns preliminary guidance with an urgency flag; and a nearby-pharmacy map draws a route for directions. Markers show Kausik's contributions: the saved-language layer and the pharmacy search with the Google Maps hand-off. The symptom checker is team work and a prototype.";

export function TelemedFlow({ accent, className, interactive = true, tag }: VisualProps) {
  const rt = useVisualRuntime(interactive);
  const [picked, setPicked] = useState<Lang | null>(null);
  const seq = useSequence(DURATIONS, rt.playing);
  const step = rt.reduce ? STATIC_STEP : seq.step;
  const lang: Lang = picked ?? (rt.reduce ? "hi" : LANGS[seq.loop % LANGS.length].id);
  const t = T[lang];
  const anim = !rt.reduce;
  const fade = (i: number) => ({
    opacity: rt.reduce || step === i ? 1 : 0.5,
    transition: "opacity 600ms cubic-bezier(0.16,1,0.3,1)",
  });

  const svg = (
    <>
      {/* Connectors between screens */}
      {[0, 1].map((i) => {
        const x0 = PHONE_X[i] + PHONE.w + 1.5;
        const x1 = PHONE_X[i + 1] - 1.5;
        const on = rt.reduce || step === i + 1;
        return (
          <g key={i}>
            <line x1={x0} x2={x1} y1={50} y2={50} strokeWidth={1} strokeDasharray="2 3" style={{ stroke: on ? C.accent : mix(C.fg, 25) }} {...NS} />
            <path d={`M${x1 - 1.6} 48.6 L${x1} 50 L${x1 - 1.6} 51.4`} strokeWidth={1} style={{ stroke: on ? C.accent : mix(C.fg, 25) }} {...NS} />
          </g>
        );
      })}

      {/* Phone bodies */}
      {PHONE_X.map((x, i) => (
        <g key={x} style={fade(i)}>
          <rect
            x={x}
            y={PHONE.y}
            width={PHONE.w}
            height={PHONE.h}
            rx={PHONE.r}
            strokeWidth={step === i && anim ? 1.5 : 1}
            style={{ fill: mix(C.surface2, 92), stroke: step === i ? mix(C.accent, 75) : mix(C.fg, 22) }}
            {...NS}
          />
          <rect x={x + PHONE.w / 2 - 5} y={PHONE.y + 1.6} width={10} height={1.4} rx={0.7} style={{ fill: mix(C.fg, 18) }} />
        </g>
      ))}

      {/* Mini map in phone 3 */}
      <g style={fade(2)}>
        <rect x={MAP.x} y={MAP.y} width={MAP.w} height={MAP.h} rx={1.5} style={{ fill: mix(C.accent, 7) }} />
        {[35, 41, 47, 53].map((y) => (
          <line key={`h${y}`} x1={MAP.x} x2={MAP.x + MAP.w} y1={y} y2={y} strokeWidth={1} style={{ stroke: mix(C.fg, 9) }} {...NS} />
        ))}
        {[119, 126, 133, 140].map((x) => (
          <line key={`v${x}`} x1={x} x2={x} y1={MAP.y} y2={MAP.y + MAP.h} strokeWidth={1} style={{ stroke: mix(C.fg, 9) }} {...NS} />
        ))}
        <motion.path
          key={`route-${seq.loop}-${step === 2}`}
          d={ROUTE}
          strokeWidth={0.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ stroke: C.accent }}
          initial={anim ? { pathLength: 0 } : false}
          animate={{ pathLength: rt.reduce || step === 2 ? 1 : 0 }}
          transition={{ duration: 1.3, delay: 0.5, ease: EASE_OUT_EXPO }}
        />
        {PHARMACIES.map(([x, y], i) => (
          <g key={i}>
            <path d={`M${x} ${y + 2.2} L${x - 1.3} ${y} A1.4 1.4 0 1 1 ${x + 1.3} ${y} Z`} style={{ fill: i === 0 ? C.accent : mix(C.fg, 45) }} />
            <circle cx={x} cy={y - 0.35} r={0.45} style={{ fill: C.bg }} />
          </g>
        ))}
        <circle cx={USER[0]} cy={USER[1]} r={1.1} style={{ fill: C.signal }} />
        {anim ? (
          <circle cx={USER[0]} cy={USER[1]} r={1.1} strokeWidth={1} style={{ stroke: C.signal }} {...NS}>
            <animate attributeName="r" values="1.1;4" dur="2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.8;0" dur="2s" repeatCount="indefinite" />
          </circle>
        ) : null}
      </g>
    </>
  );

  const screenText = { fontSize: FONT.sm, lineHeight: 1.25 };

  const overlay = (
    <>
      {STEPS.map((s, i) => (
        <Label key={s} x={PHONE_X[i] + 3} y={PHONE.y + 6} size="xs" color={step === i ? C.accent : C.muted} style={fade(i)}>
          {String(i + 1).padStart(2, "0")} · {s}
        </Label>
      ))}

      {/* 01: language + roles */}
      <Place x={PHONE_X[0] + 3} y={PHONE.y + 9.5} w={PHONE.w - 6} h={PHONE.h - 13} decorative={!rt.interactive} className="flex flex-col" style={fade(0)}>
        <div
          className="flex items-center gap-[0.35em] rounded-md p-[0.3em]"
          style={{ outline: `1px dashed ${mix(C.accent, 70)}`, outlineOffset: "0.15em", background: mix(C.bg, 50) }}
        >
          {LANGS.map((l) => {
            const on = l.id === lang;
            const cls = "flex-1 rounded-[0.35em] py-[0.35em] text-center leading-none transition-colors duration-300";
            const st = { fontSize: FONT.sm, color: on ? C.bg : C.soft, background: on ? C.accent : "transparent" };
            return rt.interactive ? (
              <button
                key={l.id}
                type="button"
                aria-pressed={on}
                aria-label={`Show the interface in ${l.name}`}
                onClick={() => setPicked(l.id)}
                className={`${cls} cursor-pointer hover:bg-foreground/10`}
                style={st}
              >
                {l.short}
              </button>
            ) : (
              <span key={l.id} className={cls} style={st}>
                {l.short}
              </span>
            );
          })}
        </div>
        <div aria-hidden className="mt-[0.9em] font-sans" style={{ ...screenText, color: C.fg, fontSize: FONT.md }}>
          <LangText k={lang}>{t.chooseRole}</LangText>
        </div>
        <ul aria-hidden className="mt-[0.5em] space-y-[0.35em] font-sans" style={screenText}>
          {[t.patient, t.doctor, t.pharmacist, t.asha].map((r, i) => (
            <li
              key={i}
              className="flex items-center gap-[0.5em] rounded-[0.4em] border px-[0.5em] py-[0.38em]"
              style={{ borderColor: i === 0 ? mix(C.accent, 55) : C.line, color: i === 0 ? C.fg : C.soft }}
            >
              <span className="inline-block size-[0.55em] shrink-0 rounded-full" style={{ background: i === 0 ? C.accent : mix(C.fg, 25) }} />
              <LangText k={lang}>{r}</LangText>
            </li>
          ))}
        </ul>
        <div aria-hidden className="mt-auto">
          <Marker>Kausik · saved language</Marker>
        </div>
      </Place>

      {/* 02: symptom chat (team) */}
      <Place x={PHONE_X[1] + 3} y={PHONE.y + 9.5} w={PHONE.w - 6} h={PHONE.h - 13} className="flex flex-col font-sans" style={fade(1)}>
        <div style={{ ...screenText, color: C.fg, fontSize: FONT.md }}>
          <LangText k={lang}>{t.symptoms}</LangText>
        </div>
        <Bubble side="right" show={rt.reduce || step >= 1} delay={0.2} anim={anim} k={`u-${seq.loop}-${lang}`}>
          <LangText k={lang}>{t.userMsg}</LangText>
        </Bubble>
        <Bubble side="left" show={rt.reduce || step >= 1} delay={0.9} anim={anim} k={`b-${seq.loop}-${lang}`}>
          <LangText k={lang}>{t.guidance}</LangText>
          <span
            className="mt-[0.45em] inline-flex items-center gap-[0.4em] rounded-full px-[0.55em] py-[0.25em]"
            style={{ background: mix(C.warning, 18), color: C.warning, fontSize: FONT.xs }}
          >
            <span className="inline-block size-[0.5em] rounded-full" style={{ background: C.warning }} />
            <LangText k={lang}>{t.urgency}</LangText>
          </span>
        </Bubble>
        <div className="mt-auto">
          <Marker color={C.muted}>Team · LLM chat · prototype</Marker>
        </div>
      </Place>

      {/* 03: pharmacies (Kausik) */}
      <Place x={PHONE_X[2] + 3} y={PHONE.y + 9.5} w={PHONE.w - 6} h={PHONE.h - 13} className="flex flex-col font-sans" style={fade(2)}>
        <div style={{ ...screenText, color: C.fg, fontSize: FONT.md }}>
          <LangText k={lang}>{t.nearby}</LangText>
        </div>
        <div className="mt-auto space-y-[0.4em]" style={screenText}>
          {[0, 1].map((i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-[0.4em] rounded-[0.4em] border px-[0.5em] py-[0.35em]"
              style={{ borderColor: i === 0 ? mix(C.accent, 55) : C.line, color: i === 0 ? C.fg : C.soft }}
            >
              <span className="flex min-w-0 items-center gap-[0.45em]">
                <span className="inline-block size-[0.55em] shrink-0 rotate-45" style={{ background: i === 0 ? C.accent : mix(C.fg, 35) }} />
                <span className="truncate">
                  <LangText k={lang}>{t.pharmacy}</LangText> {i === 0 ? "A" : "B"}
                </span>
              </span>
              {i === 0 ? (
                <span className="shrink-0 rounded-full px-[0.5em] py-[0.15em]" style={{ background: C.accent, color: C.bg, fontSize: FONT.xs }}>
                  <LangText k={lang}>{t.open}</LangText> ↗
                </span>
              ) : null}
            </div>
          ))}
          <div className="pt-[0.2em]">
            <Marker>Kausik · pharmacy search + Maps</Marker>
          </div>
        </div>
      </Place>
      <Label x={USER[0] + 1.8} y={USER[1] + 2.4} size="xs" mono={false} color={C.signal} style={fade(2)} minor>
        {t.you}
      </Label>
    </>
  );

  const langName = LANGS.find((l) => l.id === lang)?.name ?? "English";

  return (
    <VisualFrame
      rootRef={rt.rootRef}
      svgRef={rt.svgRef}
      interactive={rt.interactive}
      label={rt.interactive ? `${LABEL} Use the language buttons to switch the interface language.` : LABEL}
      accent={accent}
      className={className}
      tag={tag}
      chips={["UI flow"]}
      svg={svg}
      overlay={overlay}
      live={picked ? `Interface shown in ${langName}.` : undefined}
    />
  );
}

/** Text that cross-fades when the language changes. */
function LangText({ k, children }: { k: Lang; children: string }) {
  return (
    <motion.span key={`${k}-${children}`} initial={{ opacity: 0.2 }} animate={{ opacity: 1 }} transition={{ duration: 0.45 }}>
      {children}
    </motion.span>
  );
}

function Bubble({
  side,
  show,
  delay,
  anim,
  k,
  children,
}: {
  side: "left" | "right";
  show: boolean;
  delay: number;
  anim: boolean;
  k: string;
  children: ReactNode;
}) {
  const right = side === "right";
  return (
    <motion.div
      key={k}
      className={`mt-[0.6em] flex max-w-[92%] flex-col items-start rounded-[0.6em] px-[0.6em] py-[0.45em] ${right ? "self-end rounded-br-[0.15em]" : "self-start rounded-bl-[0.15em]"}`}
      style={{
        fontSize: FONT.sm,
        lineHeight: 1.3,
        background: right ? mix(C.accent, 18) : mix(C.fg, 7),
        color: right ? C.fg : C.soft,
      }}
      initial={anim ? { opacity: 0, y: 6 } : false}
      animate={{ opacity: show ? 1 : 0.35, y: 0 }}
      transition={{ duration: 0.6, delay: anim ? delay : 0, ease: EASE_OUT_EXPO }}
    >
      {children}
    </motion.div>
  );
}
