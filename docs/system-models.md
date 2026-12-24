# WIA2006 — FSKTM Smart Lab & Space Tracker

These models describe the implemented web prototype. Timetable feeds, corridor geometry/walking estimates, sensors, and electronic locks are simulated. Account authentication, SQL persistence, route computation, reservation validation, and permission checks execute in the application.

## Functional Decomposition Diagram

```mermaid
flowchart TD
  S[FSKTM Smart Lab and Space Tracker]
  S --> N[1.0 Spatial Navigation]
  S --> B[2.0 Booking Management]
  S --> E[3.0 Environment Monitoring]
  N --> N1[1.1 Search rooms and filter POIs]
  N --> N2[1.2 Select a start point]
  N --> N3[1.3 Compute shortest indoor route]
  N --> N4[1.4 Read timetable and guide to next class]
  N --> N5[1.5 Display multi-floor route steps]
  B --> B1[2.1 Select a room, time, and duration]
  B --> B2[2.2 Check schedules, rules, and conflicts]
  B --> B3[2.3 Confirm by swipe or button]
  B --> B4[2.4 Issue and verify temporary access pass]
  B --> B5[2.5 Cancel, maintain, and override slots]
  B --> B6[2.6 Manage facility permissions]
  E --> E1[3.1 Receive simulated sensor samples]
  E --> E2[3.2 Compute comfort and occupancy bands]
  E --> E3[3.3 Display map overlays and live locks]
  E --> E4[3.4 Raise maintenance and stale-data alerts]
  E --> E5[3.5 Report utilization and peak hours]
```

## Context Diagram

```mermaid
flowchart LR
  ST[Student]
  AD[Lab or Faculty Admin]
  TT[Timetable Database or Feed Simulator]
  IO[IoT Sensors and Lock Simulator]
  SYS((FSKTM Spatial Tracker))
  ST -->|Search, selected start, route destination, swipe booking, pass request| SYS
  SYS -->|Floor maps, directions, next class, room conditions, confirmations, mobile pass| ST
  AD -->|Maintenance blocks, schedules, room rules, permissions, simulation commands| SYS
  SYS -->|Utilization reports, peak hours, alerts, lock events, sync verification| AD
  TT -->|Course venues, time slots, lecturers, student enrollments| SYS
  SYS -->|Schedule validation and synchronization result| TT
  IO -->|Occupancy, temperature, humidity, sensor freshness, lock state| SYS
  SYS -->|Authorized timed lock-release command| IO
```

## Data Flow Diagram — Diagram 0

```mermaid
flowchart LR
  S[Student]
  A[Faculty Admin]
  T[Timetable Feed Simulator]
  I[Sensor and Lock Simulator]
  P1((1.0 Spatial Navigation))
  P2((2.0 Booking Management))
  P3((3.0 Environment Monitoring))
  D1[(D1 Users and Sessions)]
  D2[(D2 Room Schedule and Reservations)]
  D3[(D3 Location Nodes and Edges)]
  D4[(D4 Sensor Readings and History)]
  D5[(D5 Rules, Permissions and Maintenance)]
  D6[(D6 Access Passes and Lock Events)]
  S -->|Search and start or destination node IDs| P1
  D3 -->|Coordinates and weighted floor connections| P1
  D1 -->|Authenticated student ID| P1
  T -->|Classes, venues and enrollments| P1
  P1 -->|Verified class schedule| D2
  D2 -->|Current or next enrolled class| P1
  P1 -->|Visual route and instructions| S
  P1 -->|Sync verification result| T
  S -->|Time slot, duration, swipe confirmation, pass code| P2
  D1 -->|Verified identity and role| P2
  D2 -->|Classes and existing reservations| P2
  D5 -->|Blockouts, booking rules and access grants| P2
  P2 -->|Atomic reservation or cancellation| D2
  P2 -->|Confirmation and temporary pass| S
  P2 -->|Hashed pass and access event| D6
  P2 -->|Valid timed unlock command| I
  A -->|Maintenance, permissions, rules and schedule overrides| P2
  P2 -->|Updated room policies| D5
  I -->|Occupancy, thermal sample and lock state| P3
  P3 -->|Timestamped readings| D4
  D4 -->|Current readings| P3
  D2 -->|Scheduled room usage| P3
  D6 -->|Lock releases and denied access| P3
  P3 -->|Comfort and occupancy overlays| S
  P3 -->|Alerts, utilization, peak hours and CSV| A
  A -->|Sensor and clock simulation controls| P3
```

## Entity-Relationship Diagram

