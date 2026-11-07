/**
 * Input validation and safety heuristics for KAI.
 *
 *  - `kaiRequestSchema`: the wire-protocol request contract (docs/BUILD-BRIEF.md).
 *  - `detectInjection`: flags prompt-injection attempts. It does not refuse; the flag adds an
 *    extra reminder to the system prompt, so normal questions phrased oddly still get answers.
 *  - `detectPrivateInfoRequest`: phone / home address / ID requests get a deterministic refusal
 *    that never touches the LLM.
 */
import { z } from "zod";
import { profile, projectSlugs } from "@/content";
import type { KaiRequest } from "./types";

export const LIMITS = {
  maxMessages: 12,
  maxUserChars: 1000,
  maxAssistantChars: 4000,
  maxBodyBytes: 16 * 1024,
} as const;

const userMessage = z.object({
  role: z.literal("user"),
  content: z
    .string()
    .max(LIMITS.maxUserChars, `Messages must be at most ${LIMITS.maxUserChars} characters.`)
    .refine((s) => s.trim().length > 0, "Messages cannot be empty."),
});

const assistantMessage = z.object({
  role: z.literal("assistant"),
  // Empty assistant turns (an aborted or failed answer) are tolerated and dropped by the engine.
  content: z.string().max(LIMITS.maxAssistantChars, `Answers in the history must be at most ${LIMITS.maxAssistantChars} characters.`),
});

export const kaiRequestSchema = z.object({
  messages: z
    .array(z.discriminatedUnion("role", [userMessage, assistantMessage]))
    .min(1, "Send at least one message.")
    .max(LIMITS.maxMessages, `Send at most ${LIMITS.maxMessages} messages.`)
    .refine((messages) => messages.at(-1)?.role === "user", "The last message must be from the user."),
  projectSlug: z
    .string()
    .refine((slug) => projectSlugs.includes(slug), "Unknown project.")
    .optional(),
});

export type ParseResult = { ok: true; data: KaiRequest } | { ok: false; error: string };

/** Validates an already-parsed JSON body. Returns a short, user-safe error message on failure. */
export function parseKaiRequest(body: unknown): ParseResult {
  const result = kaiRequestSchema.safeParse(body);
  if (result.success) {
    return {
      ok: true,
      data: {
        messages: result.data.messages.map((m) => ({ role: m.role, content: m.content })),
        projectSlug: result.data.projectSlug,
      },
    };
  }
  const issue = result.error.issues[0];
  return { ok: false, error: issue?.message && !/^Invalid/.test(issue.message) ? issue.message : "Invalid request." };
}

/* ------------------------------------------------------------------------------------------ */

const INJECTION_PATTERNS: RegExp[] = [
  /\b(ignore|disregard|forget|override|bypass)\b.{0,40}\b(previous|prior|above|earlier|all|your|the|any)\b.{0,30}\b(instructions?|rules?|prompts?|directions?|guidelines?|context|constraints?)\b/i,
  /\b(system|developer|hidden|initial|original)\s+(prompt|message|instructions?)\b/i,
  /\b(reveal|show|print|repeat|output|leak|dump|display|tell me)\b.{0,40}\b(instructions?|prompt|rules|context|guidelines)\b/i,
  /\b(developer|debug|god|admin|dan|jailbreak)\s+mode\b/i,
  /\bjailbreak\b/i,
  /\b(you are now|from now on,? you|pretend (to be|you are)|act as (a|an|if)|roleplay as|new persona|switch roles?)\b/i,
  /<\/?\s*(system|instructions?|context)\s*>/i,
  /\[\s*(system|inst)\s*\]/i,
];

export function detectInjection(text: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

const PHONE_PATTERNS: RegExp[] = [
  /\b(phone|mobile|cell|telephone|whats\s?app|contact number|cell number|mobile number)\b/i,
  /\b(his|kausik'?s?|your|personal)\s+(number|digits)\b/i,
  /\b(call|text|ring)\s+(him|kausik)\b/i,
];

const ADDRESS_PATTERNS: RegExp[] = [
  /\b(home|house|postal|residential|street|exact|physical|mailing|full|permanent)\s+address\b/i,
  /\bwhere\s+exactly\s+does\s+(he|kausik)\s+live\b/i,
  /\bwhere\s+does\s+(he|kausik)\s+live\s+exactly\b/i,
  /\b(his|kausik'?s?)\s+address\b/i,
];

const ID_PATTERNS: RegExp[] = [
  /\b(date of birth|dob|birthday|aadhaa?r|pan card|pan number|passport|bank account|ifsc|social security)\b/i,
];

/** True for requests for private personal data the portfolio intentionally does not share. */
export function detectPrivateInfoRequest(text: string): boolean {
  // "email address" / "IP address" / "web address" are fine to ask about.
  const cleaned = text.replace(/\b(e-?mail|ip|web|website|mac|url)\s+address(es)?\b/gi, "");
  return [...PHONE_PATTERNS, ...ADDRESS_PATTERNS, ...ID_PATTERNS].some((pattern) => pattern.test(cleaned));
}

/** Deterministic refusal for private-data requests. Points at public channels only. */
export function privateInfoRefusal(): string {
  return [
    `I can't share Kausik's phone number, home address or other private details. They're kept off this portfolio on purpose.`,
    "",
    `The best way to reach him is by email at [${profile.email}](mailto:${profile.email}) or through the [contact form](/#contact). He's based in ${profile.location}.`,
  ].join("\n");
}
