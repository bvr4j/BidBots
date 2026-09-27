import asyncio
import json
from contextlib import asynccontextmanager
from datetime import datetime, timezone
import logging
import os
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect, status
from fastapi.middleware.cors import CORSMiddleware

try:
    from backend.broadcaster import manager, broadcast_new_tasks
except ModuleNotFoundError:
    from broadcaster import manager, broadcast_new_tasks
try:
    from backend.schemas import TaskUpload, TelemetryPayload, TaskClaimPayload, TaskLoadCompletePayload, TaskUnloadCompletePayload
except ModuleNotFoundError:
    from schemas import TaskUpload, TelemetryPayload, TaskClaimPayload, TaskLoadCompletePayload, TaskUnloadCompletePayload
try:
    from backend.telemetry_processor import process_and_clean_telemetry
except ModuleNotFoundError:
    from telemetry_processor import process_and_clean_telemetry
try:
    from backend.claim_verifier import verify_and_lock_task_claim, verify_bid_math
except ModuleNotFoundError:
    from claim_verifier import verify_and_lock_task_claim, verify_bid_math
try:
    from backend.supabase_client import get_supabase_client
except ModuleNotFoundError:
    from supabase_client import get_supabase_client

try:
    from backend.watchdog import fleet_watchdog_loop
except ModuleNotFoundError:
    from watchdog import fleet_watchdog_loop

logger = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup sequence
    try:
        get_supabase_client()
        logger.info("Supabase client initialized successfully.")
    except Exception as exc:
        logger.warning("Failed to initialize Supabase client at startup: %s", exc)
        
    # Launch the Watchdog in the background
    watchdog_task = asyncio.create_task(fleet_watchdog_loop())
    
    yield  # The FastAPI server runs here
    
    # Shutdown sequence: safely kill the loop when the server stops
    watchdog_task.cancel()
    logger.info("Watchdog shut down cleanly.")

    
app = FastAPI(
    title="BidBots API",
    description="Edge-AI fleet coordination API",
    version="0.1.0",
    lifespan=lifespan,
)

# Configure CORS origins
# Allow localhost for development, plus any deployed frontend origin specified via environment variable
default_origins = [
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:3000",
]
frontend_origin = os.getenv("FRONTEND_ORIGIN")
allowed_origins = list(default_origins)
if frontend_origin:
    allowed_origins.append(frontend_origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"message": "BidBots API is running"}

# Stores the active Raspberry Pi WebSocket connection.
# Browser connections are kept separate from the rover connection.
rover_connection = None
browser_connections = set()


