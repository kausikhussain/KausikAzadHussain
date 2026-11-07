# Verification: TripSync (`src/content/projects/tripsync.ts`)

Checked on 2026-11-07 against the public repo at HEAD and the live deployment. Raw files: `https://raw.githubusercontent.com/kausikhussain/TripSync/HEAD/<path>`.

| Claim on the page | Evidence |
| --- | --- |
| Solo project | GitHub contributors API lists only `kausikhussain` (10 commits): https://api.github.com/repos/kausikhussain/TripSync/contributors |
| Live at trip-sync-omega.vercel.app | HTTP 200 on 2026-11-07: https://trip-sync-omega.vercel.app (the old link tripsync-demo.vercel.app is 404 and is not used) |
| Scope is a collaborative checklist, not a travel platform | Repo and live-site wording ("Real-Time Collaborative Travel Checklist"); no itinerary, booking or maps code (docs/research/verified-facts.json) |
| Next.js 16, React 19, TypeScript | `client/package.json` pins next 16.1.6 and react 19.2.3 (the README's "Next.js 14" is outdated) |
| Zustand 5 with persist; `partialize` keeps only currentTrip and currentUser | `client/store/useTripStore.ts` |
| Tailwind v4, shadcn/Radix, Framer Motion, next-themes, qrcode.react, html2pdf.js, canvas-confetti, date-fns | `client/package.json` (research digest) |
| Express 4, Socket.IO 4.7, Mongoose 7 | `server/package.json`: express ^4.18.2, socket.io ^4.7.2, mongoose ^7.5.0 |
| Render as the configured server URL | `client/hooks/useSocket.ts` fallback `https://tripsync-ubtj.onrender.com`. Render uptime was **not** verified, so the page only says "configured server URL" |
| 6-char trip code from `crypto.randomBytes(3)` hex, uppercased | `server/routes/tripRoutes.js` (`generateTripId`) |
| Member IDs `mem_` + 8 chars of a UUID; admin role on create | `server/routes/tripRoutes.js` |
| Join rejects duplicate names, case-insensitive | `server/routes/tripRoutes.js` (`/join`) |
| Delete trip only when query memberId equals creatorId | `server/routes/tripRoutes.js` (`DELETE /:tripId`) |
| GET trip returns all member IDs, so admin checks can be spoofed | `server/routes/tripRoutes.js` returns the full trip document; there is no auth middleware anywhere |
| Room per trip; 7 client events and 8 server broadcasts | `server/sockets/tripSocket.js` (join_trip, add_item, delete_item, toggle_item, assign_item, add_expense, delete_expense → member_joined, item_added, item_deleted, item_checked, item_assigned, expense_added, expense_deleted, activity_logged) |
| Activity log prepends and caps at 100 | `server/sockets/tripSocket.js` (`logActivity`) |
| Read-modify-save on every mutation (lost-update risk) | `server/sockets/tripSocket.js`: `findOne` → mutate → `save()` in every handler |
| Idempotent reducers (skip known IDs) | `client/store/useTripStore.ts` (`addItem`, `addMember`, `addExpense`, `addActivity`) |
| join_trip re-emitted on every connect | `client/hooks/useSocket.ts` (`socket.on('connect', …)`) |
| Categories Clothes, Electronics, Essentials, Documents; claim; progress bar and confetti; QR invite; PDF export; connection badge | Research digest of client components (docs/research/verified-facts.json, TripSync implemented_features) |
| Presence dots are mocked | Code comment in the Travelers panel assumes everyone is online (research digest) |
| No expense splitting; currency fixed as "$" | Research digest; `add_expense` handler stores a plain list |
| Snippet 1 | Adapted from `server/sockets/tripSocket.js` (try/catch and logging removed; `logActivity` shown as synchronous) |
| Snippet 2 | Adapted from `client/store/useTripStore.ts` |
| Not claimed | No latency figures. The old resume's "sub-200ms" claim has no benchmark and is omitted |

## Owner must confirm
- That the Render backend (`tripsync-ubtj.onrender.com`) is still running, so the live frontend actually syncs. If not, consider adding a note on the page or redeploying.
- Whether to update the README (Next.js 14 → 16) so the repo matches this case study.
- Year label "2026" (the repo was created 2026-03-06 and last pushed 2026-04-05).
