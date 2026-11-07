/**
 * Public entry point for all site content.
 * Import from "@/content" everywhere — never hard-code facts in components.
 */
export * from "./types";
export { profile } from "./profile";
export { skillClusters, skillDomains } from "./skills";
export { projectMedia, siteArtwork, type MediaAsset, type ProjectMedia } from "./media";
export { siteConfig, navItems, kaiCopy, type NavItem } from "./site";
export { projects, getProject, featuredProjects, projectSlugs, categoryLabels, statusLabels } from "./projects";
