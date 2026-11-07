// Runs in the default jsdom environment: tests/setup.ts touches window, so the node environment cannot load it.
import { afterEach, describe, expect, it } from "vitest";
import { analyzeQuery, buildRetrievalQuery, detectProjects, retrieve, resetRetrievalCaches, stem, tokenize } from "@/ai/retrieval";
import type { LLMProvider } from "@/ai/providers/types";

const slugsOf = (chunks: { chunk: { projectSlug?: string } }[]) => chunks.map((c) => c.chunk.projectSlug);

describe("tokenizer", () => {
  it("lowercases, strips stopwords and stems consistently", () => {
    expect(tokenize("How does the Routing work?")).toEqual(["rout", "work"]);
    expect(stem("routes")).toBe(stem("routing"));
    expect(stem("predictions")).toBe(stem("predict"));
    expect(tokenize("DI-UGMT")).toEqual(["di", "ugmt", "diugmt"]);
  });

  it("detects project aliases", () => {
    expect(detectProjects("tell me about crowd shield")).toEqual(["crowdshield"]);
    expect(detectProjects("Jan Sehat vs the Uber clone")).toEqual(["jansehat", "uber-clone"]);
    expect(detectProjects("what is pravaah lms")).toEqual(["e-learning-platform"]);
    expect(detectProjects("explain the mean teacher paper")).toEqual(["di-ugmt"]);
    expect(detectProjects("rideflow")).toEqual(["uber-clone"]);
  });
});

describe("retrieve (lexical)", () => {
  afterEach(() => resetRetrievalCaches());

  it("ranks a crowdshield chunk first for a risk question", async () => {
    const { chunks } = await retrieve("how does crowdshield predict risk");
    expect(chunks[0].chunk.projectSlug).toBe("crowdshield");
  });

  it("puts the contact chunk in the top 2 for a contact question", async () => {
    const { chunks } = await retrieve("how can I contact him");
    expect(chunks.slice(0, 2).map((c) => c.chunk.kind)).toContain("contact");
  });

  it("retrieves both projects for a comparison", async () => {
    const { chunks, analysis } = await retrieve("compare jansehat and victus");
    expect(analysis.comparison).toBe(true);
    const top = slugsOf(chunks.slice(0, 6));
    expect(top).toContain("jansehat");
    expect(top).toContain("victus");
  });

  it("handles 'X vs Y' comparisons", async () => {
    const { chunks } = await retrieve("CrowdShield vs DI-UGMT");
    const top = slugsOf(chunks.slice(0, 6));
    expect(top).toContain("crowdshield");
    expect(top).toContain("di-ugmt");
  });

  it("resolves a follow-up question to the previous project", async () => {
    const messages = [
      { role: "user" as const, content: "What did Kausik build in Victus?" },
      { role: "assistant" as const, content: "He built the dashboardâ€¦" },
      { role: "user" as const, content: "what stack did it use" },
    ];
    expect(buildRetrievalQuery(messages).previous).toBe("What did Kausik build in Victus?");
    const { chunks } = await retrieve(messages);
    expect(chunks[0].chunk.projectSlug).toBe("victus");
    expect(chunks.slice(0, 3).some((c) => c.chunk.id === "project:victus:stack")).toBe(true);
  });

  it("does not drag the previous project into an unrelated global question", () => {
    const analysis = analyzeQuery({ current: "Which hackathons has he been part of?", previous: "Explain CrowdShield's risk engine" });
    expect(analysis.projects).toEqual([]);
    expect(analysis.intents.has("achievements")).toBe(true);
  });

  it("boosts the scoped project", async () => {
    const { chunks } = await retrieve("what are the main challenges?", { projectSlug: "tripsync" });
    expect(chunks[0].chunk.projectSlug).toBe("tripsync");
  });

  it("returns k results by default", async () => {
    const { chunks } = await retrieve("projects built with Next.js and Socket.IO");
    expect(chunks.length).toBe(8);
  });
});

describe("retrieve (dense)", () => {
  afterEach(() => resetRetrievalCaches());

  const fakeProvider = (embed: LLMProvider["embed"]): LLMProvider => ({
    name: "gemini",
    model: "test",
    embedModel: "test-embed",
    async *streamChat() {},
    embed,
  });

  it("falls back to lexical ranking when embeddings fail", async () => {
    const provider = fakeProvider(async () => {
      throw new Error("boom");
    });
    const result = await retrieve("how does crowdshield predict risk", { provider });
    expect(result.dense).toBe(false);
    expect(result.chunks[0].chunk.projectSlug).toBe("crowdshield");
  });

  it("fuses dense rankings when embeddings work", async () => {
    // Deterministic toy embedding: a vector of keyword hits.
    const words = ["crowd", "risk", "victus", "contact", "research"];
    const provider = fakeProvider(async (texts) =>
      texts.map((t) => words.map((w) => (t.toLowerCase().includes(w) ? 1 : 0) + 0.01)),
    );
    const result = await retrieve("how does crowdshield predict risk", { provider });
    expect(result.dense).toBe(true);
    expect(result.chunks[0].chunk.projectSlug).toBe("crowdshield");
  });
});
