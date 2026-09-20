from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI, WebSocket, WebSocketDisconnect

try:
    from backend.broadcaster import manager, broadcast_new_tasks
except ModuleNotFoundError:
    from broadcaster import manager, broadcast_new_tasks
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


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
