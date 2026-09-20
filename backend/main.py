from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect, status

try:
    from backend.broadcaster import manager, broadcast_new_tasks
except ModuleNotFoundError:
    from broadcaster import manager, broadcast_new_tasks
try:
    from backend.schemas import TaskUpload
except ModuleNotFoundError:
    from schemas import TaskUpload
try:
    from backend.supabase_client import get_supabase_client
except ModuleNotFoundError:
    from supabase_client import get_supabase_client

logger = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        get_supabase_client()
        logger.info("Supabase client initialized successfully.")
    except Exception as exc:
        logger.warning("Failed to initialize Supabase client at startup: %s", exc)
    yield


app = FastAPI(
    title="BidBots API",
    description="Edge-AI fleet coordination API",
    version="0.1.0",
    lifespan=lifespan,
)


@app.get("/")
def root():
    return {"message": "BidBots API is running"}


@app.websocket("/ws/gateway")
async def websocket_gateway(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Keeps the connection alive waiting for Raspberry Pi messages
            _ = await websocket.receive_text()
    except WebSocketDisconnect:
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


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
