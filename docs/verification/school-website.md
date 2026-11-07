# Verification: Believers Church Residential School website (`src/content/projects/school-website.ts`)

Checked on 2026-11-07 against https://github.com/kausikhussain/School-Website at HEAD and the live bundle. Raw files: `https://raw.githubusercontent.com/kausikhussain/School-Website/HEAD/<path>`.

| Claim on the page | Evidence |
| --- | --- |
| Live at school-website-theta-virid.vercel.app | HTTP 200; the repo homepage field points to it: https://school-website-theta-virid.vercel.app/ |
| All commits by Kausik (solo) | https://github.com/kausikhussain/School-Website/commits/main (5 commits: initial upload on 2026-01-23, then 4 build fixes on 2026-04-06) |
| React 18, Vite, Tailwind 3, PostCSS, Autoprefixer, lucide-react | `package.json` (react ^18.2.0, vite ^8.0.3, tailwindcss ^3.3.0); the live bundle reports React 18.3.1 |
| Front end only, no backend | No API calls or server code; the live HTML is a Vite SPA (`div#root`, `/assets/index-*.js`) |
| HomePage composes TopBar, Navigation, Hero, VisionMission, Features, Stats, PrincipalsMessage, News, Gallery, Footer | `src/pages/HomePage.jsx` (an `AdmissionsSection.jsx` exists in `src/sections/` but is not rendered) |
| All content in `src/data/constants.js` | Exports NAVIGATION_ITEMS, SCHOOL_INFO, STATS, VISION_MISSION, KEY_FEATURES, NEWS_ITEMS, NOTICES, QUICK_LINKS, PRINCIPALS_MESSAGE, HERO_IMAGE, GALLERY_IMAGES |
| Gallery categories, filter, lightbox with wrap-around | `src/sections/GallerySection.jsx`; prev/next logic confirmed in the live bundle (`findIndex`, wraps at both ends) |
| Nav derives ids by lowercasing and stripping whitespace; several labels match no section | `src/components/Navigation.jsx` (`item.toLowerCase().replace(/\s+/g, '')`). Nav labels: Home, About, Vision & Mission, Academics, Student Life, Contact. Section ids in the bundle: home, visionmission, features, statistics, principal, news, gallery, contact. Only Home and Contact match |
| Mobile hamburger closes after selection | `src/components/Navigation.jsx` (`setIsMenuOpen(false)` in `handleNavigation`; `lg:hidden` toggle) |
| Newsletter is client-only ("@" check, alert, 3 s success flag) | `src/sections/Footer.jsx` (`handleNewsletterSubscribe`) |
| CTAs and resource links are alert/"#" placeholders | `src/components/Navigation.jsx` (Enquire Now), `src/sections/Footer.jsx` (resources, social), live bundle strings |
| Vercel build fixes (.npmrc legacy-peer-deps, Vite binary permission, images to public/) | Commit messages on 2026-04-06 (commits page above) |
| Stats are placeholder copy and are deliberately **not** repeated | `STATS` in `src/data/constants.js`. The page never states the figures |
| Snippet 1 | Adapted from `src/sections/GallerySection.jsx`: the original prev/next ternaries are condensed into one modular `step()`, with the same behaviour |
| Snippet 2 | `src/components/Navigation.jsx` (verbatim logic; comment added) |

## Owner must confirm
- **Freelance or client status.** Did Believers Church Residential School commission, approve or use this site? The live site uses placeholder contact details (phone "+91 (0) XXXX XXXX XX", address "…, Brajrajnagar, [State]") and has no developer credit. The page does not claim the school uses or endorses it. If it was a concept or spec build, change `role.title` and the "freelance" category.
- Permission to show the school's name and campus photos publicly in a portfolio.
- Whether the placeholder stats and contact details on the live site should be replaced or removed before the portfolio links to it.
