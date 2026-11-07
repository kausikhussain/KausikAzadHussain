import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getProject, kaiCopy } from "@/content";
import { KaiProvider, useKai } from "@/components/kai/kai-context";
import { KaiRoot } from "@/components/kai/kai-root";
import { AskKaiButton } from "@/components/kai/ask-kai-button";

const OFFLINE_LABEL = "Offline answer · not AI-generated";

function ndjsonResponse(chunks: string[]): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
  return new Response(body, {
    status: 200,
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8" },
  });
}

function Asker({ question }: { question: string }) {
  const { ask } = useKai();
  return (
    <button type="button" onClick={() => ask(question)}>
      external trigger
    </button>
  );
}

function setup(extra?: React.ReactNode) {
  const user = userEvent.setup();
  render(
    <KaiProvider>
      {extra}
      <KaiRoot />
    </KaiProvider>,
  );
  return { user };
}

const launcher = () => screen.getByRole("button", { name: /ask kai, kausik's ai assistant/i });

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("KAI panel", () => {
  it("opens from the launcher with the greeting, suggested questions and focus in the input", async () => {
    const { user } = setup();
    expect(launcher()).toHaveAttribute("aria-expanded", "false");
    await user.click(launcher());

    const dialog = await screen.findByRole("dialog", { name: /kai/i });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(within(dialog).getByText(kaiCopy.greeting)).toBeInTheDocument();
    for (const question of kaiCopy.suggested) {
      expect(within(dialog).getByRole("button", { name: question })).toBeInTheDocument();
    }
    expect(within(dialog).getByRole("textbox", { name: /ask kai a question/i })).toHaveFocus();
    expect(within(dialog).getByText(kaiCopy.disclaimer, { exact: false })).toBeInTheDocument();
  });

  it("closes on Escape and returns focus to the launcher", async () => {
    const { user } = setup();
    await user.click(launcher());
    await screen.findByRole("dialog");

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(launcher()).toHaveFocus();
    expect(launcher()).toHaveAttribute("aria-expanded", "false");
  });

  it("opens with the '/' shortcut", async () => {
    const { user } = setup();
    await user.keyboard("/");
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("streams a fallback answer and labels it as offline / not AI-generated", async () => {
    const fetchMock = vi.fn(async () =>
      ndjsonResponse([
        '{"type":"meta","mode":"fallback","sources":[{"title":"CrowdShield","href":"/projects/crowdshield"}]}\n{"type":"del',
        'ta","text":"CrowdShield **forecasts** crowd risk"}\n{"type":"delta","text":" from simulated telemetry."}\n',
        '\n{"type":"done"}\n',
      ]),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { user } = setup();
    await user.click(launcher());
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Explain CrowdShield's risk engine" }));

    const conversation = await within(dialog).findByRole("list", { name: /conversation with kai/i });
    await waitFor(() =>
      expect(conversation).toHaveTextContent("CrowdShield forecasts crowd risk from simulated telemetry."),
    );
    expect(within(conversation).getByText("forecasts").tagName).toBe("STRONG");
    // Required honesty label, on the answer and in the header.
    expect(within(dialog).getAllByText(OFFLINE_LABEL).length).toBeGreaterThanOrEqual(2);
    expect(within(conversation).getByRole("link", { name: "CrowdShield" })).toHaveAttribute(
      "href",
      "/projects/crowdshield",
    );

    // Request follows the wire protocol.
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/kai");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({
      messages: [{ role: "user", content: "Explain CrowdShield's risk engine" }],
    });

    // Completed answer is announced once and follow-up suggestions appear.
    await waitFor(() =>
      expect(dialog.querySelector('[aria-live="polite"]')).toHaveTextContent(/KAI replied: CrowdShield forecasts/),
    );
    expect(within(dialog).getByText(/ask next/i)).toBeInTheDocument();
  });

  it("shows the rate-limit message with the Retry-After delay and a Retry action on 429", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ error: "Too many requests" }), {
            status: 429,
            headers: { "Content-Type": "application/json", "Retry-After": "12" },
          }),
      ),
    );

    const { user } = setup();
    await user.click(launcher());
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByRole("textbox"), "Who is Kausik?{Enter}");

    const conversation = await within(dialog).findByRole("list", { name: /conversation with kai/i });
    expect(
      await within(conversation).findByText("You're sending messages quickly — try again in 12s."),
    ).toBeInTheDocument();
    expect(within(conversation).getByRole("button", { name: /retry/i })).toBeInTheDocument();
  });

  it("ask() from elsewhere on the page opens the panel and sends immediately", async () => {
    const fetchMock = vi.fn(async () => ndjsonResponse(['{"type":"meta","mode":"llm","provider":"gemini","sources":[]}\n', '{"type":"delta","text":"Hi"}\n{"type":"done"}\n']));
    vi.stubGlobal("fetch", fetchMock);

    const { user } = setup(<Asker question="Who is Kausik?" />);
    await user.click(screen.getByRole("button", { name: "external trigger" }));

    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findAllByText("Grounded · Gemini")).not.toHaveLength(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("AskKaiButton scopes the conversation to its project", async () => {
    const fetchMock = vi.fn(async () => ndjsonResponse(['{"type":"done"}\n']));
    vi.stubGlobal("fetch", fetchMock);
    const project = getProject("victus")!;

    const { user } = setup(<AskKaiButton projectSlug={project.slug} projectTitle={project.title} />);
    await user.click(screen.getByRole("button", { name: /ask kai about this project/i }));

    await screen.findByRole("dialog");
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({
      messages: [{ role: "user", content: project.kaiPrompts[0] }],
      projectSlug: "victus",
    });
  });
});
