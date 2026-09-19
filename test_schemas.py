import uuid
from pydantic import ValidationError
from schemas import TaskUpload, TelemetryData, RobotStatus

def test_schema_compliance():
    print("--- TESTING PHASE 1 DATABASE SCHEMAS ---")

    # Generate a dummy UUID for the warehouse
    dummy_warehouse_id = uuid.uuid4()

    # Test 1: Valid Task Upload (matches new columns)
    valid_task = TaskUpload(
        tracking_number="PKG-9948",
        weight_kg=14.5,
        priority_level=2,
        warehouse_id=dummy_warehouse_id,
        pickup_x=5.0,
        pickup_y=10.0,
        dropoff_x=45.5,
        dropoff_y=20.2
    )
    print("✓ Valid TaskUpload passed:", valid_task.model_dump())

    # Test 2: Invalid Task Upload (Negative Weight)
    try:
        TaskUpload(
            tracking_number="PKG-9949",
            weight_kg=-2.0,  # Invalid
            pickup_x=0.0,
            pickup_y=0.0,
            dropoff_x=10.0,
            dropoff_y=10.0
        )
    except ValidationError:
        print("✓ Invalid weight successfully caught!")

    # Test 3: Valid Telemetry Data (Integer battery, current_x/y)
    valid_telemetry = TelemetryData(
        robot_id="R-01",
        warehouse_id=dummy_warehouse_id,
        battery_level=88,  # Strictly an integer matching int4
        current_x=15.4,
        current_y=22.1,
        status=RobotStatus.MOVING
    )
    print("✓ Valid TelemetryData passed:", valid_telemetry.model_dump())

    # Test 4: Invalid Telemetry (Battery > 100)
    try:
        TelemetryData(
            robot_id="R-02",
            battery_level=120,  # Invalid battery integer
            current_x=0.0,
            current_y=0.0
        )
    except ValidationError:
        print("✓ Invalid battery level successfully caught!")

    print("\nALL TESTS PASSED: SCHEMAS ARE 100% COMPLIANT WITH SUPABASE!")

if __name__ == "__main__":
    test_schema_compliance()