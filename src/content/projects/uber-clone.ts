import type { Project } from "../types";

/**
 * Uber Clone (RideFlow): rider/driver ride-booking prototype with geospatial dispatch.
 * Verified against the public repo (solo, 33 commits). Not deployed.
 * Evidence table: docs/verification/uber-clone.md
 */
export const uberClone: Project = {
  slug: "uber-clone",
  title: "Uber Clone (RideFlow)",
  tagline: "Ride dispatch on MongoDB geospatial queries and authenticated Socket.IO rooms.",
  summary:
    "A full-stack ride-booking prototype with separate rider and driver apps. Riders pick pickup and destination with Google Places, and the server finds available drivers within 5 km using a MongoDB $nearSphere query, then offers the ride to all of them over Socket.IO. The first driver to accept gets it. Payments, surge pricing and driver GPS movement are simulated.",
  categories: ["web", "realtime"],
  featured: false,
  order: 7,
  year: "2026",
  status: { label: "Prototype · not deployed", tone: "prototype" },
  accent: "#e6e1d6",
  visual: "ride-dispatch",
  visualCaption:
    "Illustrative: a ride request radiating to nearby available drivers, then locking to the first that accepts. Not a capture of the app.",

  overview:
    "RideFlow is a monorepo with a React 19 + Vite SPA and an Express 5 + Socket.IO server. The interesting part is dispatch. Drivers store their position as a GeoJSON point on a 2dsphere-indexed document. A ride request becomes a geospatial query, and every matching driver receives the offer in a private socket room. After that, ride status and driver location stream back to the rider in real time.",
  problem:
    "Matching a rider to a nearby driver is a geospatial problem, then a concurrency problem, then a real-time problem. The system has to find who is close and available, offer the ride, settle who gets it and keep the rider updated as the driver approaches.",
  whyItMatters:
    "Ride dispatch is a compact case study in event-driven backends. It combines indexing for spatial queries, authenticated push channels and a status state machine that two parties update, in a domain where everyone already knows the expected behaviour.",
  objectives: [
    "Model riders, drivers, rides and payments with clear ownership and a ride status lifecycle.",
    "Find available drivers near a pickup point with a database-level geospatial query, not application-side distance loops.",
    "Push ride offers, acceptances, status changes and driver locations over authenticated sockets.",
    "Make the project runnable with zero setup, even without a MongoDB install.",
  ],
  solution:
    "REST endpoints (auth, ride, driver, payment) sit behind a JWT middleware. Socket.IO uses the same tokens in an io.use handshake check, and each user joins a room named after their user ID. To book, the rider first creates a ride over REST (status REQUESTED) and then emits request_ride. The server runs $nearSphere with a 5,000 m limit and isAvailable: true, and emits ride_request to each matching driver's room. The first driver_accept assigns the ride, notifies the rider and tells other clients to drop the offer. Status changes and location updates then flow to the rider's room until the ride is COMPLETED.",

  role: {
    title: "Solo developer: full stack",
    team: "Solo project",
    contributions: [
      "Designed the Mongoose models (User, Driver with a 2dsphere index, Ride with a status enum, Payment) and the MVC-style Express 5 server.",
      "Implemented JWT + bcrypt authentication with rider and driver roles, and driver profile creation at sign-up.",
      "Built the Socket.IO layer: handshake authentication, per-user rooms, geospatial dispatch, ride acceptance, the status lifecycle and the driver-location relay.",
      "Built the React 19 + Vite client with Zustand stores, Google Maps search and route rendering, and separate rider and driver dashboards.",
      "Added the mongodb-memory-server fallback and a Docker Compose file for a persistent local MongoDB.",
    ],
  },

  stack: [
    { group: "Frontend", items: ["React 19", "Vite 7", "TypeScript", "React Router 7", "Zustand 5", "Tailwind CSS v4", "Framer Motion", "Axios"] },
    { group: "Maps", items: ["Google Maps JavaScript API via @react-google-maps/api", "Places Autocomplete", "DirectionsService / DirectionsRenderer"] },
    { group: "Backend", items: ["Node.js", "Express 5", "Socket.IO 4.8", "jsonwebtoken", "bcrypt"] },
    { group: "Data", items: ["MongoDB", "Mongoose 9", "2dsphere index + $nearSphere", "mongodb-memory-server"] },
    { group: "Tooling", items: ["Docker Compose (MongoDB service only)"] },
  ],

  features: [
    {
      title: "Rider and driver accounts",
      detail:
        "Registration and login with bcrypt (10 salt rounds) and a 30-day JWT carrying {id, role}. Driver sign-up also creates a profile with vehicle type, vehicle number and licence number.",
      status: "implemented",
    },
    {
      title: "Authenticated sockets with personal rooms",
      detail:
        "The socket handshake must carry a valid JWT. Each connection joins a room named after its user ID, so offers and updates can be targeted precisely.",
      status: "implemented",
    },
    {
      title: "Geospatial driver matching",
      detail:
        "A $nearSphere query over the 2dsphere-indexed Driver.currentLocation finds available drivers within 5 km of the pickup. All of them receive the offer, and the first to accept wins.",
      status: "implemented",
    },
    {
      title: "Ride lifecycle",
      detail:
        "The status moves through REQUESTED → ACCEPTED → DRIVER_EN_ROUTE → STARTED → COMPLETED (or CANCELLED). The rider is notified on every change, and the driver is marked available again on completion.",
      status: "implemented",
    },
    {
      title: "Google Maps search and routing",
      detail:
        "Places Autocomplete for pickup and destination produces [lng, lat] coordinates. The route is drawn with DirectionsService, with markers for pickup, destination and driver.",
      status: "implemented",
    },
    {
      title: "Live driver location relay",
      detail:
        "During an active ride, driver_location_update is forwarded to the rider's room and saved as a GeoJSON point on the driver document.",
      status: "implemented",
    },
    {
      title: "Driver movement",
      detail:
        "The driver marker starts at fixed coordinates and moves 5% closer to the target every 5 seconds. The browser geolocation API is not used, so the positions being relayed are synthetic.",
      status: "simulated",
    },
    {
      title: "Fare estimate",
      detail:
        "₹50 base + ₹15/km + a flat ₹10 time charge. Distance is a Euclidean approximation (degrees × 111), not road distance. A fare computed on the client is accepted with only a ₹50 floor.",
      status: "prototype",
    },
    {
      title: "Surge pricing",
      detail: "Surge is toggled randomly when the page loads (Math.random() > 0.4), not derived from demand.",
      status: "simulated",
    },
    {
      title: "Payments",
      detail:
        "POST /api/payment/process waits 1.5 s and records a COMPLETED payment. No payment gateway is connected, and the rider UI has no payment step.",
      status: "simulated",
    },
    {
      title: "Driver earnings and stats",
      detail: "The figures on the driver dashboard are hardcoded display values.",
      status: "simulated",
    },
    {
      title: "Re-dispatch after rejection",
      detail:
        "driver_reject is only logged today. A code comment notes the intent to widen the search when every driver declines.",
      status: "planned",
    },
    {
      title: "Zero-config local database",
      detail:
        "If MONGO_URI is unset, the server starts an in-memory MongoDB with mongodb-memory-server, so the app runs without any database install.",
      status: "implemented",
    },
  ],

  architecture: {
    caption:
      "Two SPAs share one API. REST creates state, authenticated sockets move it, and the 2dsphere index decides who gets offered the ride.",
    groups: [
      { id: "client", label: "React client" },
      { id: "gateway", label: "Auth" },
      { id: "server", label: "Express 5 + Socket.IO" },
      { id: "data", label: "MongoDB" },
    ],
    nodes: [
      { id: "rider", label: "Rider dashboard", sub: "Places search · route · live driver", group: "client", x: 8, y: 22 },
      { id: "driver", label: "Driver dashboard", sub: "online toggle · accept · status", group: "client", x: 8, y: 78 },
      { id: "stores", label: "Zustand stores", sub: "auth · ride · toast", group: "client", x: 28, y: 50 },
      { id: "jwt", label: "JWT guard", sub: "protect middleware · io.use handshake", group: "gateway", x: 48, y: 50 },
      { id: "rest", label: "REST API", sub: "/auth /ride /driver /payment", group: "server", x: 68, y: 22 },
      { id: "io", label: "Dispatch sockets", sub: "per-user rooms · ride events", group: "server", x: 68, y: 78 },
      { id: "db", label: "Users · Rides · Payments", sub: "status enum · [lng, lat] points", group: "data", x: 91, y: 22 },
      { id: "geo", label: "Drivers (2dsphere)", sub: "$nearSphere ≤ 5 km · isAvailable", group: "data", x: 91, y: 78 },
    ],
    edges: [
      { from: "rider", to: "stores", label: "state", kind: "data" },
      { from: "driver", to: "stores", label: "state", kind: "data" },
      { from: "stores", to: "jwt", label: "Bearer token / handshake auth", kind: "control" },
      { from: "jwt", to: "rest", label: "authorised requests", kind: "data" },
      { from: "jwt", to: "io", label: "authenticated socket", kind: "stream" },
      { from: "rest", to: "db", label: "create ride (REQUESTED)", kind: "data" },
      { from: "io", to: "geo", label: "nearby available drivers", kind: "data" },
      { from: "io", to: "driver", label: "ride_request", kind: "stream" },
      { from: "io", to: "rider", label: "ride_accepted · driver_location", kind: "stream" },
    ],
  },

  workflow: [
    {
      title: "Sign up with a role",
      detail: "Users register as a rider or a driver. Drivers also enter vehicle and licence details, which create their Driver profile.",
    },
    {
      title: "Driver goes online",
      detail:
        "The driver toggles availability and reports a location, which is stored as a GeoJSON point on the 2dsphere-indexed Driver document.",
    },
    {
      title: "Rider requests a ride",
      detail:
        "The rider picks pickup and destination with Places Autocomplete and sees the route and fare estimate. A REST call creates the ride as REQUESTED, then request_ride is emitted.",
    },
    {
      title: "Server dispatches",
      detail:
        "The server queries available drivers within 5 km of the pickup and emits ride_request to each driver's private room.",
    },
    {
      title: "First accept wins",
      detail:
        "The first driver_accept writes the driver onto the ride and sets ACCEPTED. The rider receives ride_accepted, and other clients receive cancel_ride_request.",
    },
    {
      title: "Trip in progress",
      detail:
        "The driver moves the ride through DRIVER_EN_ROUTE, STARTED and COMPLETED while location updates stream to the rider's room. On COMPLETED, the server marks the driver available again.",
    },
  ],

  decisions: [
    {
      title: "Let the database answer “who is nearby?”",
      context: "Matching needs the set of available drivers within a radius of an arbitrary pickup point.",
      choice:
        "Store driver positions as GeoJSON points with a 2dsphere index and query them with $nearSphere plus $maxDistance: 5000 and isAvailable: true.",
      tradeoff:
        "The query is indexed and spherical, and no distance loop is needed in Node. In return, every coordinate must follow GeoJSON's [lng, lat] order, and the 5 km radius is fixed instead of expanding when nobody is close.",
    },
    {
      title: "Broadcast the offer, first accept wins",
      context: "A ride can go to one driver at a time in sequence, or to many at once.",
      choice: "Emit ride_request to every matching driver's room in parallel, and let the first driver_accept claim the ride.",
      tradeoff:
        "Acceptance is fast with no sequential timeouts. However, the accept update does not check that the ride is still REQUESTED, and the driver is not marked unavailable on accept. Two near-simultaneous accepts can both succeed, and a busy driver can still receive offers.",
    },
    {
      title: "One identity for REST and sockets",
      context: "Both channels need to know who the caller is and route private events to them.",
      choice:
        "Reuse the REST JWT in the Socket.IO handshake (io.use), and join each socket to a room named after its user ID.",
      tradeoff:
        "Targeted pushes become a one-liner (io.to(userId)). Authentication is shared, but authorisation is not: the socket handlers do not check that the caller owns the ride they are accepting or updating.",
    },
    {
      title: "In-memory MongoDB fallback",
      context: "A database install is the most common reason a cloned full-stack project never runs.",
      choice:
        "If MONGO_URI is missing, start mongodb-memory-server and connect to that. Docker Compose provides a persistent MongoDB for anyone who wants one.",
      tradeoff:
        "The project runs straight after cloning, but data disappears on every restart. The Compose file only containerises MongoDB, not the app.",
    },
  ],

  challenges: [
    {
      problem: "Ride offers must reach only nearby, available drivers, and only those drivers.",
      solution:
        "Combining the geospatial query with per-user socket rooms means the server picks recipients in the database and addresses each one directly. There is no global broadcast followed by client-side filtering.",
    },
    {
      problem: "When one driver accepts, other drivers' screens still show the offer.",
      solution:
        "The accept handler broadcasts cancel_ride_request with the ride ID to every other connected socket, so other drivers' clients can clear that offer.",
    },
    {
      problem: "A live 'driver approaching' view needs moving coordinates, but development has no driver device on the road.",
      solution:
        "The driver client interpolates its marker toward the target on a timer and emits real driver_location_update events. The relay path is real, and the movement is explicitly simulated.",
    },
    {
      problem: "A fare must be shown before a route exists on the server.",
      solution:
        "The server can compute a fare from base, per-km and time components. The current distance is a planar approximation and a client-supplied fare is trusted, both of which are documented as simplifications.",
    },
  ],

  snippets: [
    {
      title: "Authenticated sockets and geospatial dispatch",
      language: "javascript",
      source: "server/sockets/socket.js",
      code: `io.use((socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error("Authentication error"));
    socket.user = jwt.verify(token, process.env.JWT_SECRET || "supersecretjwtkey");
    next();
  } catch {
    next(new Error("Authentication error"));
  }
});
io.on("connection", (socket) => {
  socket.join(socket.user.id); // personal room for targeted pushes
  socket.on("request_ride", async (rideData) => {
    const drivers = await Driver.find({
      isAvailable: true,
      currentLocation: {
        $nearSphere: {
          $geometry: { type: "Point", coordinates: rideData.pickupLocation.coordinates }, // [lng, lat]
          $maxDistance: 5000, // metres
        },
      },
    });
    drivers.forEach((d) => io.to(d.userId.toString()).emit("ride_request", rideData));
  });
});`,
    },
    {
      title: "The fare model, simplifications included",
      language: "javascript",
      source: "server/controllers/ride.controller.js",
      code: `const calculateFare = (distanceInKm) => {
  const baseFare = 50;
  const ratePerKm = 15;
  const timeCharge = 10; // flat, not time-based
  return Math.round(baseFare + distanceInKm * ratePerKm + timeCharge);
};

// Planar approximation "for testing": degrees × 111 ≈ km
const getDistance = ([lng1, lat1], [lng2, lat2]) =>
  Math.sqrt((lng1 - lng2) ** 2 + (lat1 - lat2) ** 2) * 111;

const calcDistance = distance || getDistance(pickupLocation.coordinates, destination.coordinates);
// A client fare (e.g. with surge) is accepted with a ₹50 floor.
const fare = req.body.fare ? Math.max(50, req.body.fare) : calculateFare(calcDistance);`,
    },
  ],

  results: [
    "Source public at github.com/kausikhussain/UberClone; the GitHub contributors list shows a single author.",
  ],
  lessons: [
    "Spatial indexes turn a matching algorithm into a query. Most of the remaining complexity is concurrency, not geometry.",
    "Authentication at the socket handshake is only half the job. Every event that mutates a ride also needs an ownership check.",
    "First-accept-wins needs an atomic conditional update (status: REQUESTED → ACCEPTED in one findOneAndUpdate), or it becomes 'every accept wins'.",
    "Keep one canonical identifier per actor. The accept handler stores the user ID in Ride.driverId while driver history queries by the Driver profile ID. A typed schema or an integration test would catch that kind of drift.",
    "Documentation drifts too: the README still describes Mapbox while the code uses Google Maps.",
  ],
  future: [
    "Planned: atomic, status-conditional acceptance, and marking the driver unavailable in the same write.",
    "Planned: ownership checks on every socket event, and removing the hardcoded JWT secret fallback.",
    "Planned: re-dispatch with a widening radius when every driver declines.",
    "Planned: real driver location from navigator.geolocation, and road distance and duration from a distance-matrix API for fares.",
    "Planned: a real payment gateway in test mode, with server-side fare calculation only.",
  ],
  links: [{ label: "Source on GitHub", href: "https://github.com/kausikhussain/UberClone", kind: "github" }],
  kaiPrompts: [
    "How does RideFlow find nearby drivers?",
    "What happens when two drivers accept the same ride?",
    "Which parts of the Uber clone are simulated?",
    "How are the REST API and Socket.IO secured in this project?",
  ],
  sources: [
    "https://github.com/kausikhussain/UberClone",
    "https://api.github.com/repos/kausikhussain/UberClone/contributors",
    "https://raw.githubusercontent.com/kausikhussain/UberClone/HEAD/server/sockets/socket.js",
    "https://raw.githubusercontent.com/kausikhussain/UberClone/HEAD/server/server.js",
    "https://raw.githubusercontent.com/kausikhussain/UberClone/HEAD/server/models/Driver.model.js",
    "https://raw.githubusercontent.com/kausikhussain/UberClone/HEAD/server/models/Ride.model.js",
    "https://raw.githubusercontent.com/kausikhussain/UberClone/HEAD/server/controllers/ride.controller.js",
  ],
};
