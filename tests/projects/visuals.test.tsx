import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ProjectVisual as ProjectVisualKind } from "@/content/types";
import { ProjectVisual } from "@/components/projects/visuals";

// By default the visuals render their static reduced-motion frame (tests/setup.ts makes
// matchMedia report `prefers-reduced-motion: reduce`). The "animated" suite flips these
// switches to run the timelines as if on screen with motion allowed.
const motionEnv = vi.hoisted(() => ({ reduce: true, inView: false }));
vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  return {
    ...actual,
    useReducedMotion: () => motionEnv.reduce,
    useInView: () => motionEnv.inView,
  };
});
// Components use the hydration-safe hook; drive it from the same switch.
vi.mock("@/lib/hooks/use-reduced-motion", () => ({
  useReducedMotion: () => motionEnv.reduce,
}));

const ALL: ProjectVisualKind[] = [
  "crowd-map",
  "distributed-nodes",
  "telemed-flow",
  "research-figure",
  "realtime-sync",
  "ride-dispatch",
  "lms-roles",
  "storefront",
  "site-sections",
  "rag-pipeline",
  "consent-ledger",
];

/** Visuals that offer controls when interactive, and a control each one must expose. */
const CONTROLS: Partial<Record<ProjectVisualKind, RegExp>> = {
  "crowd-map": /^Ram Ghat: .*contributing factors/i,
  "distributed-nodes": /^Disconnect worker 1$/i,
  "telemed-flow": /^Show the interface in Hindi$/i,
  "realtime-sync": /^Passport packed$/i,
  "ride-dispatch": /^Replay dispatch$/i,
  "lms-roles": /^Sign in as Faculty$/i,
  "rag-pipeline": /^Replay retrieval for: How do I rotate the API key\?$/i,
  "consent-ledger": /^Approve the researcher's access request$/i,
};

function root(container: HTMLElement) {
  const el = container.firstElementChild as HTMLElement | null;
  if (!el) throw new Error("visual did not render");
  return el;
}

describe("ProjectVisual", () => {
  it.each(ALL)("%s renders a labelled, illustrative figure", (visual) => {
    const { container } = render(<ProjectVisual visual={visual} accent="#4cc9ff" />);
    const el = root(container);
    const role = el.getAttribute("role");
    expect(role === "img" || role === "group").toBe(true);
    const name = el.getAttribute("aria-label") ?? "";
    expect(name.length).toBeGreaterThan(60);
    expect(name).toMatch(/illustrative/i);
    // Reachable by role + accessible name.
    expect(screen.getByRole(role as "img" | "group", { name })).toBe(el);
    // Visible corner tag and a well-formed drawing.
    expect(within(el).getByText("Illustrative")).toBeInTheDocument();
    const svg = el.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg!.getAttribute("aria-hidden")).toBe("true");
    expect(el.innerHTML).not.toMatch(/NaN|undefined/);
  });

  it.each(ALL)("%s is a static image with no controls when interactive={false}", (visual) => {
    const { container } = render(<ProjectVisual visual={visual} accent="#ff9a5c" interactive={false} />);
    const el = root(container);
    expect(el).toHaveAttribute("role", "img");
    expect(el.querySelectorAll("button, a, [tabindex]")).toHaveLength(0);
    expect(screen.getByRole("img", { name: /illustrative/i })).toBe(el);
  });

  it.each(Object.entries(CONTROLS))("%s exposes real, labelled buttons when interactive", (visual, control) => {
    render(<ProjectVisual visual={visual as ProjectVisualKind} accent="#3ddc97" />);
    const group = screen.getByRole("group", { name: /illustrative/i });
    expect(within(group).getByRole("button", { name: control })).toBeInTheDocument();
  });

  it("never nests controls inside a link, even if the caller forgets interactive={false}", () => {
    const { container } = render(
      <a href="https://example.com/projects/victus">
        <ProjectVisual visual="distributed-nodes" accent="#4cc9ff" />
      </a>,
    );
    expect(container.querySelectorAll("a button")).toHaveLength(0);
    expect(screen.getByRole("img", { name: /illustrative/i })).toBeInTheDocument();
  });

  it("hides its own tag when the frame already shows one", () => {
    render(<ProjectVisual visual="storefront" accent="#d9a86c" tag={false} interactive={false} />);
    expect(screen.queryByText("Illustrative")).toBeNull();
  });

  it("labels honesty chips on simulated systems", () => {
    render(<ProjectVisual visual="crowd-map" accent="#ff9a5c" interactive={false} />);
    expect(screen.getByText("Simulated telemetry")).toBeInTheDocument();
  });
});

