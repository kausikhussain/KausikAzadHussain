"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { AlertCircle, ArrowRight, Check, Loader2, Mail, RotateCcw } from "lucide-react";
import { profile } from "@/content";
import { DURATION, EASE_OUT_EXPO } from "@/components/motion/reveal";
import {
  CONTACT_HONEYPOT_FIELD,
  CONTACT_LIMITS,
  contactFieldErrors,
  contactSchema,
  type ContactField,
  type ContactFieldErrors,
  type ContactInput,
} from "@/lib/contact-schema";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * Model
 * -----------------------------------------------------------------------------------------------*/

type Values = Record<ContactField, string>;

type Status =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "success"; name: string; email: string }
  | { kind: "not_configured" }
  | { kind: "rate_limited"; retryAfter: number | null }
  | { kind: "error"; reason: "network" | "server" };

const EMPTY: Values = { name: "", email: "", subject: "", message: "" };

const FIELD_ORDER: ContactField[] = ["name", "email", "subject", "message"];

const LABELS: Record<ContactField, string> = {
  name: "Name",
  email: "Email",
  subject: "Subject",
  message: "Message",
};

const fieldId = (field: ContactField) => `contact-${field}`;
const errorId = (field: ContactField) => `contact-${field}-error`;

function validate(values: Values): ContactFieldErrors {
  const result = contactSchema.safeParse(values satisfies ContactInput);
  return result.success ? {} : contactFieldErrors(result.error);
}

/** Pre-filled mailto: so nothing the visitor typed is lost when the form can't deliver. */
function mailtoHref(values: Values): string {
  const subject = values.subject.trim() || "Hello from your portfolio";
  const body = values.message.trim()
    ? `${values.message.trim()}\n\n${values.name.trim()}`.trim()
    : "";
  const params = new URLSearchParams({ subject });
  if (body) params.set("body", body);
  // URLSearchParams encodes spaces as "+", which mail clients show literally.
  return `mailto:${profile.email}?${params.toString().replace(/\+/g, "%20")}`;
}

/* -------------------------------------------------------------------------------------------------
 * Form
 * -----------------------------------------------------------------------------------------------*/

/**
 * Contact form. Shares its zod schema with `POST /api/contact`, validates inline,
 * moves focus to an error summary on a failed submit, and degrades honestly:
 * if delivery isn't configured the visitor gets a pre-filled mailto: link, never a fake success.
 */
