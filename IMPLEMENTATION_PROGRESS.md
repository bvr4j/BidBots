# BidBots Implementation Progress

# Status Update: Phase 2 Complete

## Project Status Update
* **Phase 1 (Foundation & Plumbing):** [COMPLETED]
  * Database schema, FastAPI structure, and core environment configurations are locked.
* **Phase 2 (Backend Implementation & Edge Dispatch):** [COMPLETED]
  * Core REST API routes (`POST /upload-tasks`), package/task persistence, database state management, and edge broadcasting pipeline are implemented and verified.
* **Phase 3 (Swarm Logic & Real-Time Telemetry):** [COMPLETED]
  * Building the telemetry bridge to receive live robot coordinates, process edge-mesh task claims, and stream database updates to the frontend dashboards.
* **Phase 4 (Integration, Worker Handoff & Failsafes):** [COMPLETED]
  * Human-in-the-loop endpoints (`POST /task/load-complete`, `POST /task/unload-complete`) implemented by Dev.
  * Watchdog background task (10s timeout, task reversion, WebSocket re-broadcast) implemented by Hasunu.
* **Phase 5 (Testing, Deployment & Polish):** [IN PROGRESS]
  * Hackathon readiness, UI polish, edge-case testing, and final cloud scaling.
---

## Phase 5 Task Allocations (The Final Sprint)

### Dev & Hasunu (Backend Stress Testing) — [IN PROGRESS]
* **Objective:** Ensure server stability under load.
* **Requirements:**
   * Use a script or Postman to simulate 10 robots sending telemetry to the Render server at the exact same time.
   * Verify that the Watchdog doesn't accidentally kill active tasks during high-traffic spikes.

### Tanish (Cloud Optimization & Pitch Prep) — [IN PROGRESS]
* **Objective:** Database optimization and presentation readiness.
* **Requirements:** 
   * Monitor Render CPU/Memory usage during the stress test.
   * Clear out all the "dummy" test data from the Supabase tables so the database is perfectly clean for the live judges' demo.
   * Export the final Database Schema diagram from Supabase to include in the team's presentation slides.

### Hasunu (Data Processing & Middleware) — ~~[COMPLETED]~~
* **Objective:** Build the "Watchdog" system.
  * Write a background task in FastAPI that constantly monitors the fleet_status table.
  * The Rule: If an active robot with an assigned task has not pinged the telemetry endpoint in over 10 seconds, the Watchdog must automatically mark the  robot as 'offline' and revert its current task back to 'pending' so the rest of the swarm can bid on it again.