describe("interactions", () => {
  it("distributed-nodes: disconnecting a worker switches the step to the timeout path", () => {
    render(<ProjectVisual visual="distributed-nodes" accent="#4cc9ff" />);
    fireEvent.click(screen.getByRole("button", { name: "Disconnect worker 1" }));
    const reconnect = screen.getByRole("button", { name: "Reconnect worker 1" });
    expect(reconnect).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/disconnected\. each step now closes on the 5 second timeout/i)).toBeInTheDocument();
    fireEvent.click(reconnect);
    expect(screen.getByRole("button", { name: "Disconnect worker 1" })).toHaveAttribute("aria-pressed", "false");
  });

  it("telemed-flow: the language toggle re-labels the interface", () => {
    render(<ProjectVisual visual="telemed-flow" accent="#3ddc97" />);
    fireEvent.click(screen.getByRole("button", { name: "Show the interface in Punjabi" }));
    expect(screen.getByRole("button", { name: "Show the interface in Punjabi" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("ਆਪਣੀ ਭੂਮਿਕਾ ਚੁਣੋ")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show the interface in English" }));
    expect(screen.getByText("Choose your role")).toBeInTheDocument();
  });

  it("realtime-sync: toggling an item on your screen syncs it", () => {
    render(<ProjectVisual visual="realtime-sync" accent="#f5b84b" />);
    const charger = screen.getByRole("button", { name: "Phone charger packed" });
    expect(charger).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(charger);
    expect(screen.getByRole("button", { name: "Phone charger packed" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/synced to every traveller/i)).toBeInTheDocument();
  });

  it("lms-roles: choosing a role routes the token to that dashboard", () => {
    render(<ProjectVisual visual="lms-roles" accent="#7aa2ff" />);
    fireEvent.click(screen.getByRole("button", { name: "Sign in as Admin" }));
    expect(screen.getByRole("button", { name: "Sign in as Admin" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/routed to \/admin/i)).toBeInTheDocument();
  });

  it("rag-pipeline: picking a sample question replays retrieval with validated citations", () => {
    render(<ProjectVisual visual="rag-pipeline" accent="#5eead4" />);
    const q = screen.getByRole("button", { name: "Replay retrieval for: Which ports does the stack use?" });
    fireEvent.click(q);
    expect(q).toHaveAttribute("aria-pressed", "true");
    // Reduced-motion still shows the citation step; offline provider is labelled simulated.
    expect(screen.getAllByText("md·p1·c0").length).toBeGreaterThan(0);
    expect(screen.getByText(/simulated · extractive quote/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Replay retrieval for: How do I rotate the API key?" }));
    expect(screen.getByText(/not retrieved/i)).toBeInTheDocument();
  });

  it("consent-ledger: approve / reject drive the request and append to the audit log", () => {
    render(<ProjectVisual visual="consent-ledger" accent="#f0abfc" />);
    const group = screen.getByRole("group", { name: /illustrative/i });
    // Planned layers are clearly labelled as not built.
    expect(within(group).getByText(/planned · not built/i)).toBeInTheDocument();
    expect(within(group).getByText("ZK variant proof")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reject the researcher's access request" }));
    expect(within(group).getByText("Access rejected")).toBeInTheDocument();
    expect(within(group).getAllByText("Rejected").length).toBeGreaterThan(0);
    // Decision taken: buttons are disabled until the next request.
    expect(screen.getByRole("button", { name: "Approve the researcher's access request" })).toBeDisabled();
  });

  it("lms-roles: the course advisor is labelled as keyword matching, not AI", () => {
    render(<ProjectVisual visual="lms-roles" accent="#7aa2ff" interactive={false} />);
    expect(screen.getByText(/keyword matching \(not AI\)/i)).toBeInTheDocument();
  });
});

describe("animated (on screen, motion allowed)", () => {
  beforeEach(() => {
    motionEnv.reduce = false;
    motionEnv.inView = true;
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    motionEnv.reduce = true;
    motionEnv.inView = false;
  });

  it.each(ALL)("%s runs several full loops without breaking", (visual) => {
    const { container } = render(<ProjectVisual visual={visual} accent="#a99bff" />);
    for (let i = 0; i < 40; i++) {
      act(() => {
        vi.advanceTimersByTime(700);
      });
    }
    const el = root(container);
    expect(el.getAttribute("aria-label")).toMatch(/illustrative/i);
    expect(el.innerHTML).not.toMatch(/NaN/);
  });

  it("uses SMIL loops for continuous motion only when motion is allowed", () => {
    const { container } = render(<ProjectVisual visual="crowd-map" accent="#ff9a5c" />);
    expect(container.querySelectorAll("animateMotion").length).toBeGreaterThan(0);
  });

  it("distributed-nodes: the step counter advances in lockstep", () => {
    render(<ProjectVisual visual="distributed-nodes" accent="#4cc9ff" interactive={false} />);
    expect(screen.getByText(/Step 001/)).toBeInTheDocument();
    // gather → average → broadcast (each timer re-arms after React commits).
    for (const ms of [1500, 800, 1200]) {
      act(() => {
        vi.advanceTimersByTime(ms + 10);
      });
    }
    expect(screen.getByText(/Step 002/)).toBeInTheDocument();
  });

  it("pauses when off screen", () => {
    motionEnv.inView = false;
    render(<ProjectVisual visual="distributed-nodes" accent="#4cc9ff" interactive={false} />);
    act(() => {
      vi.advanceTimersByTime(20000);
    });
    expect(screen.getByText(/Step 001/)).toBeInTheDocument();
  });
});

describe("reduced motion", () => {
  it("renders no SMIL loops", () => {
    const { container } = render(<ProjectVisual visual="crowd-map" accent="#ff9a5c" />);
    expect(container.querySelectorAll("animate, animateMotion")).toHaveLength(0);
  });
});
