"use client";

import { motion } from "motion/react";
import { Check } from "lucide-react";
import { EASE_OUT_EXPO } from "@/components/motion/reveal";
import { C, FONT, Label, NS, Place, VisualFrame, mix, type VisualProps } from "./shared";
import { useSequence, useVisualRuntime } from "./use-visual";

/*
 * Zam Zam Traders storefront: catalogue → cart (React Context mirrored to
 * localStorage) → checkout (/api/payment/create returns order id + gateway) →
 * payment (server-selected: Razorpay Checkout path, or the default simulated
 * screens) → order history with status tabs. No prices, no real orders.
 */

const CARD = { w: 27, h: 44, y: 24, gap: 4, x0: 4 };
const cardX = (i: number) => CARD.x0 + i * (CARD.w + CARD.gap);
const STAGES = [
  { title: "Catalogue", note: "Server-rendered grid" },
  { title: "Cart", note: "Context ↔ localStorage" },
  { title: "Checkout", note: "/api/payment/create" },
  { title: "Payment", note: "Gateway chosen by server" },
  { title: "Orders", note: "/api/orders · status tabs" },
] as const;
const DURATIONS = [1300, 1300, 1400, 1800, 2600];
const STATIC_STEP = 3;
const MID_Y = CARD.y + CARD.h / 2;

const LABEL =
  "Illustrative flow of the Zam Zam Traders storefront, not a screenshot and not real orders: a 50 kilogram cement bag is added to the cart, which is saved in the browser; checkout creates an order on the server, which picks the payment path, either the Razorpay Checkout integration or the default simulated payment screens; the order then appears in the order history with status tabs.";

