# Public website deployment

This app needs its Node.js server for accounts, reservations, routing, and campus operations. The server serves both `dist` and the API. A static GitHub Pages deployment alone cannot run these features.

## Current Render website

- [Open SmartLabTracker](https://smartlabtracker-fsktm.onrender.com/SmartLabTracker/fsktm/)
- [Manage the service in Render](https://dashboard.render.com/web/srv-dcnogqf40ujc73fpho3g)

The current `smartlabtracker-fsktm` service runs on the **Free** plan in **Singapore**, using the GitHub repository's `main` branch. It was created directly as a Node web service with the build/start commands and environment variables represented in `render.yaml`. The server runs on Render independently of the developer's laptop.

Sign-in, the HTTPS session, frontend assets, all 36 room records, personal timetable data, and indoor routing were verified on the hosted service. The initial hosted source commit is `68f5ed28fadb3d16a48faf14e16ea453d317074b`.

## Deploy another copy on Render

The repository includes `render.yaml` for a Free Node web service. Connect this repository to Render and create a Blueprint from `main`:

1. Open [Render's Blueprint deployment](https://render.com/deploy?repo=https://github.com/OngJingZhi25006590-2025/SmartLabTracker).
2. Sign in and review the `smartlabtracker-fsktm` web service with the **Free** compute plan.
3. Deploy, then use the exact HTTPS URL returned by Render. The root redirects to `/SmartLabTracker/fsktm/`.

The configuration builds with `npm ci --include=dev && npm run build`, starts with `npm start`, and checks `/healthz`. Node is pinned to the locally tested version. The server uses Render's `PORT` and `RENDER_EXTERNAL_URL` for its listener and same-origin checks; HTTPS sessions receive Secure cookies. If using a custom domain, set `PUBLIC_ORIGIN` to that domain's origin without a trailing slash.

The public testing service creates a separate database and the four published test accounts listed in the README. It does not upload the developer's local database or a university student roster.

**Free-plan limitation:** its SQLite database is temporary and can reset when the service restarts, spins down, or redeploys. The first request after idle time may take longer. Use this plan for the simulated prototype. [Render free services](https://render.com/docs/free) and [persistent disks](https://render.com/docs/disks) describe the current limits.

## Keep bookings after restarts

For durable SQLite storage, review and approve a paid Render web-service plan and persistent disk in your hosting account. Mount the disk at `/var/data` and set `SMARTLAB_DB_PATH=/var/data/smartlab.sqlite`. Run one service instance with this SQLite database. Keep backups of the disk. No paid resource is created by adding this documentation or the Free testing Blueprint.

For real student accounts, use a fresh persistent database, set `SEED_TEST_USERS=0`, and import only an authorized roster using the existing private import workflow. The repository's example passwords are intentionally public testing credentials.

## Temporary phone testing link

A Cloudflare Quick Tunnel can expose the production server through a temporary HTTPS URL while your computer stays on. Keep the server bound to loopback, set `PUBLIC_ORIGIN` to the generated tunnel origin, and expose only the app server port. Use a separate sample database for public testing. Stop the server and tunnel to end the preview; the generated address is not a permanent deployment.

[Cloudflare's Quick Tunnel documentation](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) explains the URL's lifetime and testing limitations.