@app.websocket("/ws/gateway")
async def websocket_gateway(websocket: WebSocket):
    global rover_connection

    await manager.connect(websocket)

    connection_type = None

    logger.info("WebSocket client connected to /ws/gateway")

    try:
        while True:
            raw_message = await websocket.receive_text()

            logger.info("Message received: %s", raw_message)

            # Convert incoming JSON text into a Python dictionary.
            try:
                message = json.loads(raw_message)
            except json.JSONDecodeError:
                logger.warning("Invalid JSON received: %s", raw_message)
                continue

            message_type = message.get("type")

            # -------------------------------------------------
            # Raspberry Pi registration
            # -------------------------------------------------
            if (
                message_type == "register"
                and message.get("device") == "rover"
            ):
                rover_connection = websocket
                connection_type = "rover"

                logger.info(
                    "Raspberry Pi registered as rover: %s",
                    message.get("id")
                )

                # Send confirmation back to Raspberry Pi.
                response = {
                    "type": "registration",
                    "status": "success",
                    "device": "rover"
                }

                await websocket.send_text(
                    json.dumps(response)
                )

                continue

            # -------------------------------------------------
            # Browser registration
            # -------------------------------------------------
            if message_type == "browser_register":

                browser_connections.add(websocket)
                connection_type = "browser"

                logger.info("Browser registered")

                # Send confirmation back to browser.
                response = {
                    "type": "registration",
                    "status": "success",
                    "device": "browser"
                }

                await websocket.send_text(
                    json.dumps(response)
                )

                continue

            # -------------------------------------------------
            # Raspberry Pi -> Browser
            # -------------------------------------------------
            if connection_type == "rover":

                logger.info(
                    "Message from rover: %s",
                    message
                )

                for browser in list(browser_connections):

                    try:
                        await browser.send_text(
                            json.dumps(message)
                        )

                    except Exception as exc:

                        logger.warning(
                            "Failed to send rover message to browser: %s",
                            exc
                        )

                        browser_connections.discard(browser)

                continue

            # -------------------------------------------------
            # Browser -> Raspberry Pi
            # -------------------------------------------------
            if connection_type == "browser":

                if message_type == "command":

                    if rover_connection is not None:

                        try:

                            await rover_connection.send_text(
                                json.dumps(message)
                            )

                            logger.info(
                                "Forwarded browser command to rover: %s",
                                message
                            )

                        except Exception as exc:

                            logger.error(
                                "Failed to forward command to rover: %s",
                                exc
                            )

                            if rover_connection is not None:
                                rover_connection = None

                    else:

                        logger.warning(
                            "No rover connected. "
                            "Command not forwarded: %s",
                            message
                        )

                continue

    except WebSocketDisconnect:

        logger.info(
            "WebSocket disconnected from /ws/gateway"
        )

        if connection_type == "rover":

            if rover_connection == websocket:
                rover_connection = None

            logger.info(
                "Raspberry Pi disconnected"
            )

        elif connection_type == "browser":

            browser_connections.discard(websocket)

            logger.info(
                "Browser disconnected"
            )

        manager.disconnect(websocket)

    except Exception as exc:

        logger.error(
            "WebSocket error: %s",
            exc
        )

        if connection_type == "rover":

            if rover_connection == websocket:
                rover_connection = None

        elif connection_type == "browser":

            browser_connections.discard(websocket)

        manager.disconnect(websocket)




@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.post("/upload-tasks", status_code=status.HTTP_201_CREATED)
async def upload_tasks(tasks: list[TaskUpload]):
    """
    Bulk upload tasks from warehouse manager frontend.
    Persists package records, links task records in Supabase,
    and broadcasts the new tasks to edge gateways.
    """
    if not tasks:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one task must be provided in the upload list.",
        )

    try:
        supabase = get_supabase_client()
    except Exception as exc:
        logger.error("Failed to acquire Supabase client: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database service unavailable.",
        )

    # Step 1: Insert packages into 'packages' table
    packages_payload = [
        {
            "tracking_number": t.tracking_number,
            "weight_kg": t.weight_kg,
            "priority_level": t.priority_level,
            "warehouse_id": str(t.warehouse_id) if t.warehouse_id else None,
        }
        for t in tasks
    ]

    try:
        pkg_res = supabase.table("packages").insert(packages_payload).execute()
        created_packages = pkg_res.data
    except Exception as exc:
        logger.error("Failed to insert packages: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to persist package records.",
        )

    if not created_packages or len(created_packages) != len(tasks):
        logger.error("Package insertion count mismatch or empty result.")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Package record persistence failed.",
        )

    # Step 2: Insert tasks into 'tasks' table linking package_id
    tasks_payload = [
        {
            "package_id": pkg["package_id"],
            "warehouse_id": str(t.warehouse_id) if t.warehouse_id else None,
            "pickup_x": t.pickup_x,
            "pickup_y": t.pickup_y,
            "dropoff_x": t.dropoff_x,
            "dropoff_y": t.dropoff_y,
        }
        for pkg, t in zip(created_packages, tasks)
    ]

    try:
        task_res = supabase.table("tasks").insert(tasks_payload).execute()
        created_tasks = task_res.data
    except Exception as exc:
        logger.error("Failed to insert tasks: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to persist task records.",
        )

    # Step 3: Broadcast new tasks to edge gateways via WebSocket
    try:
        await broadcast_new_tasks(created_tasks)
    except Exception as exc:
        logger.error("Broadcasting new tasks to edge failed: %s", exc)

    return {
        "status": "success",
        "count": len(created_tasks),
        "tasks": created_tasks,
    }


