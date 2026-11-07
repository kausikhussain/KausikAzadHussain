import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { profile } from "@/content";
import { ContactForm } from "@/components/contact/contact-form";

afterEach(() => {
  vi.unstubAllGlobals();
});

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/^name/i), "Ada Lovelace");
  await user.type(screen.getByLabelText(/^email/i), "ada@example.com");
  await user.type(screen.getByLabelText(/^message/i), "I'd like to talk about an applied AI role.");
}

describe("ContactForm", () => {
  it("shows inline field errors and a focused summary on empty submit", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<ContactForm />);

    await user.click(screen.getByRole("button", { name: /send message/i }));

    const name = screen.getByLabelText(/^name/i);
    const email = screen.getByLabelText(/^email/i);
    const message = screen.getByLabelText(/^message/i);
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(message).toHaveAttribute("aria-invalid", "true");
    // Subject is optional, so an empty one is fine.
    expect(screen.getByLabelText(/^subject/i)).toHaveAttribute("aria-invalid", "false");

    // Errors are wired to their fields.
    const describedBy = name.getAttribute("aria-describedby") ?? "";
    expect(document.getElementById(describedBy.split(" ")[0])).toHaveTextContent(/name/i);

    const summary = screen.getByRole("alert");
    expect(summary).toHaveTextContent(/3 fields need attention/i);
    await waitFor(() => expect(summary).toHaveFocus());
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("clears a field error as soon as the value becomes valid", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const user = userEvent.setup();
    render(<ContactForm />);
    await user.click(screen.getByRole("button", { name: /send message/i }));
    const name = screen.getByLabelText(/^name/i);
    expect(name).toHaveAttribute("aria-invalid", "true");
    await user.type(name, "Ada");
    expect(name).toHaveAttribute("aria-invalid", "false");
  });

  it("offers a mailto: fallback instead of a fake success when delivery isn't configured (503)", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ error: "not_configured" }), { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<ContactForm />);

    await fillValid(user);
    await user.click(screen.getByRole("button", { name: /send message/i }));

    const link = await screen.findByRole("link", { name: profile.email });
    expect(link.getAttribute("href")).toMatch(new RegExp(`^mailto:${profile.email.replace(/[.]/g, "\\.")}\\?`));
    expect(decodeURIComponent(link.getAttribute("href") ?? "")).toContain("applied AI role");
    expect(screen.getByRole("alert")).toHaveTextContent(/nothing was sent/i);
    expect(screen.queryByText(/message sent/i)).not.toBeInTheDocument();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/contact");
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(body).toMatchObject({ name: "Ada Lovelace", email: "ada@example.com", website: "" });
    expect(typeof body.startedAt).toBe("number");
    expect(typeof body.submittedAt).toBe("number");
  });

  it("shows the success panel with the reply address on 200", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 })));
    const user = userEvent.setup();
    render(<ContactForm />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: /send message/i }));
    const status = await screen.findByText(/I'll reply to/i);
    expect(status).toHaveTextContent("ada@example.com");
  });

  it("shows a retry action on network failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    const user = userEvent.setup();
    render(<ContactForm />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: /send message/i }));
    expect(await screen.findByRole("button", { name: /try again/i })).toBeInTheDocument();
    expect(screen.getByText(/couldn't reach the server/i)).toBeInTheDocument();
  });
});
