import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";

// Browser-only shims. Server tests opt into `// @vitest-environment node`,
// where `window` does not exist — guard everything DOM-related.
if (typeof window !== "undefined") {
  const { cleanup } = await import("@testing-library/react");
  afterEach(() => cleanup());

  // jsdom lacks these browser APIs used by motion / capability detection.
  if (!window.matchMedia) {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  }

  class IO {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  const w = window as unknown as Record<string, unknown>;
  w.IntersectionObserver = w.IntersectionObserver ?? IO;
  w.ResizeObserver = w.ResizeObserver ?? IO;
  Element.prototype.scrollIntoView = Element.prototype.scrollIntoView ?? vi.fn();
}
