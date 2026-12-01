import type { Project } from "../types";

/**
 * Believers Church Residential School — single-page marketing site (React 18 + Vite + Tailwind 3).
 * Listed by the owner as freelance work. Static front end only; repo by kausikhussain (5 commits).
 * The site's hardcoded statistics are deliberately NOT repeated here (unverified copy).
 * Evidence table: docs/verification/school-website.md
 */
export const schoolWebsite: Project = {
  slug: "school-website",
  title: "Believers Church Residential School — Website",
  tagline: "A single-page school website built from one data module and composable sections.",
  summary:
    "A single-page marketing website for Believers Church Residential School in Brajrajnagar, built with React 18, Vite and Tailwind CSS 3. Section components (hero, vision and mission, features, principal's message, news, a filterable photo gallery with a lightbox, and a footer with a newsletter box) all render from one static data module. It is a front end only, with no backend.",
  categories: ["web", "freelance"],
  featured: false,
  order: 10,
  year: "2026",
  status: { label: "Live", tone: "live" },
  accent: "#7fd4c4",
  visual: "site-sections",
  visualCaption:
    "Illustrative: the page as a stack of independent sections fed by one content module. Not a screenshot of the live site.",

  overview:
    "The site is a Vite + React single-page application. A HomePage component composes a top bar, a sticky navigation bar and a sequence of section components: Hero, Vision & Mission, Features, Stats, Principal's Message, News and Gallery, followed by the Footer. Every piece of copy, link list and image reference is in src/data/constants.js, so the components only handle layout and behaviour. Images are served from public/ and the build is deployed on Vercel.",
  problem:
    "A residential school needs a public front door: who they are, what they value, what is happening on campus and how to get in touch. That front door has to work on the phones most parents will use.",
  whyItMatters:
    "For a small institution, a fast, clear website is often the first impression a family gets. Keeping all content in one data file also means the text can change without touching component code.",
  objectives: [
    "Present the school's identity, vision, mission and values in a clear, scannable layout.",
    "Show campus life through news cards and a photo gallery that can be filtered by category.",
    "Work well on mobile, with a collapsible menu and touch-friendly controls.",
    "Separate content from presentation so updates are edits to data, not to components.",
  ],
  solution:
    "Content is exported as named constants (school info, navigation items, vision and mission, key features, news, notices, quick links, the principal's message and the gallery list) from a single module. Each section component imports only what it renders. The gallery keeps the selected image and the active category in React state, filters the image list by category and opens a full-screen lightbox. Its previous and next controls wrap around at both ends. The footer's newsletter form validates the email address on the client. The project is bundled with Vite, styled with Tailwind 3 through PostCSS and deployed to Vercel.",

  role: {
    title: "Developer (owner-reported freelance build)",
    team: "Solo project: every commit in the repository is by Kausik. The owner lists it as freelance work.",
    contributions: [
      "Built the React 18 + Vite single-page app and its section-component structure.",
      "Moved all site content into one data module consumed by the sections.",
      "Implemented the sticky, mobile-collapsible navigation and the filterable gallery with its lightbox.",
      "Styled the site with Tailwind CSS 3 and resolved the Vercel build issues to deploy it.",
    ],
  },

  stack: [
    { group: "Frontend", items: ["React 18", "Vite", "JavaScript (JSX)", "lucide-react"] },
    { group: "Styling", items: ["Tailwind CSS 3", "PostCSS", "Autoprefixer"] },
    { group: "Hosting", items: ["Vercel"] },
  ],

  features: [
    {
      title: "Section-based single page",
      detail:
        "Hero, Vision & Mission (with core values), a 'Why Students Choose BCRS' features block, Principal's Message, Latest Updates & News, Campus Gallery and Footer, composed in one HomePage.",
      status: "implemented",
    },
    {
      title: "Content in one data module",
      detail:
        "School details, navigation, mission text, features, news, links, the principal's message and gallery entries are all exported from src/data/constants.js.",
      status: "implemented",
    },
    {
      title: "Sticky navigation with mobile menu",
      detail:
        "A sticky top navigation with smooth-scroll buttons and a hamburger menu on small screens. Some labels do not match a section id, so those buttons do not scroll yet.",
      status: "prototype",
    },
    {
      title: "Filterable gallery with lightbox",
      detail:
        "Category tabs (All, Campus, Academics, Sports, Events) filter the grid, and a full-screen lightbox shows the caption and category, with previous and next controls that wrap around.",
      status: "implemented",
    },
    {
      title: "Newsletter sign-up",
      detail:
        "The email field is checked on the client and shows a brief success message. Nothing is sent to a server.",
      status: "prototype",
    },
    {
      title: "Enquiry, tour and portal actions",
      detail:
        "Enquire Now, Virtual Tour, the admissions and resource links, and the Student and Parent Portal links are placeholders (alert dialogs or '#' links) awaiting real destinations.",
      status: "prototype",
    },
    {
      title: "Statistics strip",
      detail:
        "A stats section ships with placeholder figures in the data module. They are template copy, not verified facts about the school, and are not repeated here.",
      status: "prototype",
    },
  ],

  architecture: {
    caption:
      "Content flows one way: from a single data module into independent section components, composed by one page and shipped as a static Vite build.",
    groups: [
      { id: "content", label: "Content" },
      { id: "app", label: "React components" },
      { id: "build", label: "Build & hosting" },
    ],
    nodes: [
      { id: "data", label: "constants.js", sub: "school info · news · gallery · links", group: "content", x: 8, y: 50 },
      { id: "home", label: "HomePage.jsx", sub: "composes the page", group: "app", x: 30, y: 50 },
      { id: "nav", label: "TopBar + Navigation", sub: "sticky · smooth scroll · mobile menu", group: "app", x: 54, y: 12 },
      { id: "sections", label: "Content sections", sub: "Hero · Vision · Features · Principal · News", group: "app", x: 54, y: 38 },
      { id: "gallery", label: "GallerySection", sub: "category filter · lightbox", group: "app", x: 54, y: 64 },
      { id: "footer", label: "Footer", sub: "links · client-side newsletter", group: "app", x: 54, y: 90 },
      { id: "vite", label: "Vite build", sub: "Tailwind 3 via PostCSS · public/ images", group: "build", x: 78, y: 50 },
      { id: "vercel", label: "Vercel", sub: "static hosting", group: "build", x: 95, y: 50 },
    ],
    edges: [
      { from: "home", to: "nav", label: "compose", kind: "control" },
      { from: "home", to: "sections", label: "compose", kind: "control" },
      { from: "home", to: "gallery", label: "compose", kind: "control" },
      { from: "home", to: "footer", label: "compose", kind: "control" },
      { from: "data", to: "sections", label: "copy & images", kind: "data" },
      { from: "data", to: "gallery", label: "GALLERY_IMAGES", kind: "data" },
      { from: "data", to: "footer", label: "SCHOOL_INFO · QUICK_LINKS", kind: "data" },
      { from: "sections", to: "vite", label: "bundle", kind: "data" },
      { from: "vite", to: "vercel", label: "deploy", kind: "data" },
    ],
  },

  workflow: [
    {
      title: "Model the content",
      detail: "Collect the school's details, mission, features, news and gallery entries as plain JavaScript objects in one module.",
    },
    {
      title: "Build sections",
      detail: "Write one component per page section, each importing only the data it renders, then compose them in HomePage.",
    },
    {
      title: "Add interaction",
      detail: "Add smooth-scroll navigation, the mobile menu, gallery filtering with a wrap-around lightbox, and client-side newsletter validation.",
    },
    {
      title: "Make it responsive",
      detail: "Tune Tailwind breakpoints so the grid, typography and navigation adapt from phone to desktop.",
    },
    {
      title: "Ship",
      detail:
        "Deploy to Vercel. Fix the build issues along the way (a peer-dependency conflict, a Vite binary permission, static assets moved to public/).",
    },
  ],

  decisions: [
    {
      title: "All content in one data module",
      context: "The site is mostly words and pictures that will change more often than the layout.",
      choice: "Export every piece of copy, link and image reference from src/data/constants.js and keep components presentational.",
      tradeoff:
        "Content edits are isolated and easy to review. However, the content is still code: changing it needs a developer and a redeploy, which a headless CMS would avoid.",
    },
    {
      title: "Static SPA, no backend",
      context: "The site informs. It does not need to store anything.",
      choice: "Ship a client-rendered Vite build to static hosting, with no server or database.",
      tradeoff:
        "Hosting is free, fast and has nothing to maintain. In return, the forms cannot submit anywhere yet, and because the HTML is rendered on the client, search engines see little until JavaScript runs.",
    },
    {
      title: "One scrolling page, not routes",
      context: "Visitors want an overview, and there is not yet enough content to justify separate pages.",
      choice: "Compose every section on one page and navigate by scrolling to section anchors.",
      tradeoff:
        "The page stays simple and quick to scan. News items cannot have their own shareable URLs, and the page grows as content is added.",
    },
    {
      title: "Relax peer-dependency resolution to unblock deployment",
      context: "The Vercel build failed with an npm ERESOLVE peer-dependency conflict.",
      choice: "Add an .npmrc with legacy-peer-deps so the install succeeds.",
      tradeoff:
        "The site deployed, but the setting hides the underlying version conflict instead of resolving it. That debt should be paid by aligning the dependency versions.",
    },
  ],

  challenges: [
    {
      problem: "The site built locally but failed on Vercel.",
      solution:
        "A short series of fixes, visible in the commit history: legacy peer-deps for the ERESOLVE error, a fix for the Vite binary's execute permission, and moving static images into public/ so Vite serves them in production.",
    },
    {
      problem: "Gallery navigation should not dead-end at the first or last photo.",
      solution:
        "The lightbox finds the current image's index and steps to the previous or next one, wrapping to the other end of the list.",
    },
    {
      problem: "A desktop navigation bar does not fit a phone screen.",
      solution:
        "Below the large breakpoint, the links collapse into a hamburger menu that closes itself after a section is chosen.",
    },
  ],

  snippets: [
    {
      title: "Gallery: category filter and wrap-around lightbox",
      language: "jsx",
      source: "src/sections/GallerySection.jsx",
      code: `const GallerySection = () => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [activeCategory, setActiveCategory] = useState("All");
  const categories = ["All", "Campus", "Academics", "Sports", "Events"];

  const filteredImages =
    activeCategory === "All"
      ? GALLERY_IMAGES
      : GALLERY_IMAGES.filter((img) => img.category === activeCategory);

  const step = (dir) => {
    const i = GALLERY_IMAGES.findIndex((img) => img.id === selectedImage.id);
    const n = GALLERY_IMAGES.length;
    setSelectedImage(GALLERY_IMAGES[(i + dir + n) % n]); // wraps at both ends
  };

  // grid of filteredImages → onClick={() => setSelectedImage(item)}
  // lightbox → <button onClick={() => step(-1)}>← Previous</button>
  //            <button onClick={() => step(1)}>Next →</button>
};`,
    },
    {
      title: "Section navigation by derived id",
      language: "jsx",
      source: "src/components/Navigation.jsx",
      code: `const handleNavigation = (item) => {
  setIsMenuOpen(false);
  // "Vision & Mission" → "vision&mission"; must match a section's id to scroll
  const sectionId = item.toLowerCase().replace(/\\s+/g, "");
  const element = document.getElementById(sectionId);
  if (element) {
    element.scrollIntoView({ behavior: "smooth" });
  }
};`,
    },
  ],

  results: ["Deployed at https://school-website-theta-virid.vercel.app/ (Vercel)."],
  lessons: [
    "Deriving ids from display labels is fragile. Several nav labels ('About', 'Vision & Mission', 'Academics', 'Student Life') produce ids that no section uses, so those buttons silently do nothing. A single list of {label, id} pairs shared by the nav and the sections would remove the drift.",
    "A deploy that works locally is not a deploy. Testing the production build earlier would have caught the asset-path and install issues before they became four fix commits.",
    "Placeholder figures and contact details belong in a clearly marked draft, not in shipped copy.",
    "Keeping content in data from the start made the site easy to restyle and review.",
  ],
  future: [
    "Planned: one shared section registry for nav labels and anchors, so every nav button scrolls to its section.",
    "Planned: a working enquiry and admissions form backed by a form service or serverless function.",
    "Planned: replace placeholder contact details and statistics with copy confirmed by the school.",
    "Planned: pre-render the page (static generation) for faster first paint and better search visibility.",
  ],
  links: [
    { label: "Live site", href: "https://school-website-theta-virid.vercel.app/", kind: "live" },
    { label: "Source on GitHub", href: "https://github.com/kausikhussain/School-Website", kind: "github" },
  ],
  kaiPrompts: [
    "How is the school website's content organised?",
    "How does the gallery lightbox work?",
    "What would it take to turn this school site into a production site?",
  ],
  sources: [
    "https://github.com/kausikhussain/School-Website",
    "https://github.com/kausikhussain/School-Website/commits/main",
    "https://school-website-theta-virid.vercel.app/",
    "https://raw.githubusercontent.com/kausikhussain/School-Website/HEAD/package.json",
    "https://raw.githubusercontent.com/kausikhussain/School-Website/HEAD/src/pages/HomePage.jsx",
    "https://raw.githubusercontent.com/kausikhussain/School-Website/HEAD/src/sections/GallerySection.jsx",
    "https://raw.githubusercontent.com/kausikhussain/School-Website/HEAD/src/components/Navigation.jsx",
    "https://raw.githubusercontent.com/kausikhussain/School-Website/HEAD/src/sections/Footer.jsx",
  ],
};