export function Storefront({ accent, className, interactive = true, tag }: VisualProps) {
  const rt = useVisualRuntime(interactive);
  const seq = useSequence(DURATIONS, rt.playing);
  const step = rt.reduce ? STATIC_STEP : seq.step;
  const anim = !rt.reduce;
  const razorpay = !rt.reduce && seq.loop % 2 === 1;

  const svg = (
    <>
      {/* Connectors */}
      {[0, 1, 2, 3].map((i) => {
        const x0 = cardX(i) + CARD.w;
        const x1 = cardX(i + 1);
        const done = step > i;
        return (
          <g key={i}>
            <line x1={x0} x2={x1} y1={MID_Y} y2={MID_Y} strokeWidth={1} style={{ stroke: mix(C.fg, 20) }} {...NS} />
            {done ? (
              <motion.line
                key={`c-${seq.loop}-${i}`}
                x1={x0}
                x2={x1}
                y1={MID_Y}
                y2={MID_Y}
                strokeWidth={0.45}
                style={{ stroke: C.accent }}
                initial={anim && step === i + 1 ? { pathLength: 0 } : false}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
              />
            ) : null}
          </g>
        );
      })}

      {/* Cards */}
      {STAGES.map((s, i) => {
        const on = step === i;
        return (
          <rect
            key={s.title}
            x={cardX(i)}
            y={CARD.y}
            width={CARD.w}
            height={CARD.h}
            rx={2.2}
            strokeWidth={on ? 1.5 : 1}
            style={{
              fill: mix(C.surface2, on ? 96 : 80),
              stroke: on ? mix(C.accent, 75) : step > i ? mix(C.accent, 30) : mix(C.fg, 18),
              transition: "stroke 500ms ease, fill 500ms ease",
            }}
            {...NS}
          />
        );
      })}

      {/* Cement bag in the catalogue card */}
      <g transform={`translate(${cardX(0) + CARD.w / 2} 36)`}>
        <path d="M-5 -6 H5 L6.2 5 Q6.2 7 4.2 7 H-4.2 Q-6.2 7 -6.2 5 Z" strokeWidth={1} style={{ fill: mix(C.accent, 22), stroke: C.accent }} {...NS} />
        <path d="M-5 -6 Q0 -4.6 5 -6" strokeWidth={1} strokeDasharray="1.5 1.5" style={{ stroke: C.accent }} {...NS} />
        <rect x={-3.8} y={-1.2} width={7.6} height={3.6} rx={0.4} style={{ fill: mix(C.bg, 80) }} />
      </g>

      {/* Moving parcel */}
      {anim && step > 0 ? (
        <motion.circle
          key={`parcel-${seq.loop}-${step}`}
          cy={MID_Y}
          r={1.3}
          style={{ fill: C.accent }}
          initial={{ cx: cardX(step - 1) + CARD.w, opacity: 1 }}
          animate={{ cx: cardX(step), opacity: [1, 1, 0] }}
          transition={{ duration: 0.55, ease: "easeInOut" }}
        />
      ) : null}
    </>
  );

  const pill = (text: string, on: boolean) => (
    <span
      className="inline-flex items-center justify-center rounded-full px-[0.6em] py-[0.35em] leading-none transition-colors duration-500"
      style={{ fontSize: FONT.xs, background: on ? C.accent : mix(C.fg, 8), color: on ? C.bg : C.soft }}
    >
      {text}
    </span>
  );

  const body = (i: number) => ({ x: cardX(i) + 2, y: CARD.y + 2.4, w: CARD.w - 4, h: CARD.h - 4.8 });

  const overlay = (
    <>
      {STAGES.map((s, i) => (
        <Label key={s.title} x={cardX(i)} y={CARD.y - 3} size="xs" color={step === i ? C.accent : C.muted}>
          {String(i + 1).padStart(2, "0")} {s.title}
        </Label>
      ))}
      {STAGES.map((s, i) => (
        <Label key={s.note} x={cardX(i)} y={CARD.y + CARD.h + 3.2} size="xs" minor width={CARD.w} mono={false}>
          {s.note}
        </Label>
      ))}

      {/* 01 Catalogue */}
      <Place {...body(0)} className="flex flex-col items-center justify-end gap-[0.5em] font-sans">
        <span style={{ fontSize: FONT.sm, color: C.fg }}>Cement · 50 kg</span>
        {pill("Add to cart", anim && step === 0)}
      </Place>

      {/* 02 Cart */}
      <Place {...body(1)} className="flex flex-col font-sans" style={{ fontSize: FONT.xs }}>
        <div className="flex items-center justify-between">
          <span className="font-mono uppercase tracking-[0.12em]" style={{ color: C.fg }}>
            Cart
          </span>
          <motion.span
            key={`badge-${seq.loop}-${step >= 1}`}
            className="grid size-[1.6em] place-items-center rounded-full font-mono"
            style={{ background: step >= 1 || rt.reduce ? C.accent : mix(C.fg, 10), color: step >= 1 || rt.reduce ? C.bg : C.muted }}
            initial={anim && step === 1 ? { scale: 0.4 } : false}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 14 }}
          >
            {step >= 1 || rt.reduce ? 1 : 0}
          </motion.span>
        </div>
        <div className="mt-[0.7em] flex items-center gap-[0.5em] rounded-[0.35em] p-[0.4em]" style={{ background: mix(C.fg, 6), color: C.soft, opacity: step >= 1 || rt.reduce ? 1 : 0.3 }}>
          <span className="inline-block h-[1.2em] w-[0.95em] rounded-[0.2em]" style={{ background: mix(C.accent, 45) }} />
          <span className="truncate">Cement 50 kg</span>
        </div>
        <span className="mt-auto font-mono uppercase tracking-[0.1em] @max-[26rem]:hidden" style={{ color: C.muted }}>
          Saved in browser
        </span>
      </Place>

      {/* 03 Checkout */}
      <Place {...body(2)} className="flex flex-col gap-[0.45em] font-sans" style={{ fontSize: FONT.xs }}>
        {["Receiver", "Address", "PIN"].map((f, k) => (
          <div key={f}>
            <span className="font-mono uppercase tracking-[0.1em]" style={{ color: C.muted }}>
              {f}
            </span>
            <div className="mt-[0.15em] h-px w-full" style={{ background: mix(C.fg, 25) }}>
              <motion.div
                key={`f-${seq.loop}-${step >= 2}`}
                className="h-full"
                style={{ background: C.accent, transformOrigin: "left" }}
                initial={anim && step === 2 ? { scaleX: 0 } : false}
                animate={{ scaleX: step >= 2 || rt.reduce ? 1 : 0 }}
                transition={{ duration: 0.5, delay: anim ? k * 0.18 : 0, ease: EASE_OUT_EXPO }}
              />
            </div>
          </div>
        ))}
        <div className="mt-auto flex flex-wrap gap-[0.3em]">
          {pill("UPI", step >= 2 || rt.reduce)}
          {pill("Card", false)}
          {pill("Net", false)}
        </div>
      </Place>

      {/* 04 Payment: the server picks the path */}
      <Place {...body(3)} className="flex flex-col gap-[0.45em] font-sans" style={{ fontSize: FONT.xs }}>
        <Branch title="Razorpay Checkout" note="Prototype path" on={step >= 3 && razorpay} />
        <Branch title="Simulated screens" note="Default · no money moves" on={(step >= 3 && !razorpay) || rt.reduce} />
        <div
          className="mt-auto flex items-center gap-[0.4em] transition-opacity duration-500"
          style={{ color: C.success, opacity: step >= 3 || rt.reduce ? 1 : 0 }}
        >
          <Check aria-hidden className="size-[1.1em]" />
          <span>{razorpay ? "Signature verified" : "Simulated success"}</span>
        </div>
      </Place>

      {/* 05 Orders */}
      <Place {...body(4)} className="flex flex-col font-sans" style={{ fontSize: FONT.xs }}>
        <div className="flex gap-[0.25em] font-mono uppercase tracking-[0.08em]" style={{ color: C.muted }}>
          {["Pending", "Paid", "Shipped"].map((t) => (
            <span
              key={t}
              className="rounded-[0.25em] px-[0.3em] py-[0.2em]"
              style={t === "Paid" && step >= 4 ? { background: mix(C.success, 18), color: C.success } : undefined}
            >
              {t}
            </span>
          ))}
        </div>
        <motion.div
          key={`order-${seq.loop}-${step >= 4}`}
          className="mt-[0.7em] rounded-[0.35em] p-[0.45em]"
          style={{ background: mix(C.fg, 6) }}
          initial={anim && step === 4 ? { opacity: 0, y: 6 } : false}
          animate={{ opacity: step >= 4 || rt.reduce ? 1 : 0.25, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
        >
          <span className="block truncate" style={{ color: C.fg }}>
            Cement 50 kg
          </span>
          <span className="mt-[0.3em] inline-block rounded-full px-[0.5em] py-[0.15em]" style={{ background: mix(C.success, 16), color: C.success }}>
            Paid &amp; confirmed
          </span>
        </motion.div>
        <span className="mt-auto font-mono uppercase tracking-[0.1em] @max-[26rem]:hidden" style={{ color: C.muted }}>
          Order history
        </span>
      </Place>
    </>
  );

  return (
    <VisualFrame
      rootRef={rt.rootRef}
      svgRef={rt.svgRef}
      interactive={false}
      label={LABEL}
      accent={accent}
      className={className}
      tag={tag}
      chips={["Demo flow"]}
      svg={svg}
      overlay={overlay}
    />
  );
}

function Branch({ title, note, on }: { title: string; note: string; on: boolean }) {
  return (
    <div
      className="rounded-[0.35em] border p-[0.4em] transition-colors duration-500"
      style={{ borderColor: on ? mix(C.accent, 70) : C.line, background: on ? mix(C.accent, 12) : "transparent" }}
    >
      <span className="block truncate" style={{ color: on ? C.fg : C.soft }}>
        {title}
      </span>
      <span className="block truncate font-mono uppercase tracking-[0.08em]" style={{ color: C.muted, fontSize: "0.85em" }}>
        {note}
      </span>
    </div>
  );
}
