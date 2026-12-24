# Smart Lab Tracker

The exported Figma Make React app, with connected screens and working local demo flows.

## Run locally

Use Node.js 22.18+ (Node 24 recommended).

```sh
npm install
npm run dev
```

Open http://localhost:8443. Expand **Demo Quick-Login** and choose **Student** or **Faculty Admin**. The regular sign-in form accepts any nonempty demo identifier and password as a student; credentials are never stored or sent anywhere.

```sh
npm run typecheck
npm test
npm run build
```

## Connected flows

- Student: sign in → campus map and searchable directory → booking demo on the selected floor → room details → wayfinding or instant booking → confirmation → My Reservations.
- Reservations: view the correct room, navigate to it, cancel a booking to release the slot, or find another room.
- Admin: manage room details and schematic layouts, browse reservations and the sample timetable, preview student screens, and return to Admin without signing out.
- URLs retain the current screen, floor, room, booking time, route step, and admin section. Browser Back/Forward and refreshing direct links work. A signed-out deep link asks for demo sign-in first.
- Bookings and room edits are saved in this browser's local storage. The selected demo role lasts for the current browser tab. If storage is blocked, the app continues in memory and displays a notice.

## Demo scope

This export uses fictional booking rooms, schedules, temperatures, occupancy, and indoor directions. The full faculty directory keeps its original campus room labels; its booking links open the separate booking schematic on the same floor. Campus labels are not silently assigned to fictional rooms.

The demo day is fixed at **1:00 PM**, with booking hours **8:00 AM–8:00 PM**. New reservations start at 1:00 PM or later, on quarter-hour boundaries, for 30, 60, or 120 minutes. Classes, existing bookings, locked rooms, and staff-marked occupied rooms block conflicting bookings.

Data is local to this browser, not shared between devices. Production university login, permissions, live sensor data, and shared reservations require a backend with server-side authorization and transactional conflict checks. Demo role selection is not authentication.

## Main source files

- `src/App.tsx`: screens and connected actions.
- `src/CampusMap.tsx`: faculty floor maps and searchable directory.
- `src/model.ts`: demo data, validation, booking and cancellation rules.
- `src/navigation.ts`: validated URL routes.
- `src/hooks.ts`: navigation, saved data, and demo session hooks.
- `tests/flows.test.mjs`: booking lifecycle and direct-link regression tests.

The original `.figma` directory and Vite integration are retained for importing the project back into Figma Make. For deployment, run `npm run build` and host `dist`; hash URLs do not need server rewrite rules.
