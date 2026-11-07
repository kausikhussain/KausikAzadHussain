import type { Project } from "../types";

/**
 * VariomeX: consent-based genomic data sharing prototype (team fork).
 *
 * Verification notes: docs/verification/variomex.md
 * Ground truth:
 *  - kausikhussain/VeriomeX-UI: Kausik's solo Next.js UI shell (7 commits), deployed at
 *    https://veriome-x-ui.vercel.app (frontend only, static dashboards).
 *  - AdamSonja/VariomeX_V1 was built on top of those 7 commits. AdamSonja's commits (git author
 *    name "Sunny K Sebu") add the FastAPI + MongoDB query service, the VCF / ClinVar importers,
 *    the coordinate normaliser and lib/api.ts.
 *  - kausikhussain/VariomeX_V1 (fork) adds Kausik's commit 9526ea4: Next.js route handlers,
 *    a JSON-file store, VCF upload, the access-request workflow and the audit log.
 *    The five later commits (16 Apr 2026) are empty (0 lines changed); do not cite them.
 *
 * Not in the code (never claim): blockchain, smart contracts, zero-knowledge proofs, IPFS,
 * encryption, wallet login, real authentication, any metric. The "ZKP" endpoint is an alias
 * of the plain mutation query and returns no proof. Landing-page copy in App.jsx
 * ("2.6x", "PROOF_VERIFIED_ON_CHAIN", "Sui Network") is marketing text, not evidence.
 */