export function ContactForm() {
  const reduce = useReducedMotion();
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<ContactFieldErrors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  /** Increments on every failed validation so the summary is re-focused each time. */
  const [failedAttempts, setFailedAttempts] = useState(0);

  const startedAt = useRef<number | null>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  // Time-trap: remember when a human could first have started typing.
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (failedAttempts > 0) summaryRef.current?.focus();
  }, [failedAttempts]);

  useEffect(() => {
    if (status.kind === "success") successRef.current?.focus();
  }, [status.kind]);

  const pending = status.kind === "submitting";
  const errorList = FIELD_ORDER.filter((f) => errors[f]);

  const update = (field: ContactField, value: string) => {
    const next = { ...values, [field]: value };
    setValues(next);
    // Once a field has been flagged, re-check it live so the error clears as soon as it's fixed.
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: validate(next)[field] }));
  };

  const revalidateOnBlur = (field: ContactField) => {
    if (failedAttempts === 0 && !errors[field]) return;
    setErrors((prev) => ({ ...prev, [field]: validate(values)[field] }));
  };

  const send = async () => {
    setStatus({ kind: "submitting" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          [CONTACT_HONEYPOT_FIELD]: honeypot.current?.value ?? "",
          startedAt: startedAt.current ?? undefined,
          submittedAt: Date.now(),
        }),
      });

      if (res.ok) {
        setStatus({ kind: "success", name: values.name.trim(), email: values.email.trim() });
        return;
      }
      if (res.status === 503) {
        setStatus({ kind: "not_configured" });
        return;
      }
      if (res.status === 429) {
        const retry = Number(res.headers.get("Retry-After"));
        setStatus({ kind: "rate_limited", retryAfter: Number.isFinite(retry) && retry > 0 ? retry : null });
        return;
      }
      if (res.status === 400) {
        const data = (await res.json().catch(() => null)) as { fieldErrors?: ContactFieldErrors } | null;
        if (data?.fieldErrors && Object.keys(data.fieldErrors).length > 0) {
          setErrors(data.fieldErrors);
          setFailedAttempts((n) => n + 1);
          setStatus({ kind: "idle" });
          return;
        }
      }
      setStatus({ kind: "error", reason: "server" });
    } catch {
      setStatus({ kind: "error", reason: "network" });
    }
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFailedAttempts((n) => n + 1);
      if (status.kind !== "idle") setStatus({ kind: "idle" });
      return;
    }
    void send();
  };

  const reset = () => {
    setValues(EMPTY);
    setErrors({});
    setFailedAttempts(0);
    setStatus({ kind: "idle" });
    startedAt.current = Date.now();
  };

  const swap = reduce
    ? { initial: false as const }
    : {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0, transition: { duration: DURATION.base, ease: EASE_OUT_EXPO } },
        exit: { opacity: 0, y: -8, transition: { duration: DURATION.fast, ease: EASE_OUT_EXPO } },
      };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {status.kind === "success" ? (
        <motion.div
          key="success"
          {...swap}
          ref={successRef}
          tabIndex={-1}
          role="status"
          aria-live="polite"
          className="flex flex-col items-start py-6 outline-none sm:py-10"
        >
          <span className="grid size-12 place-items-center rounded-full border border-success/40 bg-success/10 text-success">
            <Check aria-hidden className="size-5" />
          </span>
          <p className="display mt-6 text-[clamp(2rem,4vw,2.75rem)] text-foreground">
            Message <em className="text-success">sent</em>.
          </p>
          <p className="mt-3 max-w-md text-base leading-relaxed text-muted-foreground">
            Thanks{status.name ? `, ${status.name.split(" ")[0]}` : ""}. Message sent — I&apos;ll reply to{" "}
            <span className="text-foreground [overflow-wrap:anywhere]">{status.email}</span>.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-8 inline-flex h-11 items-center gap-2 rounded-full border border-hairline px-5 text-sm text-ink-soft transition-colors hover:border-foreground/40 hover:text-foreground"
          >
            <RotateCcw aria-hidden className="size-4" />
            Send another message
          </button>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          {...swap}
          noValidate
          onSubmit={onSubmit}
          aria-describedby="contact-privacy"
          className="relative flex flex-col gap-8"
        >
          {errorList.length > 0 ? (
            <div
              ref={summaryRef}
              tabIndex={-1}
              role="alert"
              aria-labelledby="contact-error-summary-title"
              className="rounded-xl border border-destructive/35 bg-destructive/[0.06] p-4 outline-none focus-visible:ring-2 focus-visible:ring-destructive/40"
            >
              <p id="contact-error-summary-title" className="flex items-center gap-2 text-sm font-medium text-foreground">
                <AlertCircle aria-hidden className="size-4 text-destructive" />
                {errorList.length === 1 ? "One field needs attention" : `${errorList.length} fields need attention`}
              </p>
              <ul className="mt-2 space-y-1 pl-6 text-sm">
                {errorList.map((field) => (
                  <li key={field}>
                    <a
                      href={`#${fieldId(field)}`}
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById(fieldId(field))?.focus();
                      }}
                      className="text-destructive underline decoration-destructive/40 underline-offset-4 hover:decoration-destructive"
                    >
                      {LABELS[field]}: {errors[field]}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="grid gap-8 sm:grid-cols-2 sm:gap-6">
            <Field
              field="name"
              error={errors.name}
              counter={null}
              input={(props) => (
                <input
                  {...props}
                  type="text"
                  autoComplete="name"
                  maxLength={CONTACT_LIMITS.name.max + 20}
                  placeholder="Your name"
                  value={values.name}
                  onChange={(e) => update("name", e.target.value)}
                  onBlur={() => revalidateOnBlur("name")}
                />
              )}
            />
            <Field
              field="email"
              error={errors.email}
              counter={null}
              input={(props) => (
                <input
                  {...props}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  spellCheck={false}
                  placeholder="you@company.com"
                  value={values.email}
                  onChange={(e) => update("email", e.target.value)}
                  onBlur={() => revalidateOnBlur("email")}
                />
              )}
            />
          </div>

          <Field
            field="subject"
            optional
            error={errors.subject}
            counter={null}
            input={(props) => (
              <input
                {...props}
                type="text"
                autoComplete="off"
                maxLength={CONTACT_LIMITS.subject.max + 20}
                placeholder="A role, a project, a collaboration…"
                value={values.subject}
                onChange={(e) => update("subject", e.target.value)}
                onBlur={() => revalidateOnBlur("subject")}
              />
            )}
          />

          <Field
            field="message"
            error={errors.message}
            counter={{ length: values.message.trim().length, max: CONTACT_LIMITS.message.max }}
            input={(props) => (
              <textarea
                {...props}
                rows={5}
                placeholder="What are you building, and where could I help?"
                value={values.message}
                onChange={(e) => update("message", e.target.value)}
                onBlur={() => revalidateOnBlur("message")}
                className={cn(props.className, "min-h-32 resize-y leading-relaxed")}
              />
            )}
          />

          {/* Honeypot: invisible to people and assistive tech, tempting to naive bots. */}
          <div aria-hidden="true" className="absolute -left-[10000px] top-auto size-px overflow-hidden">
            <label htmlFor="contact-website">Website</label>
            <input ref={honeypot} id="contact-website" name={CONTACT_HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>

          <StatusNotice status={status} values={values} onRetry={() => void send()} />

          <div className="flex flex-col-reverse gap-5 border-t border-hairline pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p id="contact-privacy" className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              Your message goes straight to my inbox. Your email is used only to reply.
            </p>
            <button
              type="submit"
              aria-disabled={pending || undefined}
              className={cn(
                "group inline-flex h-12 shrink-0 items-center justify-center gap-3 rounded-full bg-foreground pl-6 pr-2 text-sm font-medium text-background transition-[background-color,opacity] hover:bg-foreground/90",
                pending && "cursor-progress opacity-80",
              )}
            >
              <span>{pending ? "Sending…" : "Send message"}</span>
              <span className="grid size-8 place-items-center rounded-full bg-background/10">
                {pending ? (
                  <Loader2 aria-hidden className="size-4 motion-safe:animate-spin" />
                ) : (
                  <ArrowRight
                    aria-hidden
                    className="size-4 transition-transform duration-500 ease-out-expo group-hover:translate-x-0.5"
                  />
                )}
              </span>
            </button>
          </div>
          <span className="sr-only" role="status" aria-live="polite">
            {pending ? "Sending your message…" : ""}
          </span>
        </motion.form>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Field
 * -----------------------------------------------------------------------------------------------*/

interface ControlProps {
  id: string;
  name: ContactField;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
  "aria-required"?: boolean;
  className: string;
}

const controlClass =
  "peer block w-full rounded-none border-0 border-b border-input bg-transparent px-0 pb-3 pt-1.5 text-base text-foreground caret-signal outline-none transition-colors placeholder:text-muted-foreground/55 hover:border-foreground/30 focus-visible:outline-none aria-invalid:border-destructive/70";

/** Underline-style field: mono label, the control, an animated focus rule and an inline error. */
function Field({
  field,
  error,
  optional = false,
  counter,
  input,
}: {
  field: ContactField;
  error?: string;
  optional?: boolean;
  counter: { length: number; max: number } | null;
  input: (props: ControlProps) => ReactNode;
}) {
  const describedBy = [error ? errorId(field) : null, counter ? `${fieldId(field)}-hint` : null]
    .filter(Boolean)
    .join(" ");
  const over = counter ? counter.length > counter.max : false;

  return (
    <div className="group/field">
      <label htmlFor={fieldId(field)} className="label-mono flex items-baseline justify-between gap-3 transition-colors group-focus-within/field:text-foreground">
        <span>{LABELS[field]}</span>
        {optional ? <span className="text-[0.62rem] normal-case tracking-normal text-muted-foreground/80">Optional</span> : null}
      </label>
      <div className="relative mt-2">
        {input({
          id: fieldId(field),
          name: field,
          "aria-invalid": Boolean(error),
          "aria-describedby": describedBy || undefined,
          "aria-required": optional ? undefined : true,
          className: controlClass,
        })}
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 transition-transform duration-500 ease-out-expo peer-focus:scale-x-100",
            error ? "bg-destructive" : "bg-signal",
          )}
        />
      </div>
      <div className="mt-2 flex min-h-5 items-start justify-between gap-4">
        {error ? (
          <p id={errorId(field)} className="flex items-start gap-1.5 text-[0.8rem] leading-snug text-destructive">
            <AlertCircle aria-hidden className="mt-px size-3.5 shrink-0" />
            {error}
          </p>
        ) : (
          <span />
        )}
        {counter ? (
          <p
            id={`${fieldId(field)}-hint`}
            className={cn("shrink-0 font-mono text-[0.68rem] tabular-nums text-muted-foreground", over && "text-destructive")}
          >
            <span aria-hidden>
              {counter.length} / {counter.max}
            </span>
            <span className="sr-only">
              At least {CONTACT_LIMITS.message.min} and at most {counter.max} characters.
            </span>
          </p>
        ) : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Delivery notices
 * -----------------------------------------------------------------------------------------------*/

function StatusNotice({ status, values, onRetry }: { status: Status; values: Values; onRetry: () => void }) {
  if (status.kind === "not_configured") {
    return (
      <Notice tone="info" title="The form isn't connected to an inbox yet">
        Nothing was sent. Please email me directly at{" "}
        <a href={mailtoHref(values)} className="text-signal underline decoration-signal/40 underline-offset-4 hover:decoration-signal [overflow-wrap:anywhere]">
          {profile.email}
        </a>
        . The link opens your mail app with your message already filled in.
      </Notice>
    );
  }
  if (status.kind === "rate_limited") {
    const minutes = status.retryAfter ? Math.max(1, Math.ceil(status.retryAfter / 60)) : null;
    return (
      <Notice tone="warning" title="Too many messages in a short time">
        {minutes ? `Please try again in about ${minutes} minute${minutes === 1 ? "" : "s"}, or ` : "Please try again later, or "}
        email me at{" "}
        <a href={mailtoHref(values)} className="text-signal underline decoration-signal/40 underline-offset-4 hover:decoration-signal [overflow-wrap:anywhere]">
          {profile.email}
        </a>
        .
      </Notice>
    );
  }
  if (status.kind === "error") {
    return (
      <Notice
        tone="warning"
        title={status.reason === "network" ? "Couldn't reach the server" : "Your message wasn't delivered"}
        action={
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-hairline px-4 text-sm text-foreground transition-colors hover:border-foreground/40"
          >
            <RotateCcw aria-hidden className="size-4" />
            Try again
          </button>
        }
      >
        {status.reason === "network"
          ? "Check your connection and try again. Your message is still here."
          : "Something went wrong on my side. Try again, or email me at "}
        {status.reason === "server" ? (
          <>
            <a href={mailtoHref(values)} className="text-signal underline decoration-signal/40 underline-offset-4 hover:decoration-signal [overflow-wrap:anywhere]">
              {profile.email}
            </a>
            .
          </>
        ) : null}
      </Notice>
    );
  }
  return null;
}

function Notice({
  tone,
  title,
  children,
  action,
}: {
  tone: "info" | "warning";
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-start sm:justify-between",
        tone === "info" ? "border-signal/30 bg-signal/[0.06]" : "border-warning/35 bg-warning/[0.07]",
      )}
    >
      <div className="flex gap-3">
        {tone === "info" ? (
          <Mail aria-hidden className="mt-0.5 size-4 shrink-0 text-signal" />
        ) : (
          <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
        )}
        <div>
          <p className="text-sm font-medium text-foreground">{title}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{children}</p>
        </div>
      </div>
      {action ? <div className="shrink-0 pl-7 sm:pl-0">{action}</div> : null}
    </div>
  );
}
