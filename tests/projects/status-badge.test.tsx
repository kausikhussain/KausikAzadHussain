import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { projects, statusLabels, type FeatureStatus } from "@/content";
import { ProjectStatusPill, StatusBadge } from "@/components/projects/status-badge";

const STATUSES: FeatureStatus[] = ["implemented", "simulated", "prototype", "planned"];
const EXPECTED: Record<FeatureStatus, string> = {
  implemented: "Implemented",
  simulated: "Simulated",
  prototype: "Prototype",
  planned: "Planned",
};

describe("StatusBadge", () => {
  it.each(STATUSES)("renders the exact label and description for %s", (status) => {
    const { container } = render(<StatusBadge status={status} />);
    const badge = container.querySelector(`[data-status="${status}"]`);
    expect(badge).not.toBeNull();
    expect(screen.getByText(EXPECTED[status])).toBeInTheDocument();
    expect(statusLabels[status].label).toBe(EXPECTED[status]);
    // Description is available to assistive tech and as a tooltip.
    expect(badge).toHaveAttribute("title", statusLabels[status].description);
    expect(badge?.textContent).toContain(statusLabels[status].description);
  });

  it("never renders one status with another status's label", () => {
    for (const status of STATUSES) {
      const { container, unmount } = render(<StatusBadge status={status} />);
      const others = STATUSES.filter((s) => s !== status).map((s) => EXPECTED[s]);
      for (const label of others) expect(container.textContent).not.toContain(label);
      unmount();
    }
  });
});

describe("ProjectStatusPill", () => {
  it("shows each project's own status label", () => {
    for (const project of projects) {
      const { unmount } = render(<ProjectStatusPill project={project} />);
      expect(screen.getByText(project.status.label)).toBeInTheDocument();
      unmount();
    }
  });
});
