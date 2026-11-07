# Verification: VariomeX (`src/content/projects/variomex.ts`)

Repos:
- https://github.com/kausikhussain/VariomeX_V1: fork of https://github.com/AdamSonja/VariomeX_V1 (upstream created 2026-04-14)
- https://github.com/kausikhussain/VeriomeX-UI: not a fork, Kausik's original UI (repo created 2026-02-06; its 7 commits are dated 2026-04-13), homepage https://veriome-x-ui.vercel.app

Searched the full repo list (`/users/kausikhussain/repos?per_page=100`, 59 repos). The names "VariomeX_V1" and
"VeriomeX-UI" (note the spelling) are the only matches. MedX (federated learning with PyTorch, Flower and Opacus)
and MedXChain (a Next.js marketing/demo page) are unrelated medical-AI projects and are NOT VariomeX.

Verified on 2026-11-08. Base for raw links: `https://raw.githubusercontent.com/kausikhussain/VariomeX_V1/HEAD/`

## Authorship

| Commit | Date | Author (GitHub / git name) | Change |
| --- | --- | --- | --- |
| 70204fc … f1c94ba (7) | 2026-04-13 | kausikhussain | Next.js app scaffold, UI components, login, dashboards, auth context, root App.jsx landing (same 7 commits as VeriomeX-UI) |
| b360f22 | 2026-04-14 | AdamSonja / "Sunny K Sebu" | +1,830 −31: `Query/` FastAPI service, `scripts/normalize_variants.py`, `vcf-db_parser/*`, `variomex-app/src/lib/api.ts`, researcher (+177 −29) and user (+98 −2) page integration |
| 934b8d8 | 2026-04-15 | AdamSonja / "Sunny K Sebu" | small: query.py (+2 −45), root package.json (adds `mongodb`) |
| 68251f6 | 2026-04-15 | AdamSonja | merge PR #1 |
| 9526ea4 | 2026-04-15 | kausikhussain | +1,382 −570: 5 route handlers (`api/audit`, `api/data`, `api/data/[id]`, `api/requests`, `api/upload`), `lib/db.ts`, `dashboard/researcher/audit`, `dashboard/user/data`, `dashboard/user/requests`, rewrote researcher (+364 −315) and user (+338 −255) dashboards, removed committed `__pycache__` |
| eb70c6f, d4cc652, 22792d1, c0fb882, a31c65a | 2026-04-16 | kausikhussain | **0 lines changed** (empty commits whose messages claim perf/refactor/docs work). Not cited. |

