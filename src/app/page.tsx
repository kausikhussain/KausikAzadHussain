import type { Metadata } from "next";
import { siteConfig } from "@/content";
import { Hero } from "@/components/sections/hero";
import { About } from "@/components/sections/about";
import { Expertise } from "@/components/sections/expertise";
import { FeaturedProjects } from "@/components/sections/featured-projects";
import { Lab } from "@/components/sections/lab";
import { Research } from "@/components/sections/research";
import { GithubActivity } from "@/components/sections/github-activity";
import { Achievements } from "@/components/sections/achievements";
import { Journey } from "@/components/sections/journey";
import { KaiSection } from "@/components/sections/kai-section";
import { ContactSection } from "@/components/sections/contact";

export const metadata: Metadata = {
  title: { absolute: siteConfig.title },
  description: siteConfig.description,
  alternates: { canonical: "/" },
};

/**
 * Home: one continuous narrative over the fixed 3D lattice.
 * Hero → About → Expertise → Featured Projects → Lab → Research → Open source →
 * Achievements → Journey → KAI → Contact.
 * `<main id="main">` is provided by the root layout.
 */
export default function HomePage() {
  return (
    <>
      <Hero />
      <About />
      <Expertise />
      <FeaturedProjects />
      <Lab />
      <Research />
      <GithubActivity />
      <Achievements />
      <Journey />
      <KaiSection />
      <ContactSection />
    </>
  );
}