export const variomex: Project = {
  slug: "variomex",
  title: "VariomeX",
  tagline: "Consent-based genomic data sharing prototype; blockchain and ZK layers are planned",
  summary:
    "A team prototype for letting people control who uses their genomic data. Kausik built the Next.js app: role-based dashboards, VCF upload, a researcher access-request and approval workflow, and an audit log. A teammate built a FastAPI and MongoDB variant-query service. The blockchain, zero-knowledge and IPFS layers in the concept are not built.",
  categories: ["web", "systems"],
  featured: false,
  order: 11,
  year: "2026",
  status: { label: "Prototype · team fork", tone: "prototype" },
  accent: "#f0abfc",
  visual: "consent-ledger",
  visualCaption:
    "Illustrative animation of the consent loop (upload → request → approve/reject → audit), with the planned chain/ZK layer shown as planned. Not a capture of VariomeX and not real data.",

  overview:
    "VariomeX starts from a simple idea: the person a genome belongs to, not a lab or a platform, should decide who may use it. The long-term design calls for encrypted storage on IPFS, consent recorded by smart contracts, and zero-knowledge proofs, so a researcher can learn whether a variant is present without seeing the genome. What exists today is the application layer around that idea. It has a Next.js app with separate dashboards for data owners, researchers and admins, a working consent loop (upload, request, approve or reject, audit), and a Python service that answers variant and disease queries against MongoDB loaded with VCF and ClinVar data.",
  problem:
    "Genomic data is permanent, identifying and valuable for research. Once a file is shared it cannot be taken back, and the person it describes usually has no record of who asked for it, why, or whether access was granted. Researchers, in turn, often need only a narrow answer, such as whether a known pathogenic variant is present, not the whole file.",
  whyItMatters:
    "Consent only means something if it is explicit, revocable and recorded. Even before any cryptography, a system that makes every access a request the owner must approve, and logs every decision, changes the default from 'shared once, forever' to 'asked each time'.",
  objectives: [
    "Give data owners, researchers and admins separate views that match what each role is allowed to do.",
    "Let an owner upload a VCF file and see every request to use it.",
    "Make researcher access an explicit request that the owner approves or rejects, with one pending request per dataset per researcher.",
    "Record uploads, requests, decisions and deletions in an audit log.",
    "Answer narrow variant and disease questions from an annotated variant database instead of handing over raw files.",
  ],
  solution:
    "The Next.js 16 app has a mock sign-in where the user picks a role (user, researcher or admin). The role is kept in localStorage and decides which dashboard opens. Kausik added Next.js route handlers backed by a JSON file: /api/upload saves a VCF under uploads/ and records its metadata, /api/data lists and deletes datasets (deleting also removes that dataset's requests and the file), /api/requests creates access requests and lets the owner approve or reject them, and /api/audit returns the log, which every write appends to (capped at 500 entries). The dashboards poll these routes every 3 to 4 seconds, so a request or decision appears on the other side without a reload. Separately, the teammate's FastAPI service reads a MongoDB database filled by importer scripts: one variant document per ALT allele from a VCF, ClinVar disease and significance annotations, and RefSeq-to-genomic coordinate normalisation. The researcher dashboard calls it for mutation and disease lookups, and the owner dashboard calls it to check a genome ID for a disease.",
  role: {
    title: "Frontend & workflow engineer (team fork)",
    team:
      "Team project. Kausik built the Next.js app first, solo, in kausikhussain/VeriomeX-UI (7 commits). AdamSonja/VariomeX_V1 was built on top of those commits, and AdamSonja's commits (git author name 'Sunny K Sebu', 14–15 April 2026) add the Python query service and data importers. Kausik's fork adds the consent workflow in commit 9526ea4 (15 April 2026).",
    contributions: [
      "Built the original Next.js 16 / React 19 / TypeScript app: role-selecting sign-in, dashboard layout with navigation, and user, researcher and admin dashboards using shadcn/ui (Radix) components, sonner toasts and a light/dark theme toggle.",
      "Built a standalone animated landing page (App.jsx, framer-motion) that presents the long-term concept.",
      "Added the server side of the consent workflow as Next.js route handlers: VCF upload, dataset listing and deletion with cascading removal of requests and files, access requests with a duplicate-pending check, and approve or reject decisions.",
      "Added an audit log written on every upload, request, decision and deletion, with a researcher-facing audit page.",
      "Added the 'My data' and 'Requests' pages for data owners and reworked the user and researcher dashboards (+1,382 / −570 lines in 9526ea4) to use live data with polling, alongside the teammate's variant-query panels.",
    ],
  },
  stack: [
    {
      group: "Web app (Kausik)",
      items: [
        "Next.js 16 (App Router)",
        "React 19",
        "TypeScript",
        "Tailwind CSS v4",
        "shadcn/ui (Radix)",
        "sonner",
        "next-themes",
        "Route handlers + JSON file store",
      ],
    },
    { group: "Landing page (Kausik)", items: ["React", "framer-motion", "lucide-react"] },
    {
      group: "Query service (teammate)",
      items: ["Python", "FastAPI", "pymongo", "MongoDB"],
    },
    {
      group: "Data pipeline (teammate)",
      items: ["VCF importer (batch insert_many)", "ClinVar annotation importer", "RefSeq → genomic coordinate normaliser"],
    },
  ],
  features: [
    {
      title: "Role-based dashboards",
      detail:
        "Separate dashboards for data owners, researchers and admins, with a shared layout and navigation. The sign-in screen routes to the chosen role's dashboard.",
      status: "implemented",
    },
    {
      title: "Sign-in",
      detail:
        "Mocked. Any email works, the user picks a role, and after a 1-second simulated delay a user object is stored in localStorage. There are no passwords, sessions or server-side checks, and the API routes do not check who is calling.",
      status: "simulated",
    },
    {
      title: "VCF upload and dataset management",
      detail:
        "Owners upload a VCF, which is saved under uploads/ with its metadata in db.json, and can list or delete their datasets. The file is not parsed or imported into the variant database, and it is marked 'Completed · securely indexed' straight away, so that label overstates what happens.",
      status: "prototype",
    },
    {
      title: "Access-request and approval workflow",
      detail:
        "Researchers request access to a dataset with a reason. A second pending request from the same researcher is rejected, and the owner approves or rejects from their dashboard. Both sides poll every 3 to 4 seconds. The researcher's identity is the name sent by the browser, and any caller can approve.",
      status: "prototype",
    },
    {
      title: "Audit log",
      detail:
        "Every upload, request, decision and deletion appends an entry with action, actor, target and timestamp, newest first and capped at 500. It is a JSON file on the server, not tamper-evident and not on a chain.",
      status: "implemented",
    },
    {
      title: "Variant and disease queries (teammate)",
      detail:
        "The FastAPI service checks whether a mutation exists and looks up Pathogenic or Likely pathogenic ClinVar annotations near it, searches annotations by disease name, and checks a genome ID for a disease. The gene endpoint knows only one hard-coded gene (MLH1).",
      status: "prototype",
    },
    {
      title: "VCF and ClinVar import (teammate)",
      detail:
        "Command-line scripts load a VCF into MongoDB as one document per ALT allele, with a unique compound index and unordered batch inserts that tolerate duplicates, load ClinVar disease and significance fields, and convert RefSeq coordinates to genomic ones.",
      status: "implemented",
    },
    {
      title: "Admin dashboard figures",
      detail: "The admin page's totals, such as user and job counts, are hard-coded placeholder numbers, not live data.",
      status: "simulated",
    },
    {
      title: "Zero-knowledge variant proofs",
      detail:
        "Not built. The researcher's 'Verify mutation (private)' button calls /query/zkp-mutation, which runs the same plain database lookup as /query/mutation and returns no proof, so the dashboard shows 'No proof returned'.",
      status: "planned",
    },
    {
      title: "Blockchain consent and wallet sign-in",
      detail:
        "Not built. There are no smart contracts in the repo, and the 'Connect wallet' button only shows a toast saying it is mocked.",
      status: "planned",
    },
    {
      title: "Encrypted IPFS storage",
      detail: "Not built. Uploaded files are stored unencrypted on the server's disk.",
      status: "planned",
    },
  ],
  architecture: {
    caption:
      "Two halves that are not yet connected. Kausik's Next.js app runs the consent workflow through route handlers and a JSON file. The teammate's FastAPI service answers variant queries from MongoDB, which is filled by separate importer scripts. Uploaded VCFs are not fed to the importer, and the cryptographic layer exists only as a plan.",
    groups: [
      { id: "ui", label: "Next.js app (Kausik)" },
      { id: "routes", label: "Route handlers (Kausik)" },
      { id: "store", label: "File store" },
      { id: "query", label: "Query service (teammate)" },
      { id: "data", label: "Variant data (teammate)" },
      { id: "planned", label: "Planned, not built" },
    ],
    nodes: [
      { id: "login", label: "Mock role sign-in", sub: "localStorage · user / researcher / admin", group: "ui", x: 8, y: 14 },
      { id: "owner", label: "Data-owner dashboard", sub: "upload · my data · approve / reject", group: "ui", x: 8, y: 46 },
      { id: "researcher", label: "Researcher dashboard", sub: "request access · variant search · audit", group: "ui", x: 8, y: 80 },
      { id: "api", label: "Route handlers", sub: "/api/upload · data · requests · audit", group: "routes", x: 36, y: 30 },
      { id: "json", label: "db.json + uploads/", sub: "datasets · requests · auditLogs", group: "store", x: 64, y: 14 },
      { id: "fastapi", label: "FastAPI query API", sub: "/query/mutation · disease · check-disease", group: "query", x: 38, y: 80 },
      { id: "mongo", label: "MongoDB variomex", sub: "variants · annotations · refseq_mappings", group: "data", x: 66, y: 80 },
      { id: "importers", label: "VCF & ClinVar importers", sub: "batch insert · unique index", group: "data", x: 92, y: 90 },
      { id: "normalize", label: "Coordinate normaliser", sub: "RefSeq → genomic position", group: "data", x: 92, y: 62 },
      { id: "crypto", label: "ZK proofs · IPFS · contracts", sub: "planned, not in the code", group: "planned", x: 90, y: 24 },
    ],
    edges: [
      { from: "login", to: "owner", label: "role redirect", kind: "control" },
      { from: "login", to: "researcher", label: "role redirect", kind: "control" },
      { from: "owner", to: "api", label: "upload VCF · approve / reject", kind: "data" },
      { from: "researcher", to: "api", label: "request access · poll every 3 s", kind: "data" },
      { from: "api", to: "json", label: "read / write + audit entry", kind: "data" },
      { from: "researcher", to: "fastapi", label: "mutation & disease lookups", kind: "data" },
      { from: "owner", to: "fastapi", label: "check genome ID for disease", kind: "data" },
      { from: "fastapi", to: "mongo", label: "position-window queries", kind: "data" },
      { from: "importers", to: "mongo", label: "variants · annotations", kind: "data" },
      { from: "normalize", to: "mongo", label: "genomic_chr / genomic_pos", kind: "control" },
    ],
  },
  workflow: [
    {
      title: "Pick a role",
      detail:
        "The sign-in screen takes any email and a role. The mock user is stored in localStorage and the app opens the matching dashboard.",
    },
    {
      title: "Upload a dataset",
      detail:
        "A data owner uploads a VCF. The route saves it as uploads/mutate_ds-<timestamp>.vcf, adds its metadata to db.json and writes a 'Dataset Uploaded' audit entry.",
    },
    {
      title: "Request access",
      detail:
        "The researcher dashboard polls the dataset list and shows each dataset's access state. Requesting access creates a pending request unless one is already pending, and writes an audit entry.",
    },
    {
      title: "Decide",
      detail:
        "The owner sees pending requests and approves or rejects them. The status changes, an audit entry is written, and the researcher's view updates on its next poll.",
    },
    {
      title: "Load the variant database",
      detail:
        "Separately, the teammate's scripts import VCF variants and ClinVar annotations into MongoDB and normalise RefSeq coordinates to genomic positions.",
    },
    {
      title: "Query",
      detail:
        "Researchers look up a mutation or a disease, and owners check a genome ID for a disease, through the FastAPI service. Results list Pathogenic or Likely pathogenic annotations near the position.",
    },
  ],
  decisions: [
    {
      title: "A JSON file inside Next.js for the consent workflow",
      context:
        "The workflow (datasets, requests, decisions, audit entries) needed to work end to end quickly, without setting up a second database next to the teammate's MongoDB.",
      choice:
        "Kausik's route handlers read and write one db.json file through a small getDb / saveDb / logAudit module, and store uploads on local disk.",
      tradeoff:
        "It took no infrastructure, and the data is easy to inspect. But every write is a read-modify-write of the whole file with no locking, so simultaneous requests can overwrite each other. It also needs a writable disk, which rules out serverless hosting as it stands.",
    },
    {
      title: "Polling instead of push",
      context: "Owners and researchers should see each other's actions without refreshing the page.",
      choice: "Each dashboard re-fetches datasets and requests every 3 to 4 seconds.",
      tradeoff:
        "It is simple and stateless on the server, but updates arrive up to one interval late, and every open tab keeps re-reading the whole JSON file.",
    },
    {
      title: "Strict match first, then a wide window (teammate's query service)",
      context:
        "Uploaded or imported variants often do not line up exactly with ClinVar records, because of different coordinate systems or nearby alleles.",
      choice:
        "The mutation query first looks for a Pathogenic or Likely pathogenic annotation within ±50 bases with the same REF and ALT. If none is found, it accepts any such annotation within ±5,000 bases.",
      tradeoff:
        "Lookups rarely come back empty, but the fallback can report a disease linked to a different variant nearby, and the response does not say which tier matched.",
    },
  ],
  challenges: [
    {
      problem:
        "Kausik's UI was built with static dashboards, and the teammate then wired variant-query panels into the same pages, so the two halves had to coexist in one researcher and one owner dashboard.",
      solution:
        "In 9526ea4 Kausik reworked both dashboards to load datasets and requests from the new route handlers while keeping the teammate's query panels, and moved owner data and requests into their own pages.",
    },
    {
      problem: "A researcher could flood an owner with identical requests for the same dataset.",
      solution:
        "The request route rejects a new request when the same researcher already has a pending one for that dataset, and the researcher's dashboard shows Pending, Granted or Rejected per dataset.",
    },
    {
      problem: "Deleting a dataset would leave requests pointing at data that no longer exists, and the file on disk behind.",
      solution:
        "Deletion removes the dataset record, filters out every request for it, writes an audit entry and then unlinks the stored file.",
    },
    {
      problem:
        "The teammate's sample variants used RefSeq gene-region coordinates, while ClinVar annotations use genomic coordinates, so exact lookups found nothing.",
      solution:
        "The teammate's normaliser maps accessions to genomic positions from a refseq_mappings collection, with a single hard-coded MLH1 fallback for development, and the query service converts coordinates the same way.",
    },
  ],
  snippets: [
    {
      title: "Access request with a duplicate guard and audit entry",
      language: "typescript",
      source: "variomex-app/src/app/api/requests/route.ts",
      code: `export async function POST(request: Request) {
  const { datasetId, datasetName, researcher, reason, type } = await request.json();
  const db = await getDb();

  // One pending request per researcher per dataset.
  const existing = db.requests.find(
    (r) => r.datasetId === datasetId && r.researcher === researcher && r.status === "pending",
  );
  if (existing) return NextResponse.json({ error: "Request already pending" }, { status: 400 });

  const newReq: AccessRequest = {
    id: \`req-\${Date.now()}\`,
    datasetId, datasetName, researcher,
    reason: reason || "Data exploration",
    type: type || "VCF Analysis",
    status: "pending",
    requestedAt: new Date().toISOString(),
  };
  db.requests.push(newReq);
  await saveDb(db);
  await logAudit("Access Requested", researcher, \`Dataset ID: \${datasetId}\`);
  return NextResponse.json({ success: true, request: newReq });
}`,
    },
    {
      title: "Audit log: newest first, capped at 500",
      language: "typescript",
      source: "variomex-app/src/lib/db.ts",
      code: `export async function logAudit(action: string, user: string, target: string) {
  try {
    const db = await getDb();
    db.auditLogs.unshift({
      id: \`aud-\${Date.now()}-\${Math.floor(Math.random() * 1000)}\`,
      action,
      user,
      target,
      timestamp: new Date().toISOString(),
    });
    if (db.auditLogs.length > 500) db.auditLogs = db.auditLogs.slice(0, 500);
    await saveDb(db); // whole-file rewrite: simple, but not safe under concurrent writes
  } catch (e) {
    console.error("Failed to write audit log:", e);
  }
}`,
    },
    {
      title: "Teammate's mutation lookup: strict match, then wide window",
      language: "python",
      source: "Query/routes/query.py",
      code: `PATHOGENIC = {"$in": ["Pathogenic", "Likely pathogenic"]}

@router.get("/mutation")
def mutation_query(chr: str, pos: int, ref: str, alt: str, db=Depends(get_db)):
    gen_chr, gen_pos = convert_to_genomic(db, chr, pos)
    exists = db.variants.count_documents({"$or": [
        {"genomic_chr": gen_chr, "genomic_pos": gen_pos}, {"chr": chr, "pos": pos}]})

    annotation = db.annotations.find_one({  # same allele within ±50 bp
        "chr": gen_chr, "pos": {"$gte": gen_pos - 50, "$lte": gen_pos + 50},
        "ref": ref, "alt": alt, "significance": PATHOGENIC})
    if not annotation:  # fallback: any pathogenic record within ±5,000 bp
        annotation = db.annotations.find_one({
            "chr": gen_chr, "pos": {"$gte": gen_pos - 5000, "$lte": gen_pos + 5000},
            "significance": PATHOGENIC})

    return {"exists": exists > 0, "genomic_chr": gen_chr, "genomic_pos": gen_pos,
            "disease": annotation.get("disease") if annotation else None,
            "significance": annotation.get("significance") if annotation else None}

@router.get("/zkp-mutation")  # today: an alias, no proof is produced
def zkp_mutation(chr: str, pos: int, ref: str, alt: str, db=Depends(get_db)):
    return mutation_query(chr, pos, ref, alt, db)`,
    },
  ],
  results: [
    "Public source: github.com/kausikhussain/VariomeX_V1 (team fork) and github.com/kausikhussain/VeriomeX-UI (Kausik's original UI).",
    "The early UI-only version is deployed at veriome-x-ui.vercel.app. It shows the dashboards with static data and has no backend.",
    "Kausik's workflow commit 9526ea4 (15 April 2026) adds 5 route handlers, the JSON store and 3 new pages (+1,382 / −570 lines).",
    "No users, datasets, performance figures or security audits exist for this prototype, so none are shown here.",
  ],
  lessons: [
    "Name features for what they do. A button labelled 'Verify mutation (private)' that runs a plain database query promises privacy the system does not provide. Until a proof exists, the honest label is 'variant lookup'.",
    "Status text is a claim too. Marking an upload 'securely indexed & isolated' when the file was only saved to disk is the kind of wording that erodes trust in everything else on the page.",
    "Consent without identity is only a workflow. Approvals mean little while any caller can approve and the researcher's name comes from the browser, so authentication is the first real privacy feature.",
    "Connect the halves early. The upload path and the variant database were built in parallel and never joined, so an uploaded genome cannot yet be queried.",
  ],
  future: [
    "Next: real authentication, with approvals limited to the dataset's owner and researcher identity taken from the session, not the request body.",
    "Next: run the VCF importer on upload and assign a genome ID, so uploaded data becomes queryable, and only after the owner approves access.",
    "Next: move datasets, requests and the audit log from the JSON file into MongoDB, and report which match tier a variant lookup used.",
    "Planned: encrypted storage with content addressing (IPFS), a smart-contract consent registry, and a zero-knowledge proof of variant presence, none of which exist in the code today.",
  ],
  links: [
    { label: "Source on GitHub (team fork)", href: "https://github.com/kausikhussain/VariomeX_V1", kind: "github" },
    { label: "Original UI source", href: "https://github.com/kausikhussain/VeriomeX-UI", kind: "github" },
    { label: "UI prototype (frontend only)", href: "https://veriome-x-ui.vercel.app", kind: "demo" },
  ],
  kaiPrompts: [
    "What did Kausik build in VariomeX?",
    "How does the VariomeX access-request workflow work?",
    "Does VariomeX use blockchain or zero-knowledge proofs today?",
    "How does the VariomeX variant query match ClinVar annotations?",
  ],
  sources: [
    "https://github.com/kausikhussain/VariomeX_V1",
    "https://api.github.com/repos/kausikhussain/VariomeX_V1",
    "https://api.github.com/repos/kausikhussain/VariomeX_V1/contributors",
    "https://api.github.com/repos/kausikhussain/VariomeX_V1/commits?per_page=50",
    "https://api.github.com/repos/kausikhussain/VariomeX_V1/commits/9526ea4",
    "https://api.github.com/repos/kausikhussain/VariomeX_V1/commits/b360f22",
    "https://api.github.com/repos/AdamSonja/VariomeX_V1",
    "https://api.github.com/repos/AdamSonja/VariomeX_V1/contributors",
    "https://api.github.com/repos/AdamSonja/VariomeX_V1/git/trees/HEAD?recursive=1",
    "https://github.com/kausikhussain/VeriomeX-UI",
    "https://api.github.com/repos/kausikhussain/VeriomeX-UI/commits",
    "https://veriome-x-ui.vercel.app",
    "https://raw.githubusercontent.com/kausikhussain/VariomeX_V1/HEAD/variomex-app/package.json",
    "https://raw.githubusercontent.com/kausikhussain/VariomeX_V1/HEAD/variomex-app/src/lib/db.ts",
    "https://raw.githubusercontent.com/kausikhussain/VariomeX_V1/HEAD/variomex-app/src/lib/api.ts",
    "https://raw.githubusercontent.com/kausikhussain/VariomeX_V1/HEAD/variomex-app/src/app/api/upload/route.ts",
    "https://raw.githubusercontent.com/kausikhussain/VariomeX_V1/HEAD/variomex-app/src/app/api/requests/route.ts",
    "https://raw.githubusercontent.com/kausikhussain/VariomeX_V1/HEAD/variomex-app/src/app/api/data/[id]/route.ts",
    "https://raw.githubusercontent.com/kausikhussain/VariomeX_V1/HEAD/variomex-app/src/context/auth-context.tsx",
    "https://raw.githubusercontent.com/kausikhussain/VariomeX_V1/HEAD/variomex-app/src/app/login/page.tsx",
    "https://raw.githubusercontent.com/kausikhussain/VariomeX_V1/HEAD/variomex-app/src/app/dashboard/admin/page.tsx",
    "https://raw.githubusercontent.com/kausikhussain/VariomeX_V1/HEAD/variomex-app/src/app/dashboard/researcher/page.tsx",
    "https://raw.githubusercontent.com/kausikhussain/VariomeX_V1/HEAD/Query/routes/query.py",
    "https://raw.githubusercontent.com/kausikhussain/VariomeX_V1/HEAD/Query/database.py",
    "https://raw.githubusercontent.com/kausikhussain/VariomeX_V1/HEAD/vcf-db_parser/variomex_importer.py",
    "https://raw.githubusercontent.com/kausikhussain/VariomeX_V1/HEAD/vcf-db_parser/clinvar_importer.py",
    "https://raw.githubusercontent.com/kausikhussain/VariomeX_V1/HEAD/scripts/normalize_variants.py",
    "https://raw.githubusercontent.com/kausikhussain/VariomeX_V1/HEAD/App.jsx",
  ],
};
