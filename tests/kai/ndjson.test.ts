import { describe, expect, it } from "vitest";
import { createNdjsonParser, parseKaiEvent, readKaiStream } from "@/components/kai/use-kai-chat";
import type { KaiEvent } from "@/components/kai/types";

const line = (event: unknown) => `${JSON.stringify(event)}\n`;

function streamOf(chunks: Uint8Array[]): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
}

async function collect(stream: ReadableStream<Uint8Array>): Promise<KaiEvent[]> {
  const events: KaiEvent[] = [];
  for await (const event of readKaiStream(stream)) events.push(event);
  return events;
}

describe("createNdjsonParser", () => {
  it("parses several events delivered in one chunk", () => {
    const parser = createNdjsonParser();
    const events = parser.push(
      line({ type: "meta", mode: "llm", provider: "gemini", sources: [] }) +
        line({ type: "delta", text: "Hello" }) +
        line({ type: "delta", text: " world" }) +
        line({ type: "done" }),
    );
    expect(events).toEqual([
      { type: "meta", mode: "llm", provider: "gemini", sources: [] },
      { type: "delta", text: "Hello" },
      { type: "delta", text: " world" },
      { type: "done" },
    ]);
  });

  it("reassembles an event split across chunk boundaries", () => {
    const parser = createNdjsonParser();
    const raw = line({ type: "delta", text: "CrowdShield forecasts risk" }) + line({ type: "done" });
    const out: KaiEvent[] = [];
    // Feed it one awkward slice at a time.
    for (const slice of [raw.slice(0, 5), raw.slice(5, 23), raw.slice(23, 41), raw.slice(41)]) {
      out.push(...parser.push(slice));
    }
    expect(out).toEqual([{ type: "delta", text: "CrowdShield forecasts risk" }, { type: "done" }]);
  });

  it("holds back an incomplete trailing line until it completes or the stream ends", () => {
    const parser = createNdjsonParser();
    expect(parser.push('{"type":"delta","text":"par')).toEqual([]);
    expect(parser.push('tial"}')).toEqual([]);
    expect(parser.flush()).toEqual([{ type: "delta", text: "partial" }]);
    expect(parser.flush()).toEqual([]);
  });

  it("ignores blank lines, CRLF endings, malformed JSON and unknown event types", () => {
    const parser = createNdjsonParser();
    const events = parser.push(
      "\n\r\n" +
        '{"type":"delta","text":"a"}\r\n' +
        "not json\n" +
        '{"type":"telemetry","value":1}\n' +
        '{"no_type":true}\n' +
        '{"type":"delta","text":42}\n' +
        "   \n" +
        '{"type":"delta","text":"b"}\n',
    );
    expect(events).toEqual([
      { type: "delta", text: "a" },
      { type: "delta", text: "b" },
    ]);
  });

  it("drops unsafe or malformed sources from meta events", () => {
    const event = parseKaiEvent(
      JSON.stringify({
        type: "meta",
        mode: "fallback",
        provider: "something-else",
        sources: [
          { title: "CrowdShield", href: "/projects/crowdshield" },
          { title: "Evil", href: "javascript:alert(1)" },
          { title: "Data", href: "data:text/html,hi" },
          { title: "Repo", href: "https://github.com/kausikhussain/Victus" },
          { title: 42, href: "/x" },
          "nope",
        ],
      }),
    );
    expect(event).toEqual({
      type: "meta",
      mode: "fallback",
      provider: undefined,
      sources: [
        { title: "CrowdShield", href: "/projects/crowdshield" },
        { title: "Repo", href: "https://github.com/kausikhussain/Victus" },
      ],
    });
  });

  it("rejects meta events with an unknown mode and keeps error messages", () => {
    expect(parseKaiEvent('{"type":"meta","mode":"magic","sources":[]}')).toBeNull();
    expect(parseKaiEvent('{"type":"error","message":"provider failed"}')).toEqual({
      type: "error",
      message: "provider failed",
    });
  });
});

describe("readKaiStream", () => {
  it("decodes multi-byte characters split across byte chunks", async () => {
    const bytes = new TextEncoder().encode(
      line({ type: "delta", text: "भाषा ਪੰਜਾਬੀ — ok" }) + line({ type: "done" }),
    );
    // Split inside the first Devanagari character's UTF-8 sequence, then byte-by-byte for a stretch.
    const chunks = [bytes.slice(0, 22), ...Array.from(bytes.slice(22, 40), (b) => Uint8Array.of(b)), bytes.slice(40)];
    await expect(collect(streamOf(chunks))).resolves.toEqual([
      { type: "delta", text: "भाषा ਪੰਜਾਬੀ — ok" },
      { type: "done" },
    ]);
  });

  it("emits a final event that has no trailing newline", async () => {
    const bytes = new TextEncoder().encode(line({ type: "delta", text: "x" }) + JSON.stringify({ type: "done" }));
    await expect(collect(streamOf([bytes]))).resolves.toEqual([{ type: "delta", text: "x" }, { type: "done" }]);
  });
});
