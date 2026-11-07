# Verification: Uber Clone / RideFlow (`src/content/projects/uber-clone.ts`)

Checked on 2026-11-07 against https://github.com/kausikhussain/UberClone at HEAD. Raw files: `https://raw.githubusercontent.com/kausikhussain/UberClone/HEAD/<path>`.

| Claim on the page | Evidence |
| --- | --- |
| Solo project | Contributors API lists only `kausikhussain` (33 commits): https://api.github.com/repos/kausikhussain/UberClone/contributors |
| Not deployed | Repo homepage field is null and the README lists no deployment. The page links only the repo |
| React 19, Vite 7, TS, React Router 7, Zustand 5, Tailwind v4, Framer Motion, Axios | `client/package.json` (research digest) |
| Google Maps, not Mapbox | `client/src/components/Map.tsx` uses `@react-google-maps/api` and `VITE_GOOGLE_MAPS_KEY`. The README's Mapbox claim is wrong |
| Express 5, Socket.IO 4.8, Mongoose 9, jsonwebtoken, bcrypt | `server/package.json` (research digest) |
| REST mounts /api/auth, /api/ride, /api/driver, /api/payment | `server/server.js` |
| mongodb-memory-server fallback when MONGO_URI is unset | `server/server.js` (`connectDB`) |
| Docker Compose runs MongoDB only | `docker-compose.yml` (research digest) |
| JWT handshake auth (`io.use`) and per-user rooms | `server/sockets/socket.js` |
| JWT secret has a hardcoded fallback | `server/sockets/socket.js` (`process.env.JWT_SECRET \|\| 'supersecretjwtkey'`), shown verbatim in the snippet |
| 2dsphere index on Driver.currentLocation; GeoJSON [lng, lat] | `server/models/Driver.model.js` |
| $nearSphere, $maxDistance 5000, isAvailable: true, emit to every match | `server/sockets/socket.js` (`request_ride`) |
| First accept sets ACCEPTED; rider notified; `cancel_ride_request` broadcast to other sockets | `server/sockets/socket.js` (`driver_accept`, `socket.broadcast.emit`) |
| Accept is not conditional on status; driver not set unavailable on accept | `server/sockets/socket.js`: `findByIdAndUpdate(rideId, {status:'ACCEPTED', driverId})` with no status filter and no Driver update |
| No ownership checks on socket events | `server/sockets/socket.js`: `ride_status_update` and `driver_accept` do not compare `socket.user.id` with the ride |
| Status enum REQUESTED → … → COMPLETED / CANCELLED; driver available again on COMPLETED | `server/models/Ride.model.js`; `server/sockets/socket.js` (`ride_status_update`) |
| Location relay to rider and saved as GeoJSON point | `server/sockets/socket.js` (`driver_location_update`) |
| ID mismatch (Ride.driverId gets the User ID; driver history queries the Driver `_id`) | `server/sockets/socket.js` (`driverId: socket.user.id`) vs `server/controllers/ride.controller.js` (`Ride.find({ driverId: driver._id })`); `Ride.model.js` refs `Driver` |
| Fare = 50 + 15/km + flat 10; Euclidean × 111; client fare trusted with ₹50 floor | `server/controllers/ride.controller.js` |
| bcrypt 10 rounds; JWT {id, role} for 30 days; driver profile at sign-up | `server/controllers/auth.controller.js` (research digest) |
| Driver movement simulated (5% every 5 s from fixed coordinates) | `client/src/pages/DriverDashboard.tsx` (research digest) |
| Surge random (`Math.random() > 0.4`) | Rider dashboard (research digest) |
| Payments mocked (1.5 s timeout, COMPLETED) | `server` payment route/controller, with the comments "Simulate real payment processing delay" and "MOCK: Auto Complete" (research digest) |
| Driver earnings hardcoded | Driver dashboard (research digest) |
| Re-dispatch planned (code comment) | `server/sockets/socket.js` (`driver_reject` comment) |
| Snippet 1 | Adapted from `server/sockets/socket.js` (logging and try/catch trimmed) |
| Snippet 2 | Adapted from `server/controllers/ride.controller.js` (variables destructured) |

## Owner must confirm
- Whether to correct the README (Mapbox → Google Maps; "Payload Encryption" is really bcrypt hashing; "nearest drivers" is really "all available within 5 km").
- Whether he is comfortable with the case study naming the known gaps (unguarded accept race, missing socket authorisation, the driver ID mismatch) as lessons. They are accurate, and they show engineering judgement.
- Whether a deployment exists anywhere. None was found, so the page says "not deployed".
