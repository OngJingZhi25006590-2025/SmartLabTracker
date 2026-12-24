# Integrated prototype — testing walkthrough

Open http://localhost:8443/SmartLabTracker/fsktm/. Use Student `25006590` / `SmartLab1`, Student `25006591` / `SmartLab2`, or Faculty Admin `90000001` / `FacultyLab1`.

The application models one simulated campus day. Its initial time is 1:00 PM. Use **Faculty Admin → Operations & analytics → Simulator** to change that time. Moving it backwards revokes previously issued pass codes; it does not erase reservation history.

## Student: next class and indoor routing

1. Sign in as 25006590. The campus page reads this account's enrollments and shows its current/next class.
2. Choose a start point, or select a map location and choose **Use as start**.
3. Choose **Guide me to next class**. The server runs Dijkstra's algorithm over the persisted sample floor graph.
4. Follow the numbered steps, choose a displayed route floor, or switch to **Avoid stairs**. Block B has simulated lift connections; an unsupported step-free path returns an explicit no-route result.
5. Choose **Show destination details** to return to its map or room card.
6. Open **My timetable** to see course codes, lecturers, venues, time slots, and cancelled classes. Student 25006591 has a different enrollment and next-class venue.

Walking distances and corridor paths are estimates for this prototype. Start locations are manually selected, rather than obtained from indoor GPS.

## Student: POIs and environment

- Search across all floors. Use Discussion rooms, Labs, Restrooms, Offices, or Water to filter the directory.
- Water dispensers are explicitly labelled sample POIs.
- Switch the map between Locations, Comfort, Occupancy, and Locks. Unassigned or stale readings are grey.
- Select a monitored room to see temperature, humidity, prototype comfort score, occupancy band, reading time, and lock state.
- Open **Room environment** to compare all 36 simulated inventory spaces and sort by comfort or occupancy.

Sensor simulation updates every five seconds. Active signed-in screens refresh every two seconds and when the window regains focus. The simulation clock advances through admin commands, independently of wall-clock sensor timestamps.

## Student: swipe reservation and temporary access

1. Open **Book a space** and select an available discussion space. The detailed campus card can also open a mapped room directly.
2. Choose **Book this room**, a start time, and 30 minutes, 1 hour, or 2 hours (subject to the room's rule).
3. Check the displayed time on the card. Swipe right across the room card to confirm, or use **Confirm booking**. Swipe left to browse another bookable room on the same floor. Vertical scrolling does not confirm a booking.
4. The server rechecks the current timetable, buffer, room rule, permission, capacity, maintenance blocks, and competing reservations inside the write transaction.
5. Choose **Get mobile access pass**, or open **My bookings → Mobile pass**.
6. Generate a temporary code. During its reserved simulation-time window, choose **Simulate unlock**. The simulated door releases for 10 wall-clock seconds; no physical lock command is sent.
7. A new pass revokes the previous code. A cancellation, ended time block, revoked access permission, maintenance, or a backwards clock reset prevents access.

For an immediate pass test, choose an unblocked room at the current simulation time. For a future slot, the pass can be generated early but the unlock control remains disabled until the allowed window.

## Admin: maintenance and schedule overrides

1. Open **Operations & analytics → Maintenance**, choose a room and time range, and enter a reason.
2. If it conflicts with bookings or classes, the first request is rejected without changing them.
3. Select the explicit cancellation checkbox to apply the blockout and cancel affected entries. Students see the cancellation reason, and their passes stop working.
4. Release a blockout when finished. Releasing it does not silently restore cancelled bookings/classes.
5. Open **Timetable** to add a class or override its lecturer, venue, time, and enrolled matric-number list. Unknown students and overlapping classes are rejected.
6. Choose **Sync & verify sample feed** to import missing sample entries and verify the stored schedule. Existing overrides and cancellations are preserved. Verification also runs automatically on startup and every 30 seconds.

## Admin: room rules and permissions

- Set whether a room permits bookings, its maximum duration, the buffer between room uses, and a note shown to students.
- For a restricted room, explicitly grant a student booking and/or access rights.
- An individual denial also applies to an unrestricted room. An access grant does not bypass ownership, time-window, cancellation, or maintenance checks.
- Faculty Admin management privileges come from the server-verified account role.

## Admin: sensor, lock, and report simulation

- **Simulator:** pause/resume automated readings, choose a clock time, or apply a manual room sample.
- Set temperature to 30°C, humidity to 78%, and occupancy to capacity to demonstrate low comfort and Full status. Switch another student window to the corresponding overlay and observe the refresh.
- Mark a sensor offline to generate a stale-data alert. Restore it with a fresh manual sample.
- Test a simulated lock release on an unblocked room. Staff-locked or maintenance-blocked rooms reject a test unlock until their restrictions are cleared.
- **Overview:** inspect maintenance/comfort alerts, the latest occupancy values, scheduled utilization, and peak-hour room-minutes. Export the utilization table as CSV.
- Utilization merges overlapping scheduled intervals per room and divides them by the 12-hour operating day. It is scheduled use, rather than measured attendance.

## Academic models and integration notes

- [FDD, Context Diagram, DFD Diagram 0, and ERD](system-models.md)
- [Simulator API and future integration boundaries](integration-contracts.md)
