# BidBots Implementation Progress

## Current Status
**Phase 1: Foundation & Plumbing**

## Team Updates

### Frontend (Akanksha & Ananya)
*   **Status:** Not Started
*   **Notes:** Awaiting initial React.js/TypeScript project setup.

### Backend (Dev, Hasunu, & Tanish)
*   **Status:** In Progress
*   **Notes:** 
    *   **Tanish:** Completed. Core database schema, automated triggers, and environment variables are live.
    *   **Dev & Hasunu:** Not Started. Awaiting FastAPI initialization and logic drafting.

### Hardware (Prem)
*   **Status:** Not Started
*   **Notes:** Awaiting Raspberry Pi 4 and ESP32 environment configuration.

## Blockers
*   None at the moment. All teams are in the initial setup phase.

## Next Action Items

*   **Akanksha & Ananya (Frontend):** 
    *   Initialize the React.js + TypeScript project (e.g., using Vite). 
    *   Install and configure the Supabase client for authentication. 
    *   Create the foundational layout and routing for the role-based dashboards (Warehouse Manager, Regional Manager, Floor Worker).
*   **Prem (Hardware):** 
    *   Flash the Raspberry Pi 4 with a compatible OS (like Ubuntu) and install ROS 2. 
    *   Set up the development environment for the ESP32 (e.g., PlatformIO) and install micro-ROS. 
    *   Begin testing basic ESP-NOW communication.
*   **Tanish (Backend / DB): [Completed]** 
    *   ~~Create a new Supabase project.~~ 
    *   ~~Draft the initial PostgreSQL schema (tables for robots, tasks, users, and roles).~~ 
    *   ~~Configure Supabase Auth and enable the Realtime API for the telemetry/task tables.~~
*   **Dev (Backend / API):** 
    *   Initialize the FastAPI project structure. 
    *   Set up the development environment with necessary dependencies (FastAPI, Uvicorn, Supabase Python client). 
    *   Create basic API routes for frontend integration.
*   **Hasunu (Backend / Logic):** 
    *   Begin drafting the core Python algorithms for the 'Dispatcher and Watchdog' services. 
    *   Design the fail-safe mechanisms for detecting when a robot drops off the mesh network.