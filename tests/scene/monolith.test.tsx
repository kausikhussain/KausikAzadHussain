import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { SCENE_STATES, SECTION_IDS, adaptForCompact, sectionBlend } from "@/components/scene/choreography";
import { generateMonolith } from "@/components/scene/monolith-geometry";
import { StaticMonolith } from "@/components/scene/static-monolith";

describe("Monolith geometry", () => {
  it("is deterministic (server and client draw the same structure)", () => {
    const a = generateMonolith("wide");
    const b = generateMonolith("wide");
    expect(a.struts).toEqual(b.struts);
    expect(a.cells).toEqual(b.cells);
    expect(Array.from(a.particles)).toEqual(Array.from(b.particles));
  });

  it("gives compact screens a lighter level of detail", () => {
    const wide = generateMonolith("wide");
    const narrow = generateMonolith("narrow");
    expect(narrow.cells.length).toBeLessThan(wide.cells.length);
    expect(narrow.particleSeeds.length).toBeLessThan(wide.particleSeeds.length);
    expect(narrow.filaments.length).toBeLessThan(wide.filaments.length);
    expect(wide.struts.length).toBeGreaterThan(250);
  });
});

describe("Scene choreography", () => {
  it("has a state for every home section, in page order", () => {
    for (const id of SECTION_IDS) expect(SCENE_STATES[id]).toBeDefined();
    expect(SECTION_IDS[0]).toBe("hero");
    expect(SECTION_IDS[SECTION_IDS.length - 1]).toBe("contact");
  });

  it("dollies into the structure for About and converges for Contact", () => {
    expect(SCENE_STATES.about.dist).toBeLessThan(SCENE_STATES.hero.dist / 2);
    expect(SCENE_STATES.research.grid).toBe(1);
    expect(SCENE_STATES.contact.converge).toBe(1);
    expect(SCENE_STATES.expertise.exposure).toBeLessThan(0.3);
  });

  it("centres the sculpture on compact screens", () => {
    expect(adaptForCompact(SCENE_STATES.hero).frameX).toBe(0);
  });

  it("holds each section before blending to the next", () => {
    expect(sectionBlend([0, 1000, 2000], 1100)).toEqual({ index: 1, next: 2, t: 0 });
    expect(sectionBlend([0, 1000, 2000], 1999).t).toBeGreaterThan(0.99);
    expect(sectionBlend([0, 1000], 5000)).toEqual({ index: 1, next: 1, t: 0 });
  });
});

describe("StaticMonolith", () => {
  it("server-renders both layouts, decorative and stable", () => {
    const a = renderToStaticMarkup(<StaticMonolith variant="home" />);
    const b = renderToStaticMarkup(<StaticMonolith variant="home" />);
    expect(a).toBe(b);
    expect(a.match(/<svg/g)).toHaveLength(2);
    expect(a).toContain('aria-hidden="true"');
  });
});
