import unittest
from unittest.mock import AsyncMock, MagicMock, patch
import uuid
from fastapi.testclient import TestClient

from backend.main import app
from backend.schemas import TaskClaimPayload, TelemetryPayload


class TestPhase3Endpoints(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.test_task_id = str(uuid.uuid4())
        self.valid_robot_id = "AMR-ROBOT-01"

    # =========================================================================
    # POST /telemetry Tests (Items 1 - 7)
    # =========================================================================

    @patch("backend.main.get_supabase_client")
    def test_01_telemetry_valid_success(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_fleet_table = MagicMock()
        mock_supabase.table.return_value = mock_fleet_table
        mock_fleet_table.upsert.return_value.execute.return_value = MagicMock(data=[])

        payload = {
            "robot_id": self.valid_robot_id,
            "x": 12.345,
            "y": 23.456,
            "heading": 180.0,
            "battery": 85.6,
            "status": "Moving",
            "timestamp": "2026-09-22T12:00:00Z",
        }

        response = self.client.post("/telemetry", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "success")
        self.assertIn("telemetry", data)
        self.assertEqual(data["telemetry"]["robot_id"], self.valid_robot_id)

    @patch("backend.main.get_supabase_client")
    def test_02_telemetry_cleaned_before_persistence(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_fleet_table = MagicMock()
        mock_supabase.table.return_value = mock_fleet_table
        mock_fleet_table.upsert.return_value.execute.return_value = MagicMock(data=[])

        # x and y with high precision should be rounded to 2 decimal places
        payload = {
            "robot_id": self.valid_robot_id,
            "x": 10.5555,
            "y": 20.6666,
            "heading": 90.0,
            "battery": 75.44,
            "status": "MOVING",
        }

        response = self.client.post("/telemetry", json=payload)
        self.assertEqual(response.status_code, 200)

        # Inspect the payload sent to upsert
        upsert_payload = mock_fleet_table.upsert.call_args[0][0]
        self.assertEqual(upsert_payload["current_x"], 10.56)
        self.assertEqual(upsert_payload["current_y"], 20.67)
        self.assertEqual(upsert_payload["status"], "moving")
        self.assertIsNotNone(upsert_payload["last_ping"])

    @patch("backend.main.get_supabase_client")
    def test_03_telemetry_xy_mapped_to_current_xy(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_fleet_table = MagicMock()
        mock_supabase.table.return_value = mock_fleet_table
        mock_fleet_table.upsert.return_value.execute.return_value = MagicMock(data=[])

        payload = {
            "robot_id": self.valid_robot_id,
            "x": 15.0,
            "y": 25.0,
            "heading": 0.0,
            "battery": 90.0,
            "status": "idle",
        }

        response = self.client.post("/telemetry", json=payload)
        self.assertEqual(response.status_code, 200)

        upsert_payload = mock_fleet_table.upsert.call_args[0][0]
        self.assertIn("current_x", upsert_payload)
        self.assertIn("current_y", upsert_payload)
        self.assertNotIn("x", upsert_payload)
        self.assertNotIn("y", upsert_payload)
        self.assertEqual(upsert_payload["current_x"], 15.0)
        self.assertEqual(upsert_payload["current_y"], 25.0)

    @patch("backend.main.get_supabase_client")
    def test_04_telemetry_battery_mapped_to_battery_level(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_fleet_table = MagicMock()
        mock_supabase.table.return_value = mock_fleet_table
        mock_fleet_table.upsert.return_value.execute.return_value = MagicMock(data=[])

        payload = {
            "robot_id": self.valid_robot_id,
            "x": 5.0,
            "y": 5.0,
            "heading": 45.0,
            "battery": 88.6,
            "status": "idle",
        }

        response = self.client.post("/telemetry", json=payload)
        self.assertEqual(response.status_code, 200)

        upsert_payload = mock_fleet_table.upsert.call_args[0][0]
        self.assertIn("battery_level", upsert_payload)
        self.assertNotIn("battery", upsert_payload)
        self.assertIsInstance(upsert_payload["battery_level"], int)
        self.assertEqual(upsert_payload["battery_level"], 89)

    @patch("backend.main.get_supabase_client")
    def test_05_telemetry_robot_id_upsert_conflict_handling(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_fleet_table = MagicMock()
        mock_supabase.table.return_value = mock_fleet_table
        mock_fleet_table.upsert.return_value.execute.return_value = MagicMock(data=[])

        payload = {
            "robot_id": self.valid_robot_id,
            "x": 10.0,
            "y": 10.0,
            "heading": 120.0,
            "battery": 50.0,
            "status": "idle",
        }

        response = self.client.post("/telemetry", json=payload)
        self.assertEqual(response.status_code, 200)

        # Verify on_conflict keyword argument
        kwargs = mock_fleet_table.upsert.call_args[1]
        self.assertEqual(kwargs.get("on_conflict"), "robot_id")

        # Verify heading is not leaked into db payload
        upsert_payload = mock_fleet_table.upsert.call_args[0][0]
        self.assertNotIn("heading", upsert_payload)

    def test_06_telemetry_invalid_out_of_bound_rejected(self):
        # ARENA limits are 50.0m. Greater than 50.0 * 1.2 = 60.0 must raise 422
        payload = {
            "robot_id": self.valid_robot_id,
            "x": 65.0,  # Out of bounds (> 60.0)
            "y": 10.0,
            "heading": 0.0,
            "battery": 80.0,
            "status": "idle",
        }

        response = self.client.post("/telemetry", json=payload)
        self.assertEqual(response.status_code, 422)
        self.assertIn("Corrupt sensor data detected", response.json()["detail"])

    @patch("backend.main.get_supabase_client")
    def test_07_telemetry_database_failure_handled(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_fleet_table = MagicMock()
        mock_supabase.table.return_value = mock_fleet_table
        mock_fleet_table.upsert.return_value.execute.side_effect = Exception("Supabase connection timeout")

        payload = {
            "robot_id": self.valid_robot_id,
            "x": 10.0,
            "y": 10.0,
            "heading": 0.0,
            "battery": 80.0,
            "status": "idle",
        }

        response = self.client.post("/telemetry", json=payload)
        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json()["detail"], "Failed to persist telemetry update.")

    # =========================================================================
    # POST /task/claimed Tests (Items 8 - 16)
    # =========================================================================

    @patch("backend.main.get_supabase_client")
    def test_08_claim_valid_success(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        # Pre-flight query: task is pending
        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "pending"}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        # Update query: succeeds
        mock_update_query = MagicMock()
        mock_updated_data = [
            {
                "task_id": self.test_task_id,
                "status": "assigned",
                "assigned_robot_id": self.valid_robot_id,
            }
        ]
        mock_update_query.execute.return_value = MagicMock(data=mock_updated_data)
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value = mock_update_query

        # Expected formula: (distance * 1.5) + ((100 - battery) * 0.5)
        # distance = 10.0, battery = 80.0 -> (10.0 * 1.5) + (20.0 * 0.5) = 15.0 + 10.0 = 25.0
        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
            "distance_to_task": 10.0,
            "battery_level": 80.0,
            "bid_cost": 25.0,
        }

        response = self.client.post("/task/claimed", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "success")
        self.assertEqual(data["task"]["status"], "assigned")

    def test_09_claim_uuid_task_id_accepted(self):
        # Invalid UUID string should be rejected with 422 by Pydantic
        payload = {
            "task_id": "not-a-valid-uuid",
            "robot_id": self.valid_robot_id,
            "distance_to_task": 10.0,
            "battery_level": 80.0,
            "bid_cost": 25.0,
        }
        response = self.client.post("/task/claimed", json=payload)
        self.assertEqual(response.status_code, 422)

    def test_10_claim_bid_math_failure_rejected(self):
        # Distance = 10.0, battery = 80.0 -> Expected bid_cost = 25.0
        # Providing incorrect bid_cost 99.0 should be rejected
        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
            "distance_to_task": 10.0,
            "battery_level": 80.0,
            "bid_cost": 99.0,  # Math error!
        }
        response = self.client.post("/task/claimed", json=payload)
        self.assertEqual(response.status_code, 422)
        self.assertIn("mathematical verification", response.json()["detail"])

    @patch("backend.main.get_supabase_client")
    def test_11_claim_task_not_pending_already_claimed_rejected(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        # Task already assigned to another robot
        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "assigned"}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
            "distance_to_task": 10.0,
            "battery_level": 80.0,
            "bid_cost": 25.0,
        }

        response = self.client.post("/task/claimed", json=payload)
        self.assertEqual(response.status_code, 409)
        self.assertIn("already 'assigned'", response.json()["detail"])

    @patch("backend.main.get_supabase_client")
    def test_12_claim_database_update_uses_task_id_not_id(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        # Pre-flight query: pending
        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "pending"}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        # Update query: succeeds
        mock_update_query = MagicMock()
        mock_update_query.execute.return_value = MagicMock(data=[{"task_id": self.test_task_id, "status": "assigned"}])
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
            "distance_to_task": 10.0,
            "battery_level": 80.0,
            "bid_cost": 25.0,
        }

        response = self.client.post("/task/claimed", json=payload)
        self.assertEqual(response.status_code, 200)

        # Verify .eq was called with "task_id", NOT "id"
        update_eq_calls = mock_tasks_table.update.return_value.eq.call_args_list
        first_call_args = update_eq_calls[0][0]
        self.assertEqual(first_call_args[0], "task_id")
        self.assertEqual(first_call_args[1], self.test_task_id)

    @patch("backend.main.get_supabase_client")
    def test_13_claim_updates_status_to_assigned(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "pending"}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        mock_update_query = MagicMock()
        mock_update_query.execute.return_value = MagicMock(data=[{"task_id": self.test_task_id, "status": "assigned"}])
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
            "distance_to_task": 10.0,
            "battery_level": 80.0,
            "bid_cost": 25.0,
        }

        response = self.client.post("/task/claimed", json=payload)
        self.assertEqual(response.status_code, 200)

        update_payload = mock_tasks_table.update.call_args[0][0]
        self.assertEqual(update_payload["status"], "assigned")

    @patch("backend.main.get_supabase_client")
    def test_14_claim_assigned_robot_id_written(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "pending"}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        mock_update_query = MagicMock()
        mock_update_query.execute.return_value = MagicMock(data=[{"task_id": self.test_task_id, "status": "assigned"}])
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
            "distance_to_task": 10.0,
            "battery_level": 80.0,
            "bid_cost": 25.0,
        }

        response = self.client.post("/task/claimed", json=payload)
        self.assertEqual(response.status_code, 200)

        update_payload = mock_tasks_table.update.call_args[0][0]
        self.assertEqual(update_payload["assigned_robot_id"], self.valid_robot_id)

    @patch("backend.main.get_supabase_client")
    def test_15_claim_assigned_at_written(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "pending"}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        mock_update_query = MagicMock()
        mock_update_query.execute.return_value = MagicMock(data=[{"task_id": self.test_task_id, "status": "assigned"}])
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
            "distance_to_task": 10.0,
            "battery_level": 80.0,
            "bid_cost": 25.0,
        }

        response = self.client.post("/task/claimed", json=payload)
        self.assertEqual(response.status_code, 200)

        update_payload = mock_tasks_table.update.call_args[0][0]
        self.assertIn("assigned_at", update_payload)
        self.assertIsNotNone(update_payload["assigned_at"])

    @patch("backend.main.get_supabase_client")
    def test_16_claim_database_failure_handled(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "pending"}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        # Update fails with DB exception
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value.execute.side_effect = Exception("Write deadlock")

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
            "distance_to_task": 10.0,
            "battery_level": 80.0,
            "bid_cost": 25.0,
        }

        response = self.client.post("/task/claimed", json=payload)
        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json()["detail"], "Failed to persist task claim assignment.")

    @patch("backend.main.get_supabase_client")
    def test_17_claim_task_not_found(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        # Task does not exist
        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
            "distance_to_task": 10.0,
            "battery_level": 80.0,
            "bid_cost": 25.0,
        }

        response = self.client.post("/task/claimed", json=payload)
        self.assertEqual(response.status_code, 404)
        self.assertIn("not found", response.json()["detail"])

    @patch("backend.main.get_supabase_client")
    def test_18_claim_concurrent_race_condition(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "pending"}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        # Update matched 0 rows because another worker changed status concurrently
        mock_update_query = MagicMock()
        mock_update_query.execute.return_value = MagicMock(data=[])
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
            "distance_to_task": 10.0,
            "battery_level": 80.0,
            "bid_cost": 25.0,
        }

        response = self.client.post("/task/claimed", json=payload)
        self.assertEqual(response.status_code, 409)
        self.assertIn("claimed concurrently", response.json()["detail"])


if __name__ == "__main__":
    unittest.main()
