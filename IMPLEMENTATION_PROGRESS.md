# BidBots Implementation Progress

# Status Update: Phase 2 Complete

## Project Status Update
* **Phase 1 (Foundation & Plumbing):** [COMPLETED]
  * Database schema, FastAPI structure, and core environment configurations are locked.
* **Phase 2 (Backend Implementation & Edge Dispatch):** [COMPLETED]
  * Core REST API routes (`POST /upload-tasks`), package/task persistence, database state management, and edge broadcasting pipeline are implemented and verified.
* **Phase 3 (Swarm Logic & Real-Time Telemetry):** [COMPLETED]
  * Building the telemetry bridge to receive live robot coordinates, process edge-mesh task claims, and stream database updates to the frontend dashboards.
* **Phase 4 (Integration, Worker Handoff & Failsafes):** [PENDING]
  * Introducing the human-in-the-loop endpoints and the "Watchdog" background tasks to handle dead robots.

---

## Phase 4 Task Allocations

### Dev (Backend API) — [IN PROGRESS]
* **Objective:** Build the Human-Robot Interaction endpoints.
* **Completed Work:**
   * Build POST /task/load-complete and POST /task/unload-complete. These endpoints will be triggered by the Floor Worker's tablet when they physically     place or remove a box from the robot, updating the task status to 'in_transit' or 'completed'.

### Tanish (Database Engineering & State Integrity) [IN PROGRESS]
* **Objective:** System stability and state verification.
* **Requirements:** 
   * Verify that the database successfully auto-archives completed tasks using the SQL trigger built in Phase 1 when Dev's endpoints change a status to 'completed'.
   * Monitor the Render server logs to ensure the cloud hosting can handle the high-frequency telemetry pings from the swarm without crashing or timing out.

### Hasunu (Data Processing & Middleware) — ~~[COMPLETED]~~
* **Objective:** Build the "Watchdog" system.
  * Write a background task in FastAPI that constantly monitors the fleet_status table.
  * The Rule: If an active robot with an assigned task has not pinged the telemetry endpoint in over 10 seconds, the Watchdog must automatically mark the  robot as 'offline' and revert its current task back to 'pending' so the rest of the swarm can bid on it again.
