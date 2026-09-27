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
        # Chain three .eq() calls: task_id, status, assigned_robot_id
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value.eq.return_value = mock_update_query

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
        # Chain three .eq() calls
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value.eq.return_value = mock_update_query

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
        # Chain three .eq() calls: task_id, status, assigned_robot_id
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/load-complete", json=payload)
        self.assertEqual(response.status_code, 200)

        # Verify .eq was called at each level of the chain
        # First .eq() - task_id
        first_eq_calls = mock_tasks_table.update.return_value.eq.call_args_list
        self.assertEqual(len(first_eq_calls), 1)
        self.assertEqual(first_eq_calls[0][0], ("task_id", self.test_task_id))
        # Second .eq() - status
        second_eq_calls = mock_tasks_table.update.return_value.eq.return_value.eq.call_args_list
        self.assertEqual(len(second_eq_calls), 1)
        self.assertEqual(second_eq_calls[0][0], ("status", "assigned"))
        # Third .eq() - assigned_robot_id
        third_eq_calls = mock_tasks_table.update.return_value.eq.return_value.eq.return_value.eq.call_args_list
        self.assertEqual(len(third_eq_calls), 1)
        self.assertEqual(third_eq_calls[0][0], ("assigned_robot_id", self.valid_robot_id))

    @patch("backend.main.get_supabase_client")
    def test_09_load_complete_ownership_race_blocked(self, mock_get_supabase):
        """
        Test the TOCTOU ownership race condition:
        - SELECT sees task assigned to ROBOT_A
        - Before UPDATE, task is reassigned to ROBOT_B (status remains 'assigned')
        - ROBOT_A's load-complete must be rejected because assigned_robot_id != ROBOT_A
        """
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        # Initial SELECT: task assigned to ROBOT_A
        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "assigned", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        # UPDATE: 0 rows matched because assigned_robot_id is now ROBOT_B
        mock_update_query = MagicMock()
        mock_update_query.execute.return_value = MagicMock(data=[])
        # Chain three .eq() calls
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/load-complete", json=payload)
        # Must be 409 (conflict) because ownership check in UPDATE failed
        self.assertEqual(response.status_code, 409)
        self.assertIn("modified concurrently", response.json()["detail"])

        # Verify the UPDATE query included the ownership predicate
        # Check the third level of the chain for assigned_robot_id
        third_eq_calls = mock_tasks_table.update.return_value.eq.return_value.eq.return_value.eq.call_args_list
        self.assertEqual(len(third_eq_calls), 1)
        self.assertEqual(third_eq_calls[0][0], ("assigned_robot_id", self.valid_robot_id))

    @patch("backend.main.get_supabase_client")
    def test_10_load_complete_database_failure_handled(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "assigned", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        # Update fails with DB exception
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value.eq.return_value.execute.side_effect = Exception("Write deadlock")

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/load-complete", json=payload)
        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json()["detail"], "Failed to persist load completion.")

    @patch("backend.main.get_supabase_client")
    def test_11_load_complete_concurrent_race_condition(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "assigned", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        # Update matched 0 rows because another worker changed status, while
        # ownership still belongs to this robot.
        mock_update_query = MagicMock()
        mock_update_query.execute.return_value = MagicMock(data=[])
        # Chain three .eq() calls
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/load-complete", json=payload)
        self.assertEqual(response.status_code, 409)
        self.assertIn("modified concurrently", response.json()["detail"])
        status_eq_calls = mock_tasks_table.update.return_value.eq.return_value.eq.call_args_list
        self.assertEqual(status_eq_calls[0][0], ("status", "assigned"))

    @patch("backend.main.get_supabase_client")
    def test_12_load_complete_query_failure_handled(self, mock_get_supabase):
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
    def test_13_unload_complete_valid_success(self, mock_get_supabase):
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
        # Chain three .eq() calls: task_id, status, assigned_robot_id
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value.eq.return_value = mock_update_query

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

    def test_14_unload_complete_invalid_uuid_rejected(self):
        payload = {
            "task_id": "not-a-valid-uuid",
            "robot_id": self.valid_robot_id,
        }
        response = self.client.post("/task/unload-complete", json=payload)
        self.assertEqual(response.status_code, 422)

    @patch("backend.main.get_supabase_client")
    def test_15_unload_complete_task_not_found(self, mock_get_supabase):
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
    def test_16_unload_complete_wrong_status_assigned_rejected(self, mock_get_supabase):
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
    def test_17_unload_complete_wrong_status_pending_rejected(self, mock_get_supabase):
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
    def test_18_unload_complete_wrong_robot_rejected(self, mock_get_supabase):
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
    def test_19_unload_complete_completed_at_written(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "in_transit", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        mock_update_query = MagicMock()
        mock_update_query.execute.return_value = MagicMock(data=[{"task_id": self.test_task_id, "status": "completed"}])
        # Chain three .eq() calls
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value.eq.return_value = mock_update_query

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
    def test_20_unload_complete_conditional_update_uses_status_in_transit(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "in_transit", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        mock_update_query = MagicMock()
        mock_update_query.execute.return_value = MagicMock(data=[{"task_id": self.test_task_id, "status": "completed"}])
        # Chain three .eq() calls
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/unload-complete", json=payload)
        self.assertEqual(response.status_code, 200)

        # Verify .eq was called at each level of the chain
        # First .eq() - task_id
        first_eq_calls = mock_tasks_table.update.return_value.eq.call_args_list
        self.assertEqual(len(first_eq_calls), 1)
        self.assertEqual(first_eq_calls[0][0], ("task_id", self.test_task_id))
        # Second .eq() - status
        second_eq_calls = mock_tasks_table.update.return_value.eq.return_value.eq.call_args_list
        self.assertEqual(len(second_eq_calls), 1)
        self.assertEqual(second_eq_calls[0][0], ("status", "in_transit"))
        # Third .eq() - assigned_robot_id
        third_eq_calls = mock_tasks_table.update.return_value.eq.return_value.eq.return_value.eq.call_args_list
        self.assertEqual(len(third_eq_calls), 1)
        self.assertEqual(third_eq_calls[0][0], ("assigned_robot_id", self.valid_robot_id))

    @patch("backend.main.get_supabase_client")
    def test_21_unload_complete_ownership_race_blocked(self, mock_get_supabase):
        """
        Test the TOCTOU ownership race condition for unload-complete:
        - SELECT sees task in_transit assigned to ROBOT_A
        - Before UPDATE, task is reassigned to ROBOT_B (status remains 'in_transit')
        - ROBOT_A's unload-complete must be rejected because assigned_robot_id != ROBOT_A
        """
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        # Initial SELECT: task in_transit assigned to ROBOT_A
        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "in_transit", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        # UPDATE: 0 rows matched because assigned_robot_id is now ROBOT_B
        mock_update_query = MagicMock()
        mock_update_query.execute.return_value = MagicMock(data=[])
        # Chain three .eq() calls
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/unload-complete", json=payload)
        # Must be 409 (conflict) because ownership check in UPDATE failed
        self.assertEqual(response.status_code, 409)
        self.assertIn("modified concurrently", response.json()["detail"])

        # Verify the UPDATE query included the ownership predicate
        # Check the third level of the chain for assigned_robot_id
        third_eq_calls = mock_tasks_table.update.return_value.eq.return_value.eq.return_value.eq.call_args_list
        self.assertEqual(len(third_eq_calls), 1)
        self.assertEqual(third_eq_calls[0][0], ("assigned_robot_id", self.valid_robot_id))

    @patch("backend.main.get_supabase_client")
    def test_22_unload_complete_database_failure_handled(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "in_transit", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        mock_tasks_table.update.return_value.eq.return_value.eq.return_value.eq.return_value.execute.side_effect = Exception("Write deadlock")

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/unload-complete", json=payload)
        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json()["detail"], "Failed to persist unload completion.")

    @patch("backend.main.get_supabase_client")
    def test_23_unload_complete_concurrent_race_condition(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_tasks_table = MagicMock()
        mock_supabase.table.return_value = mock_tasks_table

        mock_select_query = MagicMock()
        mock_select_query.execute.return_value = MagicMock(data=[{"status": "in_transit", "assigned_robot_id": self.valid_robot_id}])
        mock_tasks_table.select.return_value.eq.return_value = mock_select_query

        mock_update_query = MagicMock()
        mock_update_query.execute.return_value = MagicMock(data=[])
        # Chain three .eq() calls
        mock_tasks_table.update.return_value.eq.return_value.eq.return_value.eq.return_value = mock_update_query

        payload = {
            "task_id": self.test_task_id,
            "robot_id": self.valid_robot_id,
        }

        response = self.client.post("/task/unload-complete", json=payload)
        self.assertEqual(response.status_code, 409)
        self.assertIn("modified concurrently", response.json()["detail"])
        status_eq_calls = mock_tasks_table.update.return_value.eq.return_value.eq.call_args_list
        self.assertEqual(status_eq_calls[0][0], ("status", "in_transit"))

    @patch("backend.main.get_supabase_client")
    def test_24_unload_complete_query_failure_handled(self, mock_get_supabase):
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