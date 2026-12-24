# Simulator API and integration boundaries

The base path is `/SmartLabTracker/fsktm/api`. All endpoints below require a valid account session. Mutations also require a same-origin request and are authorized on the server. The current implementation uses SQLite and built-in Node.js APIs; no external timetable, IoT service, or physical lock is connected.

| Endpoint | Access | Function |
| --- | --- | --- |
| `GET /platform` | Signed-in account | Own timetable/next class, simulated environment, current rules, alerts; additional reports and management data for admins |
| `GET /route?from=…&to=…&accessible=1` | Signed-in account | Shortest weighted route; excludes stair edges when requested |
| `POST /simulation` | Faculty Admin | Set `minute` (480–1200, quarter-hour steps) and `autoSensors` |
| `POST /simulation/readings` | Faculty Admin | Apply a validated simulated room sensor sample |
| `POST /simulation/lock` | Faculty Admin | Simulate locking or a ten-second test release on an unblocked room |
| `POST /timetable/sync` | Faculty Admin | Import missing sample feed entries and verify the schedule |
| `POST /timetable/classes` | Faculty Admin | Create/override a course, venue, lecturer, time slot, and enrollments |
| `POST /timetable/classes/:id/cancel` | Faculty Admin | Cancel a class without deleting its record |
| `POST /blockouts` | Faculty Admin | Create maintenance window; conflicting entries require explicit override |
| `POST /blockouts/:id/release` | Faculty Admin | Release the maintenance window |
| `POST /rules` | Faculty Admin | Configure room bookability, restriction, duration, buffer, note |
| `POST /permissions` | Faculty Admin | Set per-student booking/access grants |
| `POST /reservations/:key/pass` | Reservation owner | Rotate/generate a temporary pass; only its hash is persisted |
| `POST /access/unlock` | Pass and reservation owner | Validate pass and simulate an authorized timed lock release |

## Timetable record

```json
{
  "id": "optional-existing-class-id",
  "code": "WIA2005",
  "title": "Algorithm Design and Analysis",
  "lecturer": "Sample Lecturer",
  "roomId": "B2-04",
  "start": 840,
  "end": 930,
  "matricNos": ["25006590"],
  "cancelConflicts": false
}
```

Times are minutes after midnight on the simulated day. Room and student references must exist. Class/class conflicts are rejected. Reservation conflicts are rejected unless the admin explicitly chooses the override. The timetable verification result records a timestamp, status, and human-readable explanation.

## Sensor record

```json
{
  "roomId": "B2-04",
  "temperature": 23.5,
  "humidity": 50,
  "occupancy": 4,
  "offline": false
}
```

Occupancy is an integer from zero to configured capacity. Temperature is validated between 10 and 45°C; humidity is 0–100%. Every reading includes its source and timestamp. Offline/readings older than 30 seconds are shown as stale. A prototype comfort score deducts points for deviations outside 22–25°C and 40–60% humidity; it is not a validated physiological comfort index.

## Future external connections

A real timetable adapter would normalize its provider's student/venue identifiers into the timetable record above and retain the same conflict validation and sync report. A device adapter would need separately scoped device authentication, validated timestamped samples, and a defined device-to-room mapping. A real lock adapter would need a verified hardware acknowledgement and failure reporting before the UI could report a physical unlock.

The simulator endpoints are administrative testing controls; they are not an unauthenticated hardware-ingestion API. All current lock responses explicitly say `simulated: true`. Keep physical lock actuation separate until the actual device protocol, credentials, and authorization policy are supplied.

The illustrative route graph is defined in `src/routing.ts` and persisted in `location_nodes`/`location_edges`. Before real campus wayfinding, replace sample corridor/door coordinates and distance scaling with a surveyed, verified graph and accessibility data.
