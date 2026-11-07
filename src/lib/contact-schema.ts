import { z } from "zod";

/**
 * Contact form contract, shared by the client form and `POST /api/contact`
 * so both sides validate with exactly the same rules and messages.
 */

export const CONTACT_LIMITS = {
  name: { min: 2, max: 80 },
  email: { max: 254 },
  subject: { max: 120 },
  message: { min: 20, max: 2000 },
} as const;

/** Minimum time a human plausibly needs to fill the form. Faster submissions are treated as bots. */
export const CONTACT_MIN_FILL_MS = 3000;

/** Name of the visually hidden honeypot input. Humans never see or fill it. */
export const CONTACT_HONEYPOT_FIELD = "website";

/** The fields a visitor actually fills in. */
export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(CONTACT_LIMITS.name.min, `Please enter your name (at least ${CONTACT_LIMITS.name.min} characters).`)
    .max(CONTACT_LIMITS.name.max, `Please keep your name under ${CONTACT_LIMITS.name.max} characters.`),
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address.")
    .max(CONTACT_LIMITS.email.max, "That email address is too long.")
    .pipe(z.email("Please enter a valid email address, like name@example.com.")),
  subject: z
    .string()
    .trim()
    .max(CONTACT_LIMITS.subject.max, `Please keep the subject under ${CONTACT_LIMITS.subject.max} characters.`)
    .optional()
    .default(""),
  message: z
    .string()
    .trim()
    .min(CONTACT_LIMITS.message.min, `Please write at least ${CONTACT_LIMITS.message.min} characters so I have some context.`)
    .max(CONTACT_LIMITS.message.max, `Please keep your message under ${CONTACT_LIMITS.message.max} characters.`),
});

export type ContactInput = z.input<typeof contactSchema>;
export type ContactMessage = z.output<typeof contactSchema>;
export type ContactField = keyof ContactInput;

/**
 * Anti-spam metadata sent alongside the fields. Kept loose on purpose: a bot that
 * mangles these is answered with a silent 200, never with a validation hint.
 */
export const contactMetaSchema = z.object({
  [CONTACT_HONEYPOT_FIELD]: z.string().optional(),
  /** Client timestamp (ms) captured when the form mounted. */
  startedAt: z.number().finite().optional(),
  /** Client timestamp (ms) at submit. Elapsed time is measured on one clock, so clock skew can't drop real messages. */
  submittedAt: z.number().finite().optional(),
});

export type ContactMeta = z.infer<typeof contactMetaSchema>;

/** Full request body accepted by `POST /api/contact`. */
export type ContactRequestBody = ContactInput & ContactMeta;

export type ContactFieldErrors = Partial<Record<ContactField, string>>;

/** First error message per field, in a shape that is easy to render and to send over the wire. */
export function contactFieldErrors(error: z.ZodError): ContactFieldErrors {
  const out: ContactFieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && key in contactSchema.shape && !(key in out)) {
      out[key as ContactField] = issue.message;
    }
  }
  return out;
}

/** Response bodies of `POST /api/contact`. */
export type ContactResponse =
  | { ok: true }
  | { error: "invalid"; fieldErrors: ContactFieldErrors }
  | { error: "invalid_json" }
  | { error: "rate_limited" }
  | { error: "not_configured" }
  | { error: "delivery_failed" };
