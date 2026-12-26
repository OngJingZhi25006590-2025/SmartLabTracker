# Smart Lab Tracker — FSKTM

React + Vite frontend with a Node.js server and a SQLite account/booking database.

**Live website: [Open SmartLabTracker](https://smartlabtracker-fsktm.onrender.com/SmartLabTracker/fsktm/)**

The app is hosted on Render and works on phones, tablets, and laptops while the developer's computer is off. This is the Free-plan testing deployment; its first load after idle time can be slower, and SQLite test records can reset after sleep, restarts, or redeploys. See the [deployment guide](docs/deployment.md).

The integrated simulator adds multi-floor shortest-path routing, next-class guidance from student enrollments, live simulated comfort/occupancy/lock overlays, swipe booking, temporary access passes, and an admin operations center.

- [Feature walkthrough and testing scenarios](docs/feature-guide.md)
- [WIA2006 FDD, Context Diagram, DFD, and ERD](docs/system-models.md)
- [Simulator API and integration boundaries](docs/integration-contracts.md)
- [Public website deployment and phone testing](docs/deployment.md)

## Run locally

Use Node.js **22.18+**, preferably Node 24.

```sh
npm install
npm run dev
```

Open **http://localhost:8443/SmartLabTracker/fsktm/**. The root address redirects to this path. Development startup creates the database and adds the testing accounts below if they do not already exist. Set `SEED_TEST_USERS=0` to disable automatic testing-account creation.

The password placeholder is **Enter your password**. Sign-in checks the database; there is no Quick-Login button or arbitrary-password bypass.

## Testing accounts

These are intentionally published example credentials, not a university student roster.

| Matric number | Password | Account |
| --- | --- | --- |
| 25006590 | SmartLab1 | Test Student 1 |
| 25006591 | SmartLab2 | Test Student 2 |
| 25006592 | SmartLab3 | Test Student 3 |
| 90000001 | FacultyLab1 | Test Faculty Admin |

The student examples also accept `<matric number>@siswa.um.edu.my`. This is an alias in this database; the app does not authenticate against the university email service.

```sh
npm run db:seed
```

This command adds missing examples without resetting an existing account's password or role. Production startup does **not** seed these accounts unless `SEED_TEST_USERS=1` is explicitly set.

## Database and adding the matric-number list

The database is created at **`data/smartlab.sqlite`**. Set `SMARTLAB_DB_PATH` to use another persistent location. Its tables contain:

- `users`: unique matric number, optional unique email, name, salted password hash, role, active flag, and creation time.
- `sessions`: hashed session tokens, user IDs, and expiry times.
- `login_attempts`: sign-in rate-limit counters.
- `app_state`: shared room inventory and reservations, updated inside SQLite transactions.
- `rooms`, `reservations`, `location_nodes`, `location_edges`, `class_schedule`, `enrollments`, `room_rules`, `facility_permissions`, `maintenance_blocks`, `sensor_readings`, `sensor_history`, `room_locks`, `access_passes`, `lock_events`, `audit_events`, and timetable sync/settings tables support the integrated workflows. The legacy state projection and normalized room/reservation records are written together.

Only the four examples above are included. To add your authorized matric-number list, put the records in a private JSON file outside the repository:

```json
[
  {
    "matricNo": "25006593",
    "name": "Example Student",
    "password": "ChooseAUniquePassword",
    "email": "25006593@siswa.um.edu.my",
    "role": "Student"
  }
]
```

```sh
npm run db:import -- "C:/private/private-accounts.json"
```

Roles are `Student` or `Faculty Admin`; omitted roles default to `Student`. Existing matric numbers are skipped, and passwords are hashed before insertion. Database files and files named `private-accounts*.json` are excluded from Git. No database file is published with the source.

Passwords use salted scrypt with N=131072, r=8, p=1, following the [OWASP password-storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Sessions use HttpOnly, SameSite cookies and expire after eight hours. Logout invalidates the server session. Roles and reservation ownership are enforced by the server.

## Connected screens

- Sign in → Explore FSKTM → Book a space → room details → directions or booking → confirmation → My bookings.
- The campus page puts search above the map, filters places by type, and shows a selected-place card. On desktop, the map and room list sit side by side. Map, Book a space, and My bookings use the same student navigation.
- Every screen uses the map's shared responsive frame, page spacing, light background, and card styling. Sign-in, room browsing, booking, reservations, directions, timetable, environment, and admin pages all expand to the same desktop width. Signed-in screens share one header; student navigation is available throughout the student flow, including directions and booking.
- Phone screens use the full width, iPad/tablet screens use a fluid frame, and laptop screens retain the wider desktop layout. Faculty polygons and labels were checked against the latest linked Figma Make preview; the Block B ground-floor curves are updated. Student room browsing uses that faculty plan instead of the six-room schematic. Extra simulated rooms are listed separately when they have no verified position on the faculty plan.
- My bookings shows the signed-in account's reservations. Accounts can cancel their own reservations; faculty admins can manage all reservations.
- Admins can edit rooms and floor layouts, filter the sample timetable, preview the selected room as a student, and return to Admin.
- Screen, floor, room, booking time, indoor route step, and admin section remain in the URL. Back/Forward, refresh, and signed-out deep links work.
- Bookings and room edits are shared through SQLite. Screens refresh when the window regains focus. The server checks the latest booking state before confirming a reservation.
- Signed-in screens also refresh every two seconds. Simulated sensors update every five seconds. Timetable verification runs on startup and every 30 seconds.
- Student accounts can choose a start point, request the current/next enrolled class venue, and follow an actual shortest-path calculation over the sample graph. Lifts, stairs, bridges, and no-route results are supported.
- The admin Operations center manages maintenance blockouts, explicit conflict overrides, class enrollments, room rules, facility permissions, sensor/lock simulation, alerts, utilization, peak hours, and CSV exports.

## Build, test, and run the server

```sh
npm run typecheck
npm test
npm run build
npm start
```

`npm start` serves the app and API at **`/SmartLabTracker/fsktm/`**, on port 8443 by default. `PORT` and `HOST` configure the listener. Behind an HTTPS proxy, set `PUBLIC_ORIGIN` to the external origin, such as `https://your-host.example` (without a trailing slash), so origin checks and Secure cookies match the public address. Keep `SMARTLAB_DB_PATH` on persistent storage and use a fresh production database populated with your private account list.

This version needs the Node.js server. Uploading only `dist` to static hosting does not provide the account/database API. The `.figma` assets are retained, but a static Figma-published preview cannot run this backend.

## Room-data scope

Account sign-in and database storage are implemented. Availability, schedules, temperatures, occupancy, and indoor directions still use the sample dataset from the export. The full campus directory retains its original labels and opens the separate booking schematic on the same floor.

The sample day starts at **1:00 PM** and is adjustable in Operations → Simulator. Booking hours end at **8:00 PM**. New bookings use quarter-hour start times and durations of 30, 60, or 120 minutes, subject to room rules. Classes, reservations, maintenance, permissions, buffers, locked rooms, and staff-marked occupied rooms are checked on the server.

Pass codes are hashed in SQLite, bound to the reservation owner, and valid only within the simulated reservation window. Cancellations, revoked access, maintenance, expiry, and backwards clock resets prevent simulated access. No physical door is operated.

## Source files

- `src/App.tsx`, `src/CampusMap.tsx`: screens and actions.
- `src/FacultyPlan.tsx`: selectable faculty floor plans used in room browsing and faculty management. The separate sample-layout editing preview retains the existing room-coordinate controls.
- `src/api.ts`, `src/hooks.ts`: account sessions and API-backed state.
- `src/model.ts`, `src/navigation.ts`: room rules and URL routes.
- `src/campus.ts`, `src/routing.ts`, `src/RouteView.tsx`: floor geometry, corridor graph, and turn-by-turn directions.
- `src/EnvironmentCard.tsx`, `src/CampusActivity.tsx`: comfort/occupancy comparison and personal timetable.
- `src/SwipeBookingCard.tsx`, `src/AccessPass.tsx`: gesture booking and simulated mobile access.
- `src/AdminControlCenter.tsx`, `server/platform.mjs`: campus operations and simulation API.
- `server/database.mjs`, `server/backend.mjs`: SQLite schema, hashing, sessions, API, and permissions.
- `server/start.mjs`: production HTTP server.
- `scripts/seed-users.mjs`, `scripts/import-users.mjs`: account setup.
- `tests/accounts.test.mjs`, `tests/flows.test.mjs`, `tests/platform.test.mjs`, `tests/deployment.test.mjs`: 34 account, permission, booking, routing, timetable, maintenance, environment, access-control, and production-hosting tests.