```mermaid
erDiagram
  USER ||--o{ RESERVATION : owns
  USER ||--o{ ENROLLMENT : studies
  CLASS_SCHEDULE ||--o{ ENROLLMENT : includes
  ROOM ||--o{ RESERVATION : reserved_for
  ROOM ||--o{ CLASS_SCHEDULE : hosts
  ROOM ||--o{ LOCATION_NODE : located_at
  LOCATION_NODE ||--o{ LOCATION_EDGE : from_node
  LOCATION_NODE ||--o{ LOCATION_EDGE : to_node
  LOCATION_NODE ||--o{ CLASS_SCHEDULE : venue
  ROOM ||--|| ROOM_RULE : governed_by
  USER ||--o{ FACILITY_PERMISSION : receives
  ROOM ||--o{ FACILITY_PERMISSION : restricts
  ROOM ||--o{ MAINTENANCE_BLOCK : unavailable_during
  ROOM ||--|| SENSOR_READING : monitored_by
  ROOM ||--o{ SENSOR_HISTORY : sampled
  RESERVATION ||--o{ ACCESS_PASS : authorizes
  USER ||--o{ ACCESS_PASS : holds
  USER ||--o{ LOCK_EVENT : initiates
  ROOM ||--o{ LOCK_EVENT : records
  USER {
    string id PK
    string matric_no UK
    string name
    string password_hash
    string role
  }
  ROOM {
    string id PK
    string floor
    string name
    int capacity
  }
  RESERVATION {
    string id PK
    string room_id FK
    string user_id FK
    int start_minute
    int end_minute
    boolean cancelled
  }
  LOCATION_NODE {
    string id PK
    string floor
    float x
    float y
    string kind
    string room_id FK
  }
  LOCATION_EDGE {
    string id PK
    string from_node FK
    string to_node FK
    float meters
    float seconds
    string kind
  }
  CLASS_SCHEDULE {
    string id PK
    string room_id FK
    string venue_node_id FK
    string code
    string lecturer
    int start_minute
    int end_minute
  }
  ENROLLMENT {
    string user_id PK,FK
    string class_id PK,FK
  }
  ROOM_RULE {
    string room_id PK,FK
    boolean bookable
    boolean restricted
    int max_duration
    int buffer_minutes
  }
  FACILITY_PERMISSION {
    string user_id PK,FK
    string room_id PK,FK
    boolean can_book
    boolean can_access
  }
  MAINTENANCE_BLOCK {
    string id PK
    string room_id FK
    int start_minute
    int end_minute
    string reason
  }
  SENSOR_READING {
    string room_id PK,FK
    float temperature
    float humidity
    int occupancy
    int updated_at
    boolean offline
  }
  SENSOR_HISTORY {
    int id PK
    string room_id FK
    int occupancy
    int at
  }
  ACCESS_PASS {
    string token_hash PK
    string reservation_id FK
    string user_id FK
    int epoch
    boolean revoked
  }
  LOCK_EVENT {
    int id PK
    string room_id FK
    string user_id FK
    string outcome
    int at
  }
```

`USER` is implemented by `users`, with a `students` SQL view exposing Student-role records. The plural SQLite table names correspond to the logical entities above. `LOCATION_NODE.floor` encodes the block and level (for example, B2); coordinates use the SVG floor-plan coordinate system. Thermal status is derived by joining its `room_id` to `sensor_readings`, rather than duplicating a stale score on every node.

The original `app_state` JSON snapshot remains the web client's compatibility projection. `rooms` and `reservations` are synchronized in the same SQL transaction as every core write, including schedule/maintenance overrides. Existing account, room-edit, and reservation data is preserved during migration.

## Feature-to-implementation map

| Feature | Implemented at |
| --- | --- |
| Shortest walking-time route, stairs/lifts/bridges | `src/routing.ts`, `GET /api/route`, `src/RouteView.tsx` |
| Timetable-driven next-class routing | `class_schedule`, `enrollments`, `GET /api/platform` |
| Discussion, restroom, lab, office, water filters | `src/CampusMap.tsx`, `src/campus.ts` |
| Shared comfort/occupancy/lock overlays | `server/platform.mjs`, `src/EnvironmentCard.tsx` |
| Swipe or button reservation | `src/SwipeBookingCard.tsx`, `POST /api/reservations` |
| Temporary pass and simulated unlock | `access_passes`, `POST /api/access/unlock`, `src/AccessPass.tsx` |
| Maintenance, overrides, rules, permissions | `src/AdminControlCenter.tsx`, server-authorized SQL transactions |
| Reports, alerts, peak-hour chart, CSV | `GET /api/platform`, Operations → Overview |

## Prototype boundaries

The floor graph is illustrative rather than a surveyed accessibility or evacuation map. Water points and unmapped booking rooms are explicitly marked as sample points. The comfort score is a documented prototype heuristic, not a calibrated thermal-comfort standard. The API never reports that a physical door was unlocked. These simulator boundaries remain visible in the student and admin interfaces.