@app.post("/telemetry", status_code=status.HTTP_200_OK)
async def record_telemetry(payload: TelemetryPayload):
    """
    Receive live telemetry pings (X/Y coordinates, battery, heading) from active robots.
    Sanitizes coordinate noise and clamps boundaries via telemetry middleware,
    then updates the fleet_status table in Supabase.
    """
    try:
        cleaned = process_and_clean_telemetry(payload.model_dump())
    except ValueError as exc:
        logger.warning(
            "Telemetry boundary rejection for robot %s: %s", payload.robot_id, exc
        )
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        )
    except Exception as exc:
        logger.error("Unexpected error in telemetry processor: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid telemetry payload.",
        )

    try:
        supabase = get_supabase_client()
    except Exception as exc:
        logger.error("Failed to acquire Supabase client: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database service unavailable.",
        )

    db_payload = {
        "robot_id": cleaned["robot_id"],
        "current_x": cleaned["x"],
        "current_y": cleaned["y"],
        "battery_level": int(round(cleaned["battery"])),
        "status": cleaned["status"],
        "last_ping": cleaned["last_ping"],
    }

    try:
        supabase.table("fleet_status").upsert(
            db_payload,
            on_conflict="robot_id",
        ).execute()
    except Exception as exc:
        logger.error(
            "Failed to upsert fleet_status for robot %s: %s", payload.robot_id, exc
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to persist telemetry update.",
        )

    return {
        "status": "success",
        "message": "Telemetry updated successfully",
        "telemetry": db_payload,
    }


@app.post("/task/claimed", status_code=status.HTTP_200_OK)
async def claim_task(claim: TaskClaimPayload):
    """
    Handle incoming auction win claim when a robot successfully claims a task.
    Verifies bid math and database state integrity (must be 'pending'),
    then assigns the task to the robot.
    """
    try:
        supabase = get_supabase_client()
    except Exception as exc:
        logger.error("Failed to acquire Supabase client: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database service unavailable.",
        )

    # 1. Pre-flight verification using Hasunu's verifier
    if not verify_bid_math(claim):
        logger.warning(
            "Bid math verification failed for claim on task %s by robot %s",
            claim.task_id,
            claim.robot_id,
        )
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Bid cost failed mathematical verification.",
        )

    try:
        is_valid_claim = await verify_and_lock_task_claim(supabase, claim)
    except Exception as exc:
        logger.error("Error executing verify_and_lock_task_claim: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database failure during claim verification.",
        )

    if not is_valid_claim:
        try:
            task_res = (
                supabase.table("tasks")
                .select("status")
                .eq("task_id", str(claim.task_id))
                .execute()
            )
        except Exception as exc:
            logger.error("Error querying task status: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Database query failed.",
            )

        if not task_res.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Task {claim.task_id} not found.",
            )

        current_status = task_res.data[0].get("status")
        if current_status != "pending":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Task {claim.task_id} is already '{current_status}'.",
            )

        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Task claim verification failed.",
        )

    # 2. Update task assignment in Supabase
    assigned_at = datetime.now(timezone.utc).isoformat()
    update_payload = {
        "status": "assigned",
        "assigned_robot_id": claim.robot_id,
        "assigned_at": assigned_at,
    }

    try:
        update_res = (
            supabase.table("tasks")
            .update(update_payload)
            .eq("task_id", str(claim.task_id))
            .eq("status", "pending")
            .execute()
        )
    except Exception as exc:
        logger.error(
            "Failed to update task assignment for task %s: %s",
            claim.task_id,
            exc,
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to persist task claim assignment.",
        )

    if not update_res.data:
        logger.warning(
            "Task %s claim race condition detected during update.", claim.task_id
        )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Task {claim.task_id} was claimed concurrently by another robot.",
        )

    updated_task = update_res.data[0]
    return {
        "status": "success",
        "message": f"Task {claim.task_id} successfully assigned to robot {claim.robot_id}.",
        "task": updated_task,
    }


