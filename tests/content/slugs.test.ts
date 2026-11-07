import { describe, expect, it } from "vitest";
import { KNOWN_PROJECT_SLUGS } from "@/content/slugs";
import { projectSlugs } from "@/content";

describe("proxy slug list", () => {
  it("matches the project content exactly", () => {
    expect([...KNOWN_PROJECT_SLUGS].sort()).toEqual([...projectSlugs].sort());
  });
});
