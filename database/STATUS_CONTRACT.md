# Database Status Contract

## `fleet_status.status`

This column represents the current **robot state**.

The repository defines these canonical/intended application-level `RobotStatus` values:

- `idle`
- `moving`
- `auctioning`
- `dead`
- `maintenance`
The watchdog adds `offline` as an additional runtime fleet state when it marks a
stale robot.

Evidence:

- `backend/schemas.py` defines `RobotStatus` as `Idle`, `Moving`, `Auctioning`, `Dead`, and `Maintenance`.
- `backend/telemetry_processor.py` lowercases the incoming telemetry status before persistence, so those canonical values become lower-case when processed.
- `backend/main.py` writes the processed value to `fleet_status.status`.
- `backend/watchdog.py` writes `offline` when a robot becomes stale.
- Existing telemetry and watchdog tests exercise the lower-case processing and watchdog behavior.

The repository does not prove that every canonical value, or `offline`, is
currently accepted by the live database. The live database's complete allowed-
value list remains unverified.

The repository does not contain the live PostgreSQL DDL or the actual definition of `fleet_status_status_check`. The proposed SQL in `database/migrations/20260927_proposed_fleet_status_status_reconciliation.sql` is therefore review-only and does not change the database.

## `tasks.status`

This column represents the **task lifecycle**, not the robot state.

The backend uses:

- `pending`: available for bidding or requeued
- `assigned`: claimed by a robot but not yet loaded
- `in_transit`: loaded and physically in progress
- `completed`: delivery finished

Evidence:

- `backend/main.py` and `backend/claim_verifier.py` compare task status against `pending` and `assigned` during claims.
- The load-complete endpoint transitions `assigned` to `in_transit`.
- The unload-complete endpoint transitions `in_transit` to `completed`.
- `backend/watchdog.py` requeues only `assigned` tasks and deliberately leaves `in_transit` tasks untouched.
- `backend/test_phase4_endpoints.py` and `backend/test_watchdog.py` verify these task lifecycle transitions.

## Why the vocabularies must remain separate

A robot can be `moving` while carrying a task that is `in_transit`, or it can be `idle` while a task is `pending`. A task's lifecycle and a robot's physical/operational state describe different entities and must not share one check constraint or one enum vocabulary.

The live Render error proves that the current database constraint rejects at least `fleet_status.status = 'moving'`. It does not, by itself, reveal the complete live allowed-value list. A database owner must review the live constraint and existing values before applying any correction.
