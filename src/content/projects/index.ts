import type { FeatureStatus, Project, ProjectCategory } from "../types";
import { crowdshield } from "./crowdshield";
import { jansehat } from "./jansehat";
import { victus } from "./victus";
import { diUgmt } from "./di-ugmt";
import { tripsync } from "./tripsync";
import { uberClone } from "./uber-clone";
import { eLearningPlatform } from "./e-learning-platform";
import { zamZamTraders } from "./zam-zam-traders";
import { schoolWebsite } from "./school-website";
import { devdocsAi } from "./devdocs-ai";
import { variomex } from "./variomex";

export const projects: Project[] = [
  crowdshield,
  jansehat,
  victus,
  diUgmt,
  tripsync,
  uberClone,
  eLearningPlatform,
  zamZamTraders,
  schoolWebsite,
  devdocsAi,
  variomex,
].sort((a, b) => a.order - b.order);

export const projectSlugs = projects.map((p) => p.slug);

export const featuredProjects = projects.filter((p) => p.featured);

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}

export const categoryLabels: Record<ProjectCategory, string> = {
  ai: "AI",
  systems: "Systems",
  web: "Web",
  mobile: "Mobile",
  research: "Research",
  realtime: "Real-time",
  freelance: "Freelance",
};

export const statusLabels: Record<FeatureStatus, { label: string; description: string }> = {
  implemented: { label: "Implemented", description: "Working code exists in the linked repository." },
  simulated: { label: "Simulated", description: "Works end-to-end, but on synthetic, scripted or mocked data." },
  prototype: { label: "Prototype", description: "Partially built, demo-grade." },
  planned: { label: "Planned", description: "On the roadmap. Not built yet." },
};
