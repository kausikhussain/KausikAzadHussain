import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/contact/route";

let ipCounter = 0;
/** Each test gets its own client key so the module-level rate limiter doesn't leak between tests. */
function nextIp() {
  ipCounter += 1;
  return `203.0.113.${ipCounter}`;
}

function humanBody(overrides: Record<string, unknown> = {}) {
  const now = Date.now();
  return {
    name: "Ada Lovelace",
    email: "ada@example.com",
    subject: "Hello",
    message: "I'd like to talk about a role on our applied AI team.",
    website: "",
    startedAt: now - 15_000,
    submittedAt: now,
    ...overrides,
  };
}

function post(body: unknown, ip = nextIp()) {
  return POST(
    new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

const fetchMock = vi.fn(async () => new Response(JSON.stringify({ id: "email_123" }), { status: 200 }));

function configure() {
  vi.stubEnv("RESEND_API_KEY", "re_test_key");
  vi.stubEnv("CONTACT_TO_EMAIL", "inbox@example.com");
  vi.stubEnv("CONTACT_FROM_EMAIL", "Portfolio <hello@example.com>");
}

beforeEach(() => {
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("CONTACT_TO_EMAIL", "");
  vi.stubEnv("CONTACT_FROM_EMAIL", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("POST /api/contact", () => {
  it("returns 503 not_configured when delivery env is missing", async () => {
    const res = await post(humanBody());
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "not_configured" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("answers a filled honeypot with a silent 200 and sends nothing", async () => {
    configure();
    const res = await post(humanBody({ website: "https://spam.example" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("answers a too-fast submission with a silent 200 and sends nothing", async () => {
    configure();
    const now = Date.now();
    const res = await post(humanBody({ startedAt: now - 500, submittedAt: now }));
    expect(res.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("treats a missing time-trap timestamp as automated", async () => {
    configure();
    const res = await post(humanBody({ startedAt: undefined }));
    expect(res.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 400 with field errors for invalid input", async () => {
    configure();
    const res = await post(humanBody({ email: "nope", message: "short" }));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string; fieldErrors: Record<string, string> };
    expect(body.error).toBe("invalid");
    expect(Object.keys(body.fieldErrors).sort()).toEqual(["email", "message"]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 400 for a body that isn't JSON", async () => {
    const res = await post("not json");
    expect(res.status).toBe(400);
  });

  it("delivers a valid message through Resend with reply_to set to the visitor", async () => {
    configure();
    const res = await post(humanBody());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer re_test_key");
    const payload = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(payload.reply_to).toBe("ada@example.com");
    expect(payload.from).toBe("Portfolio <hello@example.com>");
    expect(payload.to).toEqual(["inbox@example.com"]);
    expect(payload.text).toContain("I'd like to talk about a role");
    expect(payload).not.toHaveProperty("html");
  });

  it("returns 502 when Resend rejects the message", async () => {
    configure();
    fetchMock.mockImplementationOnce(async () => new Response("{}", { status: 422 }));
    const res = await post(humanBody());
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: "delivery_failed" });
  });

  it("rate-limits to 5 messages per hour per client with Retry-After", async () => {
    configure();
    const ip = nextIp();
    for (let i = 0; i < 5; i += 1) {
      const ok = await post(humanBody(), ip);
      expect(ok.status).toBe(200);
    }
    const limited = await post(humanBody(), ip);
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect(await limited.json()).toEqual({ error: "rate_limited" });
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });
});
