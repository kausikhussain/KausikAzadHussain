import { describe, expect, it } from "vitest";
import { GET } from "@/app/resume/pdf/route";
import { getResumeData, pdfSafe } from "@/lib/resume-pdf";

/**
 * Matches Indian mobile numbers in common notations (+91 98xxxxxxxx, 98xxx xxxxx, 98xxxxxxxx).
 * The test checks for *any* phone number rather than embedding the owner's real one in the repo.
 */
const PHONE = /(?:\+?91[\s-]?)?(?<!\d)[6-9]\d{4}[\s-]?\d{5}(?!\d)/;

describe("résumé data", () => {
  it("never contains a phone number", () => {
    const data = getResumeData();
    expect(JSON.stringify(data)).not.toMatch(PHONE);
    expect(Object.keys(data)).not.toContain("phone");
  });

  it("includes contact links, featured projects and only core/working skills", () => {
    const data = getResumeData();
    expect(data.email).toMatch(/@/);
    expect(data.links.map((l) => l.label)).toEqual(["Portfolio", "GitHub", "LinkedIn", "LeetCode"]);
    expect(data.featured.length).toBeGreaterThan(0);
    for (const p of data.featured) expect(["Solo", "Team"]).toContain(p.team);
    expect(data.skills.flatMap((g) => g.items)).not.toContain("FastAPI"); // listed as "familiar"
  });

  it("maps characters the built-in PDF fonts can't draw", () => {
    expect(pdfSafe("Signal → System ≤ 3")).toBe("Signal -> System <= 3");
    expect(pdfSafe("Résumé — “quoted” · 2026")).toBe("Résumé — “quoted” · 2026");
  });
});

describe("GET /resume/pdf", () => {
  it("returns a PDF attachment without a phone number", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toBe('attachment; filename="SK-Kausik-Hussain-Resume.pdf"');
    expect(res.headers.get("cache-control")).toMatch(/s-maxage=\d+/);

    const bytes = Buffer.from(await res.arrayBuffer());
    expect(bytes.subarray(0, 4).toString("latin1")).toBe("%PDF");
    // Page content streams are compressed, so this only catches uncompressed text (e.g. metadata);
    // the data-level test above is the real guarantee.
    // Strip binary stream bodies and the zero-padded xref offset table first: both can produce
    // digit runs that look like phone numbers by coincidence.
    const plain = bytes
      .toString("latin1")
      .replace(/stream\r?\n[\s\S]*?endstream/g, "")
      .replace(/xref[\s\S]*?trailer/g, "");
    expect(plain).not.toMatch(PHONE);
  }, 30_000);
});