Contributors: fork kausikhussain 13 / AdamSonja 3; upstream kausikhussain 7 / AdamSonja 3
(https://api.github.com/repos/kausikhussain/VariomeX_V1/contributors, https://api.github.com/repos/AdamSonja/VariomeX_V1/contributors).

## Claims → evidence

| Claim on the page | Evidence |
| --- | --- |
| Team project; fork of AdamSonja/VariomeX_V1, which builds on Kausik's 7 UI commits | Repo API (`fork: true`, parent AdamSonja/VariomeX_V1); commit lists above; upstream tree identical to VeriomeX-UI plus `Query/`, `scripts/`, `vcf-db_parser/`, `lib/api.ts` |
| UI-only version deployed at veriome-x-ui.vercel.app | Repo homepage field; HTTP 200, `<title>VariomeX</title>` on 2026-11-08 |
| Next.js 16.1.6, React 19.2.3, Tailwind v4, shadcn (Radix), sonner, next-themes | `variomex-app/package.json`; `components.json`; `components/mode-toggle.tsx` |
| Mock sign-in: any email, role picked, 1 s simulated delay, localStorage | `variomex-app/src/context/auth-context.tsx`; `app/login/page.tsx` |
| Wallet button is mocked | `app/login/page.tsx` (`toast.info("Wallet connection is mocked for this demo.")`) |
| Upload saves `uploads/mutate_ds-<ts>.vcf`, metadata in db.json, status "Completed" / "File securely indexed & isolated." immediately, no parsing | `app/api/upload/route.ts` |
| JSON store with getDb/saveDb/logAudit; audit newest-first, capped at 500; whole-file rewrite | `src/lib/db.ts` |
| Delete cascades requests and unlinks the file | `app/api/data/[id]/route.ts` |
| Duplicate pending request guard; approve/reject via PATCH; no auth on routes; researcher name from request body | `app/api/requests/route.ts`; `dashboard/researcher/page.tsx` (`researcher: user?.name \|\| "Dr. Guest Researcher"`) |
| Polling every 3–4 s | `dashboard/user/page.tsx`, `dashboard/researcher/page.tsx`, `dashboard/user/data/page.tsx` (3000 ms); `dashboard/user/requests/page.tsx`, `dashboard/researcher/audit/page.tsx` (4000 ms) |
| Admin figures hard-coded (e.g. "12,384" users) | `dashboard/admin/page.tsx` |
| FastAPI + pymongo, MongoDB `variomex` at localhost | `Query/main.py`, `Query/database.py`, `Query/requirements.txt` |
| Mutation query: ±50 bp same allele, then ±5,000 bp, Pathogenic/Likely pathogenic only | `Query/routes/query.py` (`mutation_query`) |
| `/query/zkp-mutation` is an alias with no proof | `Query/routes/query.py` (`zkp_mutation` returns `mutation_query(...)`); `lib/api.ts` expects `proof`; researcher page shows "No proof returned" |
| Gene endpoint knows only MLH1 | `Query/routes/query.py` (`gene_map`) |
| Disease regex search; genome check-disease | `Query/routes/query.py`; `lib/api.ts` (`queryDisease`, `checkGenomeDisease`); used in researcher and user dashboards |
| VCF importer: one doc per ALT, unique compound index, unordered insert_many, duplicate tolerance | `vcf-db_parser/variomex_importer.py` (docstring mentions pysam, but the import is commented out and plain line parsing is used) |
| ClinVar importer: CLNDN / CLNSIG, 5,000-row batches | `vcf-db_parser/clinvar_importer.py` |
| RefSeq → genomic normalisation with MLH1 fallback | `scripts/normalize_variants.py`; `convert_to_genomic` in `query.py` |
| No blockchain, contracts, ZK circuits, IPFS or encryption anywhere | Full tree (95 files): no `.sol`, `.circom`, IPFS client, ethers/web3 or crypto code; grep across all source files |
| Uploads not connected to the variant DB | No call from `api/upload` to any importer; genome ID typed manually in the user dashboard |

## Deliberately NOT claimed

Blockchain, Sui, smart contracts, "right to be forgotten via key deletion", ZK-SNARKs, IPFS, encryption,
wallet login, "trial success 2.6x", "PROOF_VERIFIED_ON_CHAIN", "Alpha v0.4.1". All of these appear only as
copy in `App.jsx` (landing page) or as UI labels. The root `package.json` has no React/Vite, so `App.jsx`
is not runnable from the repo root as committed. The upload status text "securely indexed & isolated" is
quoted on the page only to flag it as overstated.

## Snippets

- Access request: `variomex-app/src/app/api/requests/route.ts` (POST; try/catch removed, destructuring condensed).
- Audit log: `variomex-app/src/lib/db.ts` (`logAudit`; trailing comment added).
- Mutation lookup and ZKP alias: `Query/routes/query.py` (teammate's code, labelled as such; `PATHOGENIC` constant
  and direct `db.variants` / `db.annotations` access stand in for the original helper; alias comment added).

## Visual

`visual: "lms-roles"` was chosen because it is the closest existing type (role-based sign-in routing to role
dashboards). Its built-in aria-label describes the Pravaah learning platform (bcrypt, JWT, course advisor), so
it does NOT depict VariomeX. The lead should add a dedicated visual or hide it for this project.

## Owner must confirm

1. **Should this project be shown at all, and how?** The owner's brief describes VariomeX as "secure genomic data sharing using blockchain and zero-knowledge proofs". None of that layer exists in any repo found. The page presents it honestly as a consent-workflow prototype with blockchain, ZK and IPFS marked *planned*. If another repo or branch holds contracts or circuits, share it and we will re-verify.
2. Who is AdamSonja? The upstream commits were made under the git name "Sunny K Sebu" (ksebusunny@gmail.com). Confirm the teammate's preferred name and whether there was a wider team or event (hackathon) to credit. The same account is the upstream author of Victus.
3. The five commits on 16 Apr 2026 (eb70c6f, d4cc652, 22792d1, c0fb882, a31c65a) change no files but carry messages like "perf(api): improve dataset query response latency structures". They are not cited, but anyone reading the history will see them. Consider removing or rewording them.
4. Confirm you wrote `App.jsx` (landing concept page) and whether it was ever deployed. Its marketing claims are not repeated on the portfolio.
5. Confirm the year (2026) and whether the Vercel deployment should stay linked, since it is the earlier static-UI version.
