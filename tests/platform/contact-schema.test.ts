import { describe, expect, it } from "vitest";
import { CONTACT_LIMITS, contactFieldErrors, contactSchema } from "@/lib/contact-schema";

const valid = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  subject: "Collaboration",
  message: "I'd love to talk about an analytical engine side project.",
};

describe("contactSchema", () => {
  it("accepts a valid message and trims whitespace", () => {
    const result = contactSchema.safeParse({ ...valid, name: "  Ada Lovelace  ", email: " ada@example.com " });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("Ada Lovelace");
      expect(result.data.email).toBe("ada@example.com");
    }
  });

  it("treats subject as optional", () => {
    const { subject: _subject, ...rest } = valid;
    void _subject;
    const result = contactSchema.safeParse(rest);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.subject).toBe("");
  });

  it.each([
    ["name too short", { name: "A" }, "name"],
    ["name too long", { name: "x".repeat(CONTACT_LIMITS.name.max + 1) }, "name"],
    ["whitespace-only name", { name: "     " }, "name"],
    ["missing email", { email: "" }, "email"],
    ["invalid email", { email: "not-an-email" }, "email"],
    ["subject too long", { subject: "s".repeat(CONTACT_LIMITS.subject.max + 1) }, "subject"],
    ["message too short", { message: "Too short." }, "message"],
    ["message too long", { message: "m".repeat(CONTACT_LIMITS.message.max + 1) }, "message"],
  ] as const)("rejects %s", (_label, patch, field) => {
    const result = contactSchema.safeParse({ ...valid, ...patch });
    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = contactFieldErrors(result.error);
      expect(errors[field]).toBeTruthy();
    }
  });

  it("reports one human-readable message per field", () => {
    const result = contactSchema.safeParse({ name: "", email: "", message: "" });
    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = contactFieldErrors(result.error);
      expect(Object.keys(errors).sort()).toEqual(["email", "message", "name"]);
      expect(errors.email).toMatch(/email/i);
    }
  });
});
