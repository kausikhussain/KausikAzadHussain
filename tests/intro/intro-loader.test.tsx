import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { IntroLoader } from "@/components/intro/intro-loader";
import {
  INTRO_DONE_EVENT,
  INTRO_SESSION_KEY,
  resetIntroState,
  setIntroPhase,
  useIntroGate,
  type IntroDoneDetail,
} from "@/components/intro/intro-state";

/*
 * tests/setup.ts reports `prefers-reduced-motion: reduce` for every query. Tests that need the
 * intro to play swap in a motion-friendly matchMedia.
 */
const originalMatchMedia = window.matchMedia;

function allowMotion() {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

/** Collects `intro:done` events for the duration of a test. */
function captureDone() {
  const events: IntroDoneDetail[] = [];
  const onDone = (event: CustomEvent<IntroDoneDetail>) => events.push(event.detail);
  window.addEventListener(INTRO_DONE_EVENT, onDone);
  return { events, stop: () => window.removeEventListener(INTRO_DONE_EVENT, onDone) };
}

beforeEach(() => {
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/");
  resetIntroState();
});

afterEach(() => {
  window.matchMedia = originalMatchMedia;
});

describe("IntroLoader", () => {
  it("does not render under reduced motion, and still announces intro:done", () => {
    const done = captureDone();
    render(<IntroLoader />);
    expect(screen.queryByRole("button", { name: /skip intro/i })).toBeNull();
    expect(document.querySelector("[data-intro-overlay]")).toBeNull();
    expect(done.events).toEqual([{ played: false, skipped: false }]);
    done.stop();
  });

  it("does not render when the session flag is already set", () => {
    allowMotion();
    window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
    render(<IntroLoader />);
    expect(screen.queryByRole("button", { name: /skip intro/i })).toBeNull();
  });

  it("does not render away from the home route or for deep links", () => {
    allowMotion();
    window.history.replaceState(null, "", "/projects");
    const { unmount } = render(<IntroLoader />);
    expect(screen.queryByRole("button", { name: /skip intro/i })).toBeNull();
    unmount();

    resetIntroState();
    window.history.replaceState(null, "", "/#contact");
    render(<IntroLoader />);
    expect(screen.queryByRole("button", { name: /skip intro/i })).toBeNull();
  });

  it("plays on a first visit, marks the session and keeps the decorative layer hidden from AT", () => {
    allowMotion();
    render(<IntroLoader />);
    const skip = screen.getByRole("button", { name: /skip intro/i });
    expect(skip).toBeVisible();
    expect(window.sessionStorage.getItem(INTRO_SESSION_KEY)).toBe("1");
    const overlay = document.querySelector("[data-intro-overlay]");
    expect(overlay).not.toBeNull();
    expect(overlay?.querySelector("svg")?.closest("[aria-hidden='true']")).not.toBeNull();
  });

  it("removes itself when 'Skip intro' is clicked and dispatches intro:done", async () => {
    allowMotion();
    const done = captureDone();
    render(<IntroLoader />);
    fireEvent.click(screen.getByRole("button", { name: /skip intro/i }));
    expect(done.events).toEqual([{ played: true, skipped: true }]);
    await waitFor(() => expect(document.querySelector("[data-intro-overlay]")).toBeNull(), { timeout: 2000 });
    done.stop();
  });

  it("skips on any key", async () => {
    allowMotion();
    const done = captureDone();
    render(<IntroLoader />);
    fireEvent.keyDown(window, { key: "Tab" });
    expect(done.events).toEqual([{ played: true, skipped: true }]);
    await waitFor(() => expect(screen.queryByRole("button", { name: /skip intro/i })).toBeNull(), {
      timeout: 2000,
    });
    done.stop();
  });

  it("finishes on its own within 1.6 s and dispatches intro:done once", async () => {
    vi.useFakeTimers();
    try {
      allowMotion();
      const done = captureDone();
      render(<IntroLoader />);
      expect(done.events).toEqual([]);
      act(() => {
        vi.advanceTimersByTime(1600);
      });
      expect(done.events).toEqual([{ played: true, skipped: false }]);
      expect(document.querySelector("[data-intro-overlay]")).toBeNull();
      done.stop();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("useIntroGate", () => {
  it("opens immediately when no intro plays", () => {
    const { result } = renderHook(() => useIntroGate());
    expect(result.current).toBe(true);
  });

  it("waits for the intro to start revealing the page", () => {
    allowMotion();
    const { result } = renderHook(() => useIntroGate());
    expect(result.current).toBe(false);
    act(() => setIntroPhase("revealing"));
    expect(result.current).toBe(true);
  });

  it("never waits longer than the ceiling, even with no loader mounted", () => {
    vi.useFakeTimers();
    try {
      allowMotion();
      const { result } = renderHook(() => useIntroGate());
      expect(result.current).toBe(false);
      act(() => {
        vi.advanceTimersByTime(1700);
      });
      expect(result.current).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
