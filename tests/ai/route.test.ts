// Runs in the default jsdom environment: tests/setup.ts touches window, so the node environment cannot load it.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/kai/route";
import { resetKaiRateLimits } from "@/ai/rate-limits";

function post(body: unknown, { ip = "203.0.113.7", raw }: { ip?: string; raw?: string } = {}) {
  return new Request("http://localhost/api/kai", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: raw ?? JSON.stringify(body),
  });
}

const valid = { messages: [{ role: "user", content: "Hi" }] };

beforeEach(() => {
  resetKaiRateLimits();
  vi.stubEnv("GEMINI_API_KEY", "");
  vi.stubEnv("OPENAI_API_KEY", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/kai", () => {
  it("streams NDJSON meta → delta → done for a valid request", async () => {
    const res = await POST(post(valid));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/x-ndjson; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");

    const lines = (await res.text()).split("\n").filter(Boolean).map((l) => JSON.parse(l));
    expect(lines[0]).toMatchObject({ type: "meta", mode: "fallback" });
    expect(lines.slice(1, -1).every((l) => l.type === "delta")).toBe(true);
    expect(lines.at(-1)).toEqual({ type: "done" });
  });

  it("returns 400 for invalid requests", async () => {
    for (const body of [{}, { messages: [] }, { messages: [{ role: "assistant", content: "x" }] }, { messages: [{ role: "user", content: "a".repeat(1001) }] }]) {
      const res = await POST(post(body));
      expect(res.status).toBe(400);
      expect(typeof (await res.json()).error).toBe("string");
    }
    const notJson = await POST(post(null, { raw: "{nope" }));
    expect(notJson.status).toBe(400);
  });

  it("rejects bodies over 16 KB", async () => {
    const res = await POST(post(null, { raw: JSON.stringify({ messages: [{ role: "user", content: "x".repeat(17_000) }] }) }));
    expect(res.status).toBe(413);
  });

  it("rate limits bursts with 429 and Retry-After", async () => {
    for (let i = 0; i < 6; i++) {
      const res = await POST(post({ messages: [{ role: "user", content: "what is his salary" }] }));
      expect(res.status).toBe(200);
      await res.text();
    }
    const limited = await POST(post(valid));
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    expect((await limited.json()).error).toMatch(/Too many/);

    // Other clients are unaffected.
    const other = await POST(post(valid, { ip: "198.51.100.1" }));
    expect(other.status).toBe(200);
    await other.text();
  });
});
