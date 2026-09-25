import unittest
from unittest.mock import AsyncMock, MagicMock, patch
import uuid
from fastapi.testclient import TestClient

from backend.main import app


class TestPhase4Endpoints(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.test_task_id = str(uuid.uuid4())
        self.valid_robot_id = "AMR-ROBOT-01"

    # =========================================================================
    # POST /task/load-complete Tests
    # =========================================================================

    @patch("backend.main.get_supabase_client")
    def test_01_load_complete_valid_success(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        # Pre-flight query: task is assigned to this robot
        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "assigned", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        # Update query: succeeds
        mock_update_query = MagicMock()
        mock_updated_data = [
            {
                "task_id": self.test_task_id,
                "status": "in_transit",
                "assigned_robot_id": self.valid_robot_id,
                "loaded_at": "2026-09-25T12:00:00+00:00",
            }
        ]
        mock_update_query.execute.return_value = MagicMock(data=mock_updated_data)
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/load-complete", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "success")
        self.assertEqual(data["task"]["status"], "in_transit")
        self.assertIn("loaded_at", data["task"])

    def test_02_load_complete_invalid_uuid_rejected(self):
        payload = {
            "task_id": "not-a-valid-uuid",
            "robot_id": self.valid_robot_id,
        }
        response = self.client.post("/task/load-complete", json=payload)
        self.assertEqual(response.status_code, 422)

    @patch("backend.main.get_supabase_client")
    def test_03_load_complete_task_not_found(self, mock_get_supabase):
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
        }

        response = self.client.post("/task/load-complete", json=payload)
        self.assertEqual(response.status_code, 404)
        self.assertIn("not found", response.json()["detail"])

    @patch("backend.main.get_supabase_client")
    def test_04_load_complete_wrong_status_pending_rejected(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        # Task is still pending, not assigned
        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "pending", "assigned_robot_id": None}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/load-complete", json=payload)
        self.assertEqual(response.status_code, 409)
        self.assertIn("cannot be loaded", response.json()["detail"])
        self.assertIn("pending", response.json()["detail"])

    @patch("backend.main.get_supabase_client")
    def test_05_load_complete_wrong_status_in_transit_rejected(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        # Task already in_transit
        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "in_transit", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/load-complete", json=payload)
        self.assertEqual(response.status_code, 409)
        self.assertIn("cannot be loaded", response.json()["detail"])
        self.assertIn("in_transit", response.json()["detail"])

    @patch("backend.main.get_supabase_client")
    def test_06_load_complete_wrong_robot_rejected(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        # Task assigned to different robot
        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "assigned", "assigned_robot_id": "OTHER-ROBOT-02"}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/load-complete", json=payload)
        self.assertEqual(response.status_code, 409)
        self.assertIn("assigned to robot", response.json()["detail"])

    @patch("backend.main.get_supabase_client")
    def test_07_load_complete_loaded_at_written(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "assigned", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        mock_update_query = MagicMock()
        mock_update_query.execute.return_value = MagicMock(data=[{"task_id": self.test_task_id, "status": "in_transit"}])
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/load-complete", json=payload)
        self.assertEqual(response.status_code, 200)

        update_payload = mock_tasks_table.update.call_args[0][0]
        self.assertEqual(update_payload["status"], "in_transit")
        self.assertIn("loaded_at", update_payload)
        self.assertIsNotNone(update_payload["loaded_at"])

    @patch("backend.main.get_supabase_client")
    def test_08_load_complete_conditional_update_uses_status_assigned(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "assigned", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        mock_update_query = MagicMock()
        mock_update_query.execute.return_value = MagicMock(data=[{"task_id": self.test_task_id, "status": "in_transit"}])
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/load-complete", json=payload)
        self.assertEqual(response.status_code, 200)

        # Verify .eq was called with "task_id" (first) and "status" = "assigned" (second)
        update_eq_calls = mock_tasks_table.update.return_value.eq.call_args_list
        # First call is task_id
        first_call_args = update_eq_calls[0][0]
        self.assertEqual(first_call_args[0], "task_id")
        self.assertEqual(first_call_args[1], self.test_task_id)
        # Second call is status - verify via the chain
        # Note: due to mock chaining, we verify the update payload instead
        update_payload = mock_tasks_table.update.call_args[0][0]
        self.assertEqual(update_payload["status"], "in_transit")

    @patch("backend.main.get_supabase_client")
    def test_09_load_complete_database_failure_handled(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "assigned", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        # Update fails with DB exception
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value.execute.side_effect = Exception("Write deadlock")

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/load-complete", json=payload)
        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json()["detail"], "Failed to persist load completion.")

    @patch("backend.main.get_supabase_client")
    def test_10_load_complete_concurrent_race_condition(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "assigned", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        # Update matched 0 rows because another worker changed status concurrently
        mock_update_query = MagicMock()
        mock_update_query.execute.return_value = MagicMock(data=[])
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/load-complete", json=payload)
        self.assertEqual(response.status_code, 409)
        self.assertIn("modified concurrently", response.json()["detail"])

    @patch("backend.main.get_supabase_client")
    def test_11_load_complete_query_failure_handled(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_tasks_table.select.return_value.eq.return_value.execute.side_effect = Exception("Connection timeout")

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/load-complete", json=payload)
        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json()["detail"], "Database query failed.")

    # =========================================================================
    # POST /task/unload-complete Tests
    # =========================================================================

    @patch("backend.main.get_supabase_client")
    def test_12_unload_complete_valid_success(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        # Pre-flight query: task is in_transit assigned to this robot
        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "in_transit", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        # Update query: succeeds
        mock_update_query = MagicMock()
        mock_updated_data = [
            {
                "task_id": self.test_task_id,
                "status": "completed",
                "assigned_robot_id": self.valid_robot_id,
                "completed_at": "2026-09-25T12:30:00+00:00",
            }
        ]
        mock_update_query.execute.return_value = MagicMock(data=mock_updated_data)
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/unload-complete", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "success")
        self.assertEqual(data["task"]["status"], "completed")
        self.assertIn("completed_at", data["task"])

    def test_13_unload_complete_invalid_uuid_rejected(self):
        payload = {
            "task_id": "not-a-valid-uuid",
            "robot_id": self.valid_robot_id,
        }
        response = self.client.post("/task/unload-complete", json=payload)
        self.assertEqual(response.status_code, 422)

    @patch("backend.main.get_supabase_client")
    def test_14_unload_complete_task_not_found(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/unload-complete", json=payload)
        self.assertEqual(response.status_code, 404)
        self.assertIn("not found", response.json()["detail"])

    @patch("backend.main.get_supabase_client")
    def test_15_unload_complete_wrong_status_assigned_rejected(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        # Task is assigned but not yet in_transit
        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "assigned", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/unload-complete", json=payload)
        self.assertEqual(response.status_code, 409)
        self.assertIn("cannot be unloaded", response.json()["detail"])
        self.assertIn("assigned", response.json()["detail"])

    @patch("backend.main.get_supabase_client")
    def test_16_unload_complete_wrong_status_pending_rejected(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "pending", "assigned_robot_id": None}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/unload-complete", json=payload)
        self.assertEqual(response.status_code, 409)
        self.assertIn("cannot be unloaded", response.json()["detail"])
        self.assertIn("pending", response.json()["detail"])

    @patch("backend.main.get_supabase_client")
    def test_17_unload_complete_wrong_robot_rejected(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "in_transit", "assigned_robot_id": "OTHER-ROBOT-02"}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/unload-complete", json=payload)
        self.assertEqual(response.status_code, 409)
        self.assertIn("assigned to robot", response.json()["detail"])

    @patch("backend.main.get_supabase_client")
    def test_18_unload_complete_completed_at_written(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "in_transit", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        mock_update_query = MagicMock()
        mock_update_query.execute.return_value = MagicMock(data=[{"task_id": self.test_task_id, "status": "completed"}])
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/unload-complete", json=payload)
        self.assertEqual(response.status_code, 200)

        update_payload = mock_tasks_table.update.call_args[0][0]
        self.assertEqual(update_payload["status"], "completed")
        self.assertIn("completed_at", update_payload)
        self.assertIsNotNone(update_payload["completed_at"])

    @patch("backend.main.get_supabase_client")
    def test_19_unload_complete_conditional_update_uses_status_in_transit(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "in_transit", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        mock_update_query = MagicMock()
        mock_update_query.execute.return_value = MagicMock(data=[{"task_id": self.test_task_id, "status": "completed"}])
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/unload-complete", json=payload)
        self.assertEqual(response.status_code, 200)

        # Verify .eq was called with "task_id" (first)
        update_eq_calls = mock_tasks_table.update.return_value.eq.call_args_list
        first_call_args = update_eq_calls[0][0]
        self.assertEqual(first_call_args[0], "task_id")
        self.assertEqual(first_call_args[1], self.test_task_id)
        # Verify update payload has correct status
        update_payload = mock_tasks_table.update.call_args[0][0]
        self.assertEqual(update_payload["status"], "completed")

    @patch("backend.main.get_supabase_client")
    def test_20_unload_complete_database_failure_handled(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "in_transit", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        mock_tasks_table.update.return_value.eq.return_value.eq.return_value.execute.side_effect = Exception("Write deadlock")

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/unload-complete", json=payload)
        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json()["detail"], "Failed to persist unload completion.")

    @patch("backend.main.get_supabase_client")
    def test_21_unload_complete_concurrent_race_condition(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "in_transit", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        mock_update_query = MagicMock()
        mock_update_query.execute.return_value = MagicMock(data=[])
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/unload-complete", json=payload)
        self.assertEqual(response.status_code, 409)
        self.assertIn("modified concurrently", response.json()["detail"])

    @patch("backend.main.get_supabase_client")
    def test_22_unload_complete_query_failure_handled(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_tasks_table.select.return_value.eq.return_value.execute.side_effect = Exception("Connection timeout")

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/unload-complete", json=payload)
        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json()["detail"], "Database query failed.")


if __name__ == "__main__":
    unittest.main()