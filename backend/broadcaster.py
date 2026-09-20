import logging
from fastapi import WebSocket

class ConnectionManager:
    def __init__(self):
        # Stores active Raspberry Pi connections
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

# Global instance for the backend to share
manager = ConnectionManager()

async def broadcast_new_tasks(tasks: list[dict]):
    payload = {
        "event": "NEW_TASKS",
        "data": tasks
    }
    
    # Iterate over a copy of the list (list()) to prevent runtime errors if a socket disconnects mid-loop
    for connection in list(manager.active_connections):
        try:
            await connection.send_json(payload)
        except Exception as e:
            logging.error(f"WebSocket send failed: {e}")
            manager.disconnect(connection)