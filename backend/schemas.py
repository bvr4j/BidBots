from datetime import datetime, timezone
from enum import Enum
from typing import Optional
from uuid import UUID, uuid4
from pydantic import BaseModel, Field, field_validator



class RobotStatus(str, Enum):
    """Matches the 'status' text in the fleet_status table"""
    IDLE = "Idle"
    MOVING = "Moving"
    AUCTIONING = "Auctioning"
    DEAD = "Dead"
    MAINTENANCE = "Maintenance"

class TaskStatus(str, Enum):
    """Matches the 'status' text in the tasks table"""
    PENDING = "Pending"
    AUCTIONING = "Auctioning"
    ASSIGNED = "Assigned"
    COMPLETED = "Completed"

class TaskUpload(BaseModel):
    """
    Validates data coming from the Warehouse Manager's frontend.
    this single upload payload 
    provides the exact fields  tables.
    """
    tracking_number: str = Field(..., description="Matches packages.tracking_number")
    weight_kg: float = Field(..., gt=0.0, description="Matches packages.weight_kg")
    priority_level: int = Field(default=1, description="Matches packages.priority_level")
    
    warehouse_id: Optional[UUID] = Field(default=None, description="Matches tasks.warehouse_id")
    pickup_x: float = Field(..., description="Matches tasks.pickup_x")
    pickup_y: float = Field(..., description="Matches tasks.pickup_y")
    dropoff_x: float = Field(..., description="Matches tasks.dropoff_x")
    dropoff_y: float = Field(..., description="Matches tasks.dropoff_y")

class TelemetryData(BaseModel):
    """
    Validates live hardware updates 
    
    """
    robot_id: str = Field(..., description="Matches fleet_status.robot_id")
    warehouse_id: Optional[UUID] = Field(default=None, description="Matches fleet_status.warehouse_id")
    battery_level: int = Field(..., ge=0, le=100, description="Matches fleet_status.battery_level (int4)")
    current_x: float = Field(..., description="Matches fleet_status.current_x")
    current_y: float = Field(..., description="Matches fleet_status.current_y")
    status: RobotStatus = Field(default=RobotStatus.IDLE, description="Matches fleet_status.status")
    last_ping: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc), 
        description="Matches fleet_status.last_ping"
    )

# SWARM TELEMETRY & AUCTION SCHEMAS

class TelemetryPayload(BaseModel):
    robot_id: str = Field(..., min_length=1, description="Unique hardware ID of the robot")
    x: float = Field(..., description="X coordinate in arena meters")
    y: float = Field(..., description="Y coordinate in arena meters")
    heading: float = Field(..., ge=0.0, le=360.0, description="Orientation angle in degrees")
    battery: float = Field(..., ge=0.0, le=100.0, description="Battery percentage")
    status: str = Field(default="idle", description="Current operational state")
    timestamp: Optional[str] = None

class TaskClaimPayload(BaseModel):
    task_id: UUID = Field(..., description="Matches tasks.task_id (UUID)")
    robot_id: str = Field(..., min_length=1)
    bid_cost: float = Field(..., ge=0.0, description="Calculated cost from Contract Net Protocol")
    distance_to_task: float = Field(..., ge=0.0)
    battery_level: float = Field(..., ge=0.0, le=100.0)

    @field_validator('bid_cost')
    @classmethod
    def validate_cost_math(cls, v: float, info) -> float:
        # Prevents negative or NaN bid scores from hardware anomaly
        if v != v:  # NaN check
            raise ValueError("Bid cost cannot be NaN")
        return round(v, 4)


class TaskLoadCompletePayload(BaseModel):
    """
    Payload for floor worker confirming package has been loaded onto the robot.
    Triggered via tablet when physical loading operation completes.
    """
    task_id: UUID = Field(..., description="Matches tasks.task_id (UUID)")
    robot_id: str = Field(..., min_length=1, description="Robot that received the package")


class TaskUnloadCompletePayload(BaseModel):
    """
    Payload for floor worker confirming package has been unloaded from the robot.
    Triggered via tablet when physical delivery operation completes.
    """
    task_id: UUID = Field(..., description="Matches tasks.task_id (UUID)")
    robot_id: str = Field(..., min_length=1, description="Robot that delivered the package")
