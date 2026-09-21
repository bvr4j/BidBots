import math
from datetime import datetime, timezone

try:
    from backend.schemas import TelemetryPayload
except ModuleNotFoundError:
    from schemas import TelemetryPayload

# Arena boundary limits (in meters) to filter invalid sensor spikes
ARENA_X_MAX = 50.0
ARENA_Y_MAX = 50.0

def process_and_clean_telemetry(raw_data: dict) -> dict:
    """
    Intercepts, validates, and cleans raw telemetry pings from edge robots.
    Strips corrupt sensor noise and rounds coordinate accuracy.
    """
    # 1. Cast into Pydantic schema for preliminary type enforcement
    telemetry = TelemetryPayload(**raw_data)

    # 2. Coordinate Clamping & Boundary Check
    clean_x = max(0.0, min(telemetry.x, ARENA_X_MAX))
    clean_y = max(0.0, min(telemetry.y, ARENA_Y_MAX))

    # Reject pings that exceed physical arena dimensions by >20% (corrupt LiDAR/encoder reads)
    if telemetry.x > ARENA_X_MAX * 1.2 or telemetry.y > ARENA_Y_MAX * 1.2:
        raise ValueError(f"Corrupt sensor data detected for robot {telemetry.robot_id}: ({telemetry.x}, {telemetry.y})")

    # 3. Precision Normalization (2 decimal places = centimeter accuracy)
    clean_x = round(clean_x, 2)
    clean_y = round(clean_y, 2)
    clean_battery = round(telemetry.battery, 1)

    # 4. Timestamp injection if edge device clock drifted
    timestamp = telemetry.timestamp or datetime.now(timezone.utc).isoformat()

    return {
        "robot_id": telemetry.robot_id,
        "x": clean_x,
        "y": clean_y,
        "heading": round(telemetry.heading, 1),
        "battery": clean_battery,
        "status": telemetry.status.lower(),
        "last_ping": timestamp
    }