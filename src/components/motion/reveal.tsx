"use client";

import { motion, type HTMLMotionProps } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Shared easing + durations so every reveal on the site feels like one system. */
export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;
export const DURATION = { fast: 0.35, base: 0.7, slow: 1.1 } as const;

type RevealProps = HTMLMotionProps<"div"> & {
  /** Seconds. */
  delay?: number;
  /** Pixels to travel on the Y axis. */
  y?: number;
  /** Trigger once (default) or every time it enters. */
  once?: boolean;
};

/**
 * Fade + rise when scrolled into view. With reduced motion it renders
 * immediately at its final state (no transform, no opacity animation).
 */
export function Reveal({ delay = 0, y = 24, once = true, className, children, ...rest }: RevealProps) {
  const reduce = useReducedMotion();
  if (reduce) {
    return (
      <div className={className} {...(rest as React.HTMLAttributes<HTMLDivElement>)}>
        {children as ReactNode}
      </div>
    );
  }
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: "0px 0px -12% 0px" }}
      transition={{ duration: DURATION.base, ease: EASE_OUT_EXPO, delay }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/** Stagger container: children using `RevealItem` animate in sequence. */
export function RevealGroup({
  className,
  children,
  stagger = 0.08,
  as = "div",
}: {
  className?: string;
  children: ReactNode;
  stagger?: number;
  as?: "div" | "ul" | "ol" | "section";
}) {
  const reduce = useReducedMotion();
  const Comp = motion[as];
  if (reduce) {
    const Static = as as ElementType;
    return <Static className={className}>{children}</Static>;
  }
  return (
    <Comp
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: stagger } } }}
    >
      {children}
    </Comp>
  );
}

export function RevealItem({
  className,
  children,
  as = "div",
}: {
  className?: string;
  children: ReactNode;
  as?: "div" | "li" | "article";
}) {
  const reduce = useReducedMotion();
  const Comp = motion[as];
  if (reduce) {
    const Static = as as ElementType;
    return <Static className={className}>{children}</Static>;
  }
  return (
    <Comp
      className={className}
      variants={{
        hidden: { opacity: 0, y: 18 },
        show: { opacity: 1, y: 0, transition: { duration: DURATION.base, ease: EASE_OUT_EXPO } },
      }}
    >
      {children}
    </Comp>
  );
}

/**
 * Editorial line-mask reveal: each word slides up from behind a clip.
 * The full text stays in the accessibility tree as one string.
 */
export function RevealText({
  text,
  as: Tag = "span",
  id,
  className,
  wordClassName,
  delay = 0,
  stagger = 0.045,
  animateOnMount = false,
}: {
  text: string;
  as?: "span" | "h1" | "h2" | "h3" | "p";
  id?: string;
  className?: string;
  wordClassName?: string;
  delay?: number;
  stagger?: number;
  /** Hero text animates on mount; everything else on scroll. */
  animateOnMount?: boolean;
}) {
  const reduce = useReducedMotion();
  const words = text.split(" ");
  if (reduce) {
    return (
      <Tag id={id} className={className}>
        {text}
      </Tag>
    );
  }
  const trigger = animateOnMount
    ? { animate: "show" as const }
    : { whileInView: "show" as const, viewport: { once: true, margin: "0px 0px -10% 0px" } };
  return (
    <Tag id={id} className={className} aria-label={text}>
      <motion.span
        aria-hidden
        className="inline"
        initial="hidden"
        {...trigger}
        variants={{ hidden: {}, show: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
      >
        {words.map((word, i) => (
          <span key={`${word}-${i}`} className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-bottom">
            <motion.span
              className={cn("inline-block will-change-transform", wordClassName)}
              variants={{
                hidden: { y: "110%" },
                show: { y: "0%", transition: { duration: DURATION.slow, ease: EASE_OUT_EXPO } },
              }}
            >
              {word}
            </motion.span>
            {i < words.length - 1 ? " " : null}
          </span>
        ))}
      </motion.span>
    </Tag>
  );
}
