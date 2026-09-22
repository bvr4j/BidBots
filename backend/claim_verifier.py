import logging

try:
    from backend.schemas import TaskClaimPayload
except ModuleNotFoundError:
    from schemas import TaskClaimPayload

logger = logging.getLogger("uvicorn.error")

def verify_bid_math(claim: TaskClaimPayload) -> bool:
    """
    Re-calculates the bid cost mathematically to verify the robot didn't submit
    a corrupted or forged auction claim.
    Cost Formula: (Distance * 1.5) + ((100 - Battery) * 0.5)
    """
    expected_cost = (claim.distance_to_task * 1.5) + ((100.0 - claim.battery_level) * 0.5)
    expected_cost = round(expected_cost, 4)

    # Allow a minor tolerance for floating-point calculation differences across edge OS
    tolerance = 0.05
    if abs(claim.bid_cost - expected_cost) > tolerance:
        logger.warning(
            f"Claim rejection: Mathematical discrepancy for robot {claim.robot_id}. "
            f"Submitted: {claim.bid_cost}, Expected: {expected_cost}"
        )
        return False
    return True

async def verify_and_lock_task_claim(supabase_client, claim: TaskClaimPayload) -> bool:
    """
    Verifies state integrity against Supabase to ensure the task hasn't 
    already been claimed by another swarm robot during a network race condition.
    """
    # Validate mathematical proof of the bid
    if not verify_bid_math(claim):
        return False

    # Check Database State Integrity (Is it still 'pending'?)
    response = supabase_client.table("tasks") \
        .select("status") \
        .eq("task_id", str(claim.task_id)) \
        .execute()

    if not response.data:
        logger.error(f"Claim rejection: Task ID {claim.task_id} does not exist.")
        return False

    current_status = response.data[0].get("status")

    if current_status != "pending":
        logger.warning(f"Claim race condition rejected: Task {claim.task_id} is already '{current_status}'.")
        return False

    return True