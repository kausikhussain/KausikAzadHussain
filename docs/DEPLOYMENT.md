# Deploying to Vercel

This site is a standard Next.js 16 App Router project. It needs no database and no extra infrastructure. All optional services (LLM provider, Resend) are reached over HTTPS from route handlers.

## 1. Before you deploy

```bash
npm ci
npm run check        # typecheck + lint + unit tests
npm run build        # must finish without errors
npm run test:e2e     # optional: Playwright against a production build (npx playwright install first)
```

Also work through **Owner TODO before launch** in the [README](../README.md#owner-todo-before-launch). In particular, resolve the "Owner must confirm" items in `docs/CONTENT-VERIFICATION.md` and `docs/verification/*.md`.

## 2. Create the Vercel project

1. Push the repository to GitHub.
2. In Vercel: **Add New… → Project → Import** the repository.
3. Framework preset: **Next.js** (auto-detected). Leave the build command, output directory and install command at their defaults.
4. Node.js version: 20.x or newer (Project Settings → General).

## 3. Environment variables

Project Settings → Environment Variables. Add them for **Production**, and for **Preview** if you want KAI and the contact form to work on preview deployments. `.env.example` documents each one.

| Variable | Required? | Notes |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Recommended | Canonical origin, no trailing slash, e.g. `https://kausikhussain-portfolio.vercel.app`. It drives metadata, sitemap, robots and OG URLs. It defaults to that URL if unset. |
| `GEMINI_API_KEY` | For AI answers | Preferred provider (chat + embeddings). |
| `OPENAI_API_KEY` | Alternative | Used if Gemini isn't configured or `KAI_PROVIDER=openai`. |
| `KAI_PROVIDER` | Optional | `gemini` or `openai`. Auto-detected from the keys when unset. |
| `KAI_MODEL` / `KAI_EMBED_MODEL` | Optional | Model overrides. |
| `RESEND_API_KEY` | For the contact form | Sending-access key from resend.com. |
| `CONTACT_TO_EMAIL` | For the contact form | Inbox that receives messages (comma-separate several). |
| `CONTACT_FROM_EMAIL` | For the contact form | Sender on a domain verified in Resend, e.g. `Portfolio <hello@yourdomain.com>`. |

Without LLM keys, KAI answers in labelled offline mode. Without the Resend variables, the contact form shows a mailto: link instead of sending. Both are deliberate, honest fallbacks, not errors.

`NEXT_PUBLIC_SITE_URL` is inlined at build time, so **redeploy after changing it**. The other variables are read at request time, but a redeploy is the simplest way to be sure every instance has them.

## 4. Resend (contact form)

1. Resend → **Domains → Add domain**, add the DNS records it shows (SPF/DKIM) at your DNS provider and wait until the domain is *Verified*.
2. Resend → **API Keys → Create** with *Sending access*.
3. Set `RESEND_API_KEY`, `CONTACT_TO_EMAIL` and `CONTACT_FROM_EMAIL` (the sender must use the verified domain).

For a quick test before verifying a domain, `onboarding@resend.dev` works as the sender, but it can only deliver to your Resend account's own address.

## 5. Custom domain (optional)

1. Project → **Settings → Domains → Add** your domain and follow the DNS instructions (an A record for the apex, or a CNAME for `www`).
2. Choose which host is primary. Vercel redirects the other.
3. Set `NEXT_PUBLIC_SITE_URL` to the primary origin and **redeploy**.

## 6. Deploy

Push to the production branch (or click **Deploy**). Every push to another branch gets a preview URL.

## 7. Post-deploy checklist

Run through this on the production URL:

- [ ] `/` loads with the 3D lattice on desktop, and on a phone it shows the lighter scene or the static fallback, with no console errors.
- [ ] Header: the active section indicator follows scrolling, the theme toggle switches light/dark, and the mobile menu opens, traps focus, closes on Escape and on link tap.
- [ ] `/projects` filter works; every `/projects/<slug>` case study renders, and an unknown slug returns the 404 page.
- [ ] `/resume` looks right, and **Print** produces a clean A4 page. `/resume/pdf` downloads `SK-Kausik-Hussain-Resume.pdf`, which has no phone number.
- [ ] KAI: ask "How can I contact Kausik?". With keys you get a streamed AI answer with sources; without keys it is labelled "Offline answer · not AI-generated".
- [ ] Contact form: submitting empty shows inline errors and focuses the error summary. A real message arrives in `CONTACT_TO_EMAIL`, and replying goes to the visitor's address.
- [ ] `/sitemap.xml` lists every project, `/robots.txt` points at the sitemap, `/manifest.webmanifest` loads, and `/opengraph-image` renders.
- [ ] Share the URL in a link-preview tool (e.g. opengraph.xyz, or LinkedIn's Post Inspector) and check the card.
- [ ] Run Lighthouse (mobile) for Performance, Accessibility, Best Practices and SEO, and investigate anything red.
- [ ] Optional: enable Vercel Web Analytics / Speed Insights in the dashboard.

## Notes and limits

- **Rate limits are per server instance** (in-memory). They are a best-effort brake against abuse. For strict global limits, back `src/lib/rate-limit.ts` with Upstash Redis.
- **The résumé PDF** is generated per request and cached by the CDN for a day (`s-maxage=86400`, `stale-while-revalidate`). Content changes go live on the next deploy.
- **Security headers** (`nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`) are set in `next.config.ts`.
