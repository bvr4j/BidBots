import asyncio
import logging
from datetime import datetime, timezone, timedelta

try:
    from backend.supabase_client import get_supabase_client
except ModuleNotFoundError:
    from supabase_client import get_supabase_client

# Safely import the broadcaster to alert the swarm of freed tasks
try:
    from backend.broadcaster import broadcast_new_tasks
except ModuleNotFoundError:
    from broadcaster import broadcast_new_tasks

logger = logging.getLogger("uvicorn.error")

# Watchdog timing constants
WATCHDOG_TIMEOUT_SECONDS = 10
WATCHDOG_POLL_SECONDS = 3


async def fleet_watchdog_loop():
    """
    Background process that continuously scans the fleet_status table.
    Identifies robots that dropped off the mesh network, triggers the failsafe,
    and broadcasts dropped tasks back to the surviving swarm.

    Robots whose last telemetry is older than WATCHDOG_TIMEOUT_SECONDS (10s) are
    eligible for the failsafe; the watchdog checks every WATCHDOG_POLL_SECONDS (3s).
    Detection is therefore roughly 10–13 seconds after the last ping, plus
    database/network latency.
    Only tasks in 'assigned' state are requeued; 'in_transit' tasks are left untouched
    because the package may already be physically loaded on the robot.
    """
    logger.info(
        "Watchdog initialized: Scanning for hardware drops "
        "(timeout=%ds, poll=%ds)...",
        WATCHDOG_TIMEOUT_SECONDS,
        WATCHDOG_POLL_SECONDS,
    )

    while True:
        try:
            supabase = get_supabase_client()

            # 1. Define the timeout threshold
            cutoff_time = datetime.now(timezone.utc) - timedelta(
                seconds=WATCHDOG_TIMEOUT_SECONDS
            )
            cutoff_iso = cutoff_time.isoformat()

            # 2. Query for robots that missed their check-in.
            response = supabase.table("fleet_status") \
                .select("robot_id, last_ping") \
                .neq("status", "offline") \
                .lt("last_ping", cutoff_iso) \
                .execute()

            stale_robots = response.data

            # 3. Execute the failsafe for each stale robot INDEPENDENTLY
            for robot in stale_robots:
                robot_id = robot["robot_id"]

                try:
                    # LIVENESS RE-CHECK: only mark offline if robot is STILL stale at this moment.
                    # This prevents a race where the robot sent fresh telemetry after the initial query
                    # but before we execute the failsafe.
                    offline_update = supabase.table("fleet_status") \
                        .update({"status": "offline"}) \
                        .eq("robot_id", robot_id) \
                        .neq("status", "offline") \
                        .lt("last_ping", cutoff_iso) \
                        .execute()

                    # If the conditional update affected 0 rows, the robot recovered (sent fresh telemetry)
                    # or was already marked offline by another process. Skip the task requeue.
                    if not offline_update.data:
                        logger.info(
                            "Robot %s no longer stale (fresh telemetry received or already offline). "
                            "Skipping failsafe.",
                            robot_id,
                        )
                        continue

                    logger.warning(
                        "🚨 Watchdog Alert: Robot %s timed out. Executing failsafe.",
                        robot_id,
                    )

                    # Step B: Reset ONLY 'assigned' tasks for this robot.
                    # 'in_transit' tasks are NOT requeued because the package may already be
                    # physically loaded on the robot; automatic reauction could cause duplicate delivery.
                    task_res = supabase.table("tasks") \
                        .update({"status": "pending", "assigned_robot_id": None}) \
                        .eq("assigned_robot_id", robot_id) \
                        .eq("status", "assigned") \
                        .execute()

                    # Step C: Broadcast the newly freed tasks directly back to the edge hardware
                    freed_tasks = task_res.data
                    if freed_tasks:
                        logger.info(
                            "📡 Broadcasting %d freed tasks back to the swarm for re-auction.",
                            len(freed_tasks),
                        )
                        await broadcast_new_tasks(freed_tasks)
                    else:
                        logger.info(
                            "No assigned tasks to requeue for robot %s.", robot_id
                        )

                except Exception as inner_error:
                    logger.error("Failsafe execution failed for robot %s: %s", robot_id, inner_error)

        except Exception as e:
            logger.error("Watchdog scan failed: %s", e)

        # Pause before the next scan
        await asyncio.sleep(WATCHDOG_POLL_SECONDS)