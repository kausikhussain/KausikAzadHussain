import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Markdown, markdownToPlainText, parseBlocks } from "@/components/kai/markdown";
import { classifyHref } from "@/components/kai/safe-href";

describe("Markdown", () => {
  it("renders bold, italic and inline code", () => {
    const { container } = render(<Markdown content={"CrowdShield **forecasts** risk *ahead* with `ForecastEngine`."} />);
    expect(container.querySelector("strong")).toHaveTextContent("forecasts");
    expect(container.querySelector("em")).toHaveTextContent("ahead");
    expect(container.querySelector("code")).toHaveTextContent("ForecastEngine");
    expect(container.querySelector("p")).toHaveTextContent("CrowdShield forecasts risk ahead with ForecastEngine.");
  });

  it("keeps arithmetic-style asterisks literal", () => {
    const { container } = render(<Markdown content={"2 * 3 * 4"} />);
    expect(container.querySelector("em")).toBeNull();
    expect(container).toHaveTextContent("2 * 3 * 4");
  });

  it("renders unordered and ordered lists and paragraphs", () => {
    const { container } = render(
      <Markdown
        content={[
          "Highlights:",
          "",
          "- **Risk engine** — implemented",
          "- Gemini triage — planned",
          "",
          "1. Ingest telemetry",
          "2. Score zones",
          "",
          "Last line",
        ].join("\n")}
      />,
    );
    const ul = container.querySelector("ul");
    const ol = container.querySelector("ol");
    expect(ul?.querySelectorAll("li")).toHaveLength(2);
    expect(ul?.querySelector("strong")).toHaveTextContent("Risk engine");
    expect(ol?.querySelectorAll("li")).toHaveLength(2);
    expect(container.querySelectorAll("p")).toHaveLength(2);
  });

  it("renders single line breaks inside a paragraph", () => {
    const { container } = render(<Markdown content={"line one\nline two"} />);
    expect(container.querySelectorAll("p")).toHaveLength(1);
    expect(container.querySelector("br")).not.toBeNull();
  });

  it("renders internal links as same-tab links and https links in a new tab", () => {
    render(
      <Markdown content={"See [the case study](/projects/crowdshield) and [the repo](https://github.com/kausikhussain/Victus)."} />,
    );
    const internal = screen.getByRole("link", { name: "the case study" });
    expect(internal).toHaveAttribute("href", "/projects/crowdshield");
    expect(internal).not.toHaveAttribute("target");

    const external = screen.getByRole("link", { name: /the repo/ });
    expect(external).toHaveAttribute("href", "https://github.com/kausikhussain/Victus");
    expect(external).toHaveAttribute("target", "_blank");
    expect(external).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("allows mailto: links", () => {
    render(<Markdown content={"[Email him](mailto:someone@example.com)"} />);
    expect(screen.getByRole("link", { name: "Email him" })).toHaveAttribute("href", "mailto:someone@example.com");
  });

  it("does NOT render javascript:, data:, http: or protocol-relative links as anchors", () => {
    const { container } = render(
      <Markdown
        content={[
          "[click me](javascript:alert(1))",
          "[payload](data:text/html;base64,PHNjcmlwdD4=)",
          "[insecure](http://example.com)",
          "[sneaky](//evil.example)",
          "[backslash](/\\evil.example)",
        ].join("\n\n")}
      />,
    );
    expect(container.querySelector("a")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    expect(container).toHaveTextContent("payload");
    expect(container).toHaveTextContent("insecure");
  });

  it("shows raw HTML as text and never creates elements from it", () => {
    const { container } = render(
      <Markdown content={'<script>alert("x")</script> and <img src=x onerror="alert(1)">'} />,
    );
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container).toHaveTextContent('<script>alert("x")</script> and <img src=x onerror="alert(1)">');
  });

  it("renders fenced code verbatim", () => {
    const { container } = render(<Markdown content={"```ts\nconst a = **b**;\n```"} />);
    expect(container.querySelector("pre code")).toHaveTextContent("const a = **b**;");
    expect(container.querySelector("strong")).toBeNull();
  });

  it("appends trailing content (the streaming caret) to the last block", () => {
    const { container } = render(<Markdown content={"- one\n- two"} trailing={<span data-testid="caret" />} />);
    const items = container.querySelectorAll("li");
    expect(items[1].querySelector("[data-testid=caret]")).not.toBeNull();
  });
});

describe("helpers", () => {
  it("classifyHref allow-lists internal, https and mailto only", () => {
    expect(classifyHref("/projects/victus")?.kind).toBe("internal");
    expect(classifyHref("/#contact")?.kind).toBe("internal");
    expect(classifyHref("https://github.com/kausikhussain")?.kind).toBe("external");
    expect(classifyHref("mailto:a@b.co")?.kind).toBe("mailto");
    for (const bad of ["javascript:alert(1)", "JavaScript:alert(1)", "data:text/html,x", "http://x.com", "//x.com", "/\\x.com", "vbscript:x", "ftp://x", " ", "mailto:javascript:alert(1)"]) {
      expect(classifyHref(bad), bad).toBeNull();
    }
  });

  it("parseBlocks treats an unclosed fence (mid-stream) as code to the end", () => {
    expect(parseBlocks("intro\n```\npartial")).toEqual([
      { type: "p", lines: ["intro"] },
      { type: "code", text: "partial", lang: "" },
    ]);
  });

  it("markdownToPlainText strips syntax for announcements", () => {
    expect(markdownToPlainText("**Victus** is a *prototype*.\n- See [case study](/projects/victus)")).toBe(
      "Victus is a prototype. See case study",
    );
  });
});
