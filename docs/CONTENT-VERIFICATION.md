# Content verification log

Every fact on the site comes from `src/content/`. This log records the evidence behind the **profile-level** facts and lists what the owner still needs to confirm. Per-project evidence lives in `docs/verification/<slug>.md`. Raw research (GitHub API, repo files, live sites, LeetCode) is in `docs/research/`.

Research date: 2026-11-07.

## Verified against public sources

| Claim on site | Evidence |
|---|---|
| Name, B.Tech CSE at Silicon Institute of Technology, 2023–2027 | Old portfolio, résumé PDF, LeetCode profile school field, DI-UGMT manuscript affiliation (Sambalpur) |
| 110+ LeetCode problems | `leetcode.com/u/Kausik_05`: 112 solved (47 E / 56 M / 9 H) on 2026-11-07 |
| Public email `kausik1027@gmail.com` | Published on the old portfolio, the résumé and the GitHub profile README |
| GitHub `github.com/kausikhussain` | GitHub API |
| First author of DI-UGMT manuscript (5 authors) | `github.com/kausikhussain/DI-UGMT` manuscript source |
| Project repos, stacks, team composition, Kausik's commits | GitHub API contributors and commits; see `docs/verification/*.md` |

## Owner-reported (shown as stated by the owner; no independent public source found)

| Claim | Notes |
|---|---|
| Smart India Hackathon 2025 — National Finalist (JanSehat) | Consistent across GitHub bio, old site and résumé. JanSehat commits are dated on the SIH 2025 Grand Finale start date. No public result list was found. |
| TechNova S3 2026 — Grand Master Round Finalist (CrowdShield) | Repo `TechNova-S3` and a "TechNova Championship" pitch deck exist. No public result was found. |
| Adobe University Hackathon 2026 — Participant | Not found anywhere public. |
| IIT Bhubaneswar Hackathon 2025 — Participant | Résumé states it. Repo created during Pravaah'25 (IIT BBS fest, 3–6 Apr 2025, which included a Web Hackathon). |
| Silicon Quiz Club: Coordinator → Joint Secretary → Secretary | Not found publicly. |
| CGPA 8.75 | Self-reported on the old site and résumé. |

## Owner must confirm (conflicts found)

1. **Class XII / X scores.** The brief says 64% / 72%. The old site says 67% / 81%. The résumé says 73% / 76%. The site currently uses the brief's values (`src/content/profile.ts`).
2. **LeetCode URL.** The brief links `leetcode.com/u/kausikhussain`, which does not exist. The site uses the real handle `leetcode.com/u/Kausik_05`.
3. **LinkedIn.** The brief, old site and résumé use `/in/skkausik`. The GitHub README uses `/in/kausikhussain`. The site uses `/in/skkausik`. LinkedIn blocks automated checks.
4. **Freelance status** of Zam Zam Traders and the BCRS school site. Neither site shows a client attribution. The Zam Zam checkout pre-fills the owner's own details, so it may be a self-built demo.
5. **CrowdShield stack.** The brief lists CameraX, Gemini AI and Firebase AI Logic. None is used in code at HEAD, so the site lists them as *planned*.
6. **JanSehat stack.** The second brief listed WebRTC, Socket.IO, IndexedDB and Twilio. None is present, so they are not listed.
7. **Victus stack.** The second brief listed FastAPI, Docker and Redis. None is present, so they are not listed.
9. **Zam Zam privacy hold.** An unauthenticated `GET /api/orders` on the live store returned customer names, phones and addresses, and the checkout pre-fills the owner's phone. The portfolio does not link the site until both are fixed (see `docs/verification/zam-zam-traders.md`).
10. **DI-UGMT.** Co-authors' consent to being named. The preferred method name ("Shift-Invariant" in the title vs "Device-Invariant" in the README). The plain-text equations, spot-checked against the PDF. Whether and when code will be released.
11. **Victus.** Confirm the coordinator relay and contract changes attributed to Kausik's commits `fafb682` and `28ff9c1`.
12. **School website and E-Learning.** Whether BCRS commissioned or uses the site. Teammate credits for Team Phoenix Debuggers.
13. **TripSync.** Whether the Render backend (`tripsync-ubtj.onrender.com`) is still running, so the live demo actually syncs.
8. **Old résumé PDF** (`/assets/Kausik-Resume.pdf` on the old site) exposes a phone number. The new site generates its résumé PDF from content without a phone number.