@app.post("/task/load-complete", status_code=status.HTTP_200_OK)
async def load_complete(payload: TaskLoadCompletePayload):
    """
    Floor worker confirms the robot has physically loaded the package.
    Transitions task from 'assigned' -> 'in_transit' and records loaded_at timestamp.
    """
    try:
        supabase = get_supabase_client()
    except Exception as exc:
        logger.error("Failed to acquire Supabase client: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database service unavailable.",
        )

    # Verify task exists and is in correct state for loading
    try:
        task_res = (
            supabase.table("tasks")
            .select("status, assigned_robot_id")
            .eq("task_id", str(payload.task_id))
            .execute()
        )
    except Exception as exc:
        logger.error("Error querying task status: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database query failed.",
        )

    if not task_res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task {payload.task_id} not found.",
        )

    task = task_res.data[0]
    current_status = task.get("status")
    assigned_robot = task.get("assigned_robot_id")

    if current_status != "assigned":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Task {payload.task_id} cannot be loaded: current status is '{current_status}', expected 'assigned'.",
        )

    if assigned_robot != payload.robot_id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Task {payload.task_id} is assigned to robot '{assigned_robot}', not '{payload.robot_id}'.",
        )

    # Conditional update: only proceed if status is still 'assigned' AND still assigned to this robot
    loaded_at = datetime.now(timezone.utc).isoformat()
    update_payload = {
        "status": "in_transit",
        "loaded_at": loaded_at,
    }

    try:
        update_res = (
            supabase.table("tasks")
            .update(update_payload)
            .eq("task_id", str(payload.task_id))
            .eq("status", "assigned")
            .eq("assigned_robot_id", payload.robot_id)
            .execute()
        )
    except Exception as exc:
        logger.error(
            "Failed to update task load completion for task %s: %s",
            payload.task_id,
            exc,
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to persist load completion.",
        )

    if not update_res.data:
        logger.warning(
            "Task %s load-complete race condition detected during update.", payload.task_id
        )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Task {payload.task_id} was modified concurrently.",
        )

    updated_task = update_res.data[0]
    return {
        "status": "success",
        "message": f"Task {payload.task_id} marked as in_transit (package loaded).",
        "task": updated_task,
    }


@app.post("/task/unload-complete", status_code=status.HTTP_200_OK)
async def unload_complete(payload: TaskUnloadCompletePayload):
    """
    Floor worker confirms the robot has physically unloaded/delivered the package.
    Transitions task from 'in_transit' -> 'completed' and records completed_at timestamp.
    """
    try:
        supabase = get_supabase_client()
    except Exception as exc:
        logger.error("Failed to acquire Supabase client: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database service unavailable.",
        )

    # Verify task exists and is in correct state for unloading
    try:
        task_res = (
            supabase.table("tasks")
            .select("status, assigned_robot_id")
            .eq("task_id", str(payload.task_id))
            .execute()
        )
    except Exception as exc:
        logger.error("Error querying task status: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database query failed.",
        )

    if not task_res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task {payload.task_id} not found.",
        )

    task = task_res.data[0]
    current_status = task.get("status")
    assigned_robot = task.get("assigned_robot_id")

    if current_status != "in_transit":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Task {payload.task_id} cannot be unloaded: current status is '{current_status}', expected 'in_transit'.",
        )

    if assigned_robot != payload.robot_id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Task {payload.task_id} is assigned to robot '{assigned_robot}', not '{payload.robot_id}'.",
        )

    # Conditional update: only proceed if status is still 'in_transit' AND still assigned to this robot
    completed_at = datetime.now(timezone.utc).isoformat()
    update_payload = {
        "status": "completed",
        "completed_at": completed_at,
    }

    try:
        update_res = (
            supabase.table("tasks")
            .update(update_payload)
            .eq("task_id", str(payload.task_id))
            .eq("status", "in_transit")
            .eq("assigned_robot_id", payload.robot_id)
            .execute()
        )
    except Exception as exc:
        logger.error(
            "Failed to update task unload completion for task %s: %s",
            payload.task_id,
            exc,
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to persist unload completion.",
        )

    if not update_res.data:
        logger.warning(
            "Task %s unload-complete race condition detected during update.", payload.task_id
        )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Task {payload.task_id} was modified concurrently.",
        )

    updated_task = update_res.data[0]
    return {
        "status": "success",
        "message": f"Task {payload.task_id} marked as completed (package delivered).",
        "task": updated_task,
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)