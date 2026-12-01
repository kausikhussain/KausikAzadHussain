import type { Project } from "../types";

/**
 * TripSync — real-time collaborative group-trip checklist.
 * Verified against the public repo (solo, 10 commits) and the live Vercel deployment.
 * Evidence table: docs/verification/tripsync.md
 */
export const tripsync: Project = {
  slug: "tripsync",
  title: "TripSync",
  tagline: "A shared trip checklist where every change reaches the whole group as it happens.",
  summary:
    "A real-time collaborative checklist for group trips. Travellers join with a 6-character trip code, then add, claim and check off packing items, log expenses and follow a shared activity feed. Every change goes through an Express + Socket.IO server and is pushed to everyone in the trip.",
  categories: ["web", "realtime"],
  featured: false,
  order: 6,
  year: "2026",
  status: { label: "Live", tone: "live" },
  accent: "#f5b84b",
  visual: "realtime-sync",
  visualCaption:
    "Illustrative: several clients converging on one shared checklist through a server-side room. Not a capture of the live app.",

  overview:
    "TripSync is a focused tool: one shared checklist per trip, not a full travel platform. A trip is a single MongoDB document holding its members, packing items, expenses and an activity log. The Next.js client joins a Socket.IO room named after the trip code. When someone adds, checks off, assigns or deletes something, the server updates the document, writes an activity entry and broadcasts the change to the room. Each client's Zustand store then applies it.",
  problem:
    "Group trips are usually coordinated in a chat thread. The packing list ends up scattered across messages and nobody knows who is bringing the charger. Expenses go in a separate note, and the latest state is whatever the most recent screenshot showed.",
  whyItMatters:
    "Coordination tools only help if everyone is looking at the same state. A shared list that updates live, with no sign-up step, removes the two usual points of friction: getting people onto the tool, and trusting that what they see is current.",
  objectives: [
    "Let a group get started in seconds: create a trip, share a short code or QR, join by name with no account.",
    "Keep every connected client's checklist, expenses and activity feed identical without manual refresh.",
    "Make ownership visible: who added an item, who claimed it and who checked it off.",
    "Keep the server the single source of truth so a reload or reconnect always restores the real state.",
  ],
  solution:
    "A monorepo with a Next.js 16 client and an Express + Socket.IO server. REST endpoints handle the infrequent operations (create, join, fetch and delete a trip). Everything collaborative goes over sockets. The client emits seven events (join_trip, add_item, toggle_item, assign_item, delete_item, add_expense, delete_expense). The server answers with eight broadcasts, including item_added, item_checked, expense_added and activity_logged. Client reducers ignore anything they have already applied, so the sender's own echoed event is harmless. Zustand's persist middleware keeps the current trip and member identity in localStorage, so a reload rejoins the room automatically.",

  role: {
    title: "Solo developer: product, frontend, backend and deployment",
    team: "Solo project",
    contributions: [
      "Designed the trip data model: one Mongoose document with embedded members, items, expenses and a capped activity log.",
      "Built the Express REST routes for creating, joining, fetching and deleting trips, including 6-character trip-code generation.",
      "Wrote the Socket.IO event layer: a room per trip, server-side mutations and broadcasts, and activity logging on every change.",
      "Built the Next.js client: the useSocket hook that maps server events to store actions, plus a persisted Zustand store with duplicate-safe reducers.",
      "Added the finishing features: a live progress bar with a completion celebration, a QR invite, PDF export and a connection-status indicator.",
      "Deployed the frontend to Vercel.",
    ],
  },

  stack: [
    { group: "Frontend", items: ["Next.js 16 (App Router)", "React 19", "TypeScript", "Tailwind CSS v4", "shadcn/ui + Radix UI", "Framer Motion", "next-themes"] },
    { group: "State & real-time", items: ["Zustand 5 (persist middleware)", "socket.io-client 4.8", "Socket.IO 4.7"] },
    { group: "Backend & data", items: ["Node.js", "Express 4", "MongoDB", "Mongoose 7"] },
    { group: "Utilities", items: ["qrcode.react", "html2pdf.js", "canvas-confetti", "date-fns"] },
    { group: "Hosting", items: ["Vercel (frontend)", "Render (configured server URL)"] },
  ],

  features: [
    {
      title: "Create and join by trip code",
      detail:
        "POST /api/trip/create generates a 6-character uppercase hex code and an admin member ID. POST /api/trip/join adds a member and rejects names already used in that trip (case-insensitive).",
      status: "implemented",
    },
    {
      title: "Room-per-trip live sync",
      detail:
        "Each trip is a Socket.IO room. Item, assignment, expense and activity changes are written to MongoDB and then broadcast to every client in the room.",
      status: "implemented",
    },
    {
      title: "Packing checklist with claiming",
      detail:
        "Items are grouped into Clothes, Electronics, Essentials and Documents. Members can claim (self-assign) an item, and the list records who added it and who checked it off.",
      status: "implemented",
    },
    {
      title: "Expense log",
      detail:
        "A shared list of expenses (description, amount, payer, date) that the admin or the payer can delete. It is a log only: there is no splitting or settlement, and the currency symbol is fixed.",
      status: "implemented",
    },
    {
      title: "Shared activity feed",
      detail:
        "Every mutation writes a human-readable entry to the trip document. The feed keeps the 100 most recent entries and streams new ones live.",
      status: "implemented",
    },
    {
      title: "Live packing progress",
      detail: "A checked/total progress bar that updates with every toggle, with a confetti and toast celebration at 100%.",
      status: "implemented",
    },
    {
      title: "QR invite and PDF export",
      detail:
        "The invite dialog renders a QR code that links to /join?id=<code>. The dashboard can be exported to PDF with html2pdf.js, which is loaded on demand.",
      status: "implemented",
    },
    {
      title: "Session restore and connection indicator",
      detail:
        "The current trip and member identity are persisted in localStorage, and the room is rejoined on every socket connect. A 'Live Sync Active' / 'Connecting…' badge follows the socket state.",
      status: "implemented",
    },
    {
      title: "Online presence dots",
      detail:
        "The Travelers panel shows everyone as online. The code assumes presence and does not track it, so this is a visual mock.",
      status: "simulated",
    },
    {
      title: "Admin-only actions",
      detail:
        "Trip deletion checks that the caller's member ID matches the creator, and the UI limits who can delete items and expenses. There is no authentication behind these checks. Member IDs are held by the client, so they are a UX guard, not a security boundary.",
      status: "prototype",
    },
  ],

  architecture: {
    caption:
      "REST handles the rare operations. Everything collaborative is a socket event that the server applies to one Trip document and broadcasts to the trip's room.",
    groups: [
      { id: "client", label: "Next.js client" },
      { id: "server", label: "Express + Socket.IO server" },
      { id: "data", label: "MongoDB" },
    ],
    nodes: [
      { id: "ui", label: "Trip dashboard", sub: "App Router pages · create / join / trip", group: "client", x: 8, y: 22 },
      { id: "store", label: "useTripStore", sub: "Zustand + persist · idempotent reducers", group: "client", x: 8, y: 78 },
      { id: "hook", label: "useSocket", sub: "server events → store actions", group: "client", x: 32, y: 50 },
      { id: "rest", label: "REST /api/trip", sub: "create · join · fetch · delete", group: "server", x: 60, y: 16 },
      { id: "sock", label: "tripSocket.js", sub: "room per trip · 7 events in, 8 out", group: "server", x: 60, y: 56 },
      { id: "log", label: "logActivity", sub: "prepend entry · cap at 100", group: "server", x: 66, y: 88 },
      { id: "db", label: "Trip document", sub: "members · items · expenses · activities", group: "data", x: 90, y: 40 },
    ],
    edges: [
      { from: "ui", to: "rest", label: "create / join (HTTP)", kind: "data" },
      { from: "ui", to: "hook", label: "user actions", kind: "control" },
      { from: "hook", to: "sock", label: "emit add_item, toggle_item…", kind: "stream" },
      { from: "rest", to: "db", label: "insert / find by tripId", kind: "data" },
      { from: "sock", to: "db", label: "read · mutate · save", kind: "data" },
      { from: "sock", to: "log", label: "on every change", kind: "control" },
      { from: "sock", to: "hook", label: "broadcast to trip room", kind: "stream" },
      { from: "hook", to: "store", label: "apply if not seen", kind: "data" },
      { from: "store", to: "ui", label: "render", kind: "data" },
    ],
  },

  workflow: [
    {
      title: "Create a trip",
      detail:
        "The organiser enters a trip name, dates and their own name. The server returns a 6-character code and an admin member ID, and the client stores both.",
    },
    {
      title: "Invite the group",
      detail: "Share the code, or show the QR code that deep-links to the join page with the code pre-filled.",
    },
    {
      title: "Join and sync",
      detail:
        "Each traveller joins by name. Their client connects to the socket server and emits join_trip. The server adds them to the room and announces the join in the activity feed.",
    },
    {
      title: "Collaborate",
      detail:
        "Adding, claiming, checking off or logging an expense emits one event. The server updates the Trip document, records an activity and broadcasts it, and every store applies the change.",
    },
    {
      title: "Wrap up",
      detail:
        "Once every item is checked, the progress bar completes and the celebration fires. The dashboard can be exported to PDF for offline reference.",
    },
  ],

  decisions: [
    {
      title: "One embedded document per trip",
      context:
        "A trip's members, items, expenses and activity are always read together and never shared across trips.",
      choice:
        "Model the trip as one Mongoose document with embedded arrays and a unique tripId index, instead of separate collections joined at read time.",
      tradeoff:
        "Loading a trip is a single query. However, every socket handler does a read-modify-save of the whole document, so two edits landing at the same moment can overwrite each other. Atomic operators ($push, positional $set) would close that gap.",
    },
    {
      title: "Server-authoritative broadcast, duplicate-safe client",
      context: "Clients need to agree on state even when events arrive out of order or are echoed back to the sender.",
      choice:
        "Clients do not apply optimistic updates. They emit an intent and apply only what the server broadcasts. Store reducers skip any item, expense, member or activity ID they already hold.",
      tradeoff:
        "State stays consistent and echoes are harmless, but each action costs one round-trip before it appears. There is no offline queue, so actions made while disconnected are lost.",
    },
    {
      title: "No accounts: identity is a member ID",
      context: "The goal was zero-friction joining for a group that will use the tool for a few days.",
      choice:
        "Issue a random member ID at create or join time and persist it on the client. The admin role is a flag on the member record.",
      tradeoff:
        "Joining takes seconds. However, there is no authentication, and the trip fetch endpoint returns every member ID, including the creator's. Admin-only actions can therefore be spoofed, so they are a UX convention rather than access control.",
    },
    {
      title: "Short hex codes for trips",
      context: "Trip codes are typed by hand or scanned, so they must be short.",
      choice:
        "Generate codes with crypto.randomBytes(3) as 6 uppercase hex characters (about 16.7 million values), with uniqueness enforced by the MongoDB unique index.",
      tradeoff:
        "The codes are easy to read aloud. Collisions are rare at this scale but are not retried: a clash fails the create request instead of generating a new code.",
    },
  ],

  challenges: [
    {
      problem:
        "Because the server broadcasts to the whole room, the sender receives its own change back. A naive reducer would add the item twice.",
      solution:
        "Every server-created entity carries a prefixed ID (item_, exp_, act_, mem_). Reducers return the previous state unchanged when that ID is already present, which makes every event idempotent.",
    },
    {
      problem: "An activity entry for every action would make the trip document grow without bound.",
      solution:
        "A logActivity helper prepends each new entry and drops the oldest once the log passes 100 entries, so the document stays a predictable size.",
    },
    {
      problem: "After a page reload or a network drop, the client lost its trip context and its room membership.",
      solution:
        "Zustand persist keeps currentTrip and currentUser in localStorage (connection state is excluded). The socket hook re-emits join_trip on every connect event, so reconnecting restores both identity and room.",
    },
    {
      problem: "With name-only joining, two people called 'Rahul' would be impossible to tell apart in the feed.",
      solution: "The join route rejects a name that already exists in the trip (case-insensitive) before creating the member.",
    },
  ],

  snippets: [
    {
      title: "Server: apply, log, broadcast",
      language: "javascript",
      source: "server/sockets/tripSocket.js",
      code: `const logActivity = (trip, text) => {
  const act = { activityId: \`act_\${crypto.randomUUID().slice(0, 8)}\`, text, timestamp: new Date() };
  trip.activities.unshift(act);
  if (trip.activities.length > 100) trip.activities.pop(); // keep last 100
  return act;
};

socket.on("add_item", async ({ tripId, itemName, category, addedBy }) => {
  const trip = await Trip.findOne({ tripId });
  if (!trip) return;

  const newItem = {
    itemId: \`item_\${crypto.randomUUID().slice(0, 8)}\`,
    itemName,
    category: category || "Essentials",
    addedBy,
    checked: false,
  };
  const act = logActivity(trip, \`\${addedBy} added a new item: \${itemName}\`);
  trip.items.push(newItem);
  await trip.save();

  io.to(tripId).emit("item_added", newItem);   // whole room, sender included
  io.to(tripId).emit("activity_logged", act);
});`,
    },
    {
      title: "Client: idempotent store reducer",
      language: "typescript",
      source: "client/store/useTripStore.ts",
      code: `export const useTripStore = create<TripState>()(
  persist(
    (set) => ({
      // ...
      addItem: (item) =>
        set((state) => {
          if (!state.currentTrip) return state;
          // The sender receives its own broadcast: skip anything already applied.
          if (state.currentTrip.items.find((i) => i.itemId === item.itemId)) return state;
          return {
            currentTrip: { ...state.currentTrip, items: [...state.currentTrip.items, item] },
          };
        }),
      // ...
    }),
    {
      name: "tripsync-storage",
      // Persist identity and trip, never the transient connection flag.
      partialize: (s) => ({ currentTrip: s.currentTrip, currentUser: s.currentUser }),
    },
  ),
);`,
    },
  ],

  results: [
    "Deployed at https://trip-sync-omega.vercel.app (frontend on Vercel).",
    "Source public at github.com/kausikhussain/TripSync; the GitHub contributors list shows a single author.",
  ],
  lessons: [
    "Broadcasting the server's version of every change and making reducers idempotent is a simple, robust way to keep many clients consistent.",
    "Read-modify-save on a shared document is fine for a demo but is a real lost-update risk under concurrency. Atomic update operators should have been the default.",
    "'No sign-up' and 'admin-only' pull against each other. Without some verifiable identity, permissions are only suggestions.",
    "Keeping documentation in step with the code matters: the README still says Next.js 14 while the client runs Next.js 16.",
  ],
  future: [
    "Planned: replace read-modify-save with atomic MongoDB updates so concurrent edits cannot overwrite each other.",
    "Planned: real presence based on socket join and disconnect tracking per room, replacing the mocked online dots.",
    "Planned: signed member tokens issued at join time, so admin actions and socket events can be authorised server-side.",
    "Planned: expense splitting with per-member balances and a configurable trip currency.",
  ],
  links: [
    { label: "Live app", href: "https://trip-sync-omega.vercel.app", kind: "live" },
    { label: "Source on GitHub", href: "https://github.com/kausikhussain/TripSync", kind: "github" },
  ],
  kaiPrompts: [
    "How does TripSync keep every traveller's checklist in sync?",
    "Why does TripSync store a whole trip in one MongoDB document?",
    "What is simulated or missing in TripSync?",
    "How would you add real authentication to TripSync?",
  ],
  sources: [
    "https://github.com/kausikhussain/TripSync",
    "https://trip-sync-omega.vercel.app",
    "https://api.github.com/repos/kausikhussain/TripSync/contributors",
    "https://raw.githubusercontent.com/kausikhussain/TripSync/HEAD/server/sockets/tripSocket.js",
    "https://raw.githubusercontent.com/kausikhussain/TripSync/HEAD/server/routes/tripRoutes.js",
    "https://raw.githubusercontent.com/kausikhussain/TripSync/HEAD/client/store/useTripStore.ts",
    "https://raw.githubusercontent.com/kausikhussain/TripSync/HEAD/client/hooks/useSocket.ts",
  ],
};
