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

async def fleet_watchdog_loop():
    """
    Background process that continuously scans the fleet_status table.
    Identifies robots that dropped off the mesh network, triggers the failsafe,
    and broadcasts dropped tasks back to the surviving swarm.
    """
    logger.info("Watchdog initialized: Scanning for hardware drops...")
    
    while True:
        try:
            supabase = get_supabase_client()
            
            # 1. Define the 10-second threshold
            cutoff_time = datetime.now(timezone.utc) - timedelta(seconds=10)
            cutoff_iso = cutoff_time.isoformat()
            
            # 2. Query for robots that missed their check-in
            response = supabase.table("fleet_status") \
                .select("robot_id") \
                .neq("status", "offline") \
                .lt("last_ping", cutoff_iso) \
                .execute()
                
            dropped_robots = response.data
            
            # 3. Execute the failsafe for each dropped robot INDEPENDENTLY
            for robot in dropped_robots:
                robot_id = robot["robot_id"]
                
                try:
                    logger.warning(f"🚨 Watchdog Alert: Robot {robot_id} timed out. Executing failsafe.")
                    
                    # Step A: Mark robot as offline
                    supabase.table("fleet_status") \
                        .update({"status": "offline"}) \
                        .eq("robot_id", robot_id) \
                        .execute()
                        
                    # Step B: Reset active tasks and capture the updated task data
                    task_res = supabase.table("tasks") \
                        .update({"status": "pending", "assigned_robot_id": None}) \
                        .eq("assigned_robot_id", robot_id) \
                        .eq("status", "assigned") \
                        .execute()
                        
                    # Step C: Broadcast the newly freed tasks directly back to the edge hardware
                    freed_tasks = task_res.data
                    if freed_tasks:
                        logger.info(f"📡 Broadcasting {len(freed_tasks)} freed tasks back to the swarm for re-auction.")
                        await broadcast_new_tasks(freed_tasks)
                        
                except Exception as inner_error:
                    logger.error(f"Failsafe execution failed for robot {robot_id}: {inner_error}")
                        
        except Exception as e:
            logger.error(f"Watchdog scan failed: {e}")
            
        # Pause for 3 seconds before the next scan
        await asyncio.sleep(3)