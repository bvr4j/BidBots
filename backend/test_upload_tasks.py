import unittest
from unittest.mock import AsyncMock, MagicMock, patch
import uuid
from fastapi.testclient import TestClient

from backend.main import app


class TestUploadTasks(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.valid_warehouse_id = str(uuid.uuid4())
        self.valid_task_payload = [
            {
                "tracking_number": "PKG-001",
                "weight_kg": 5.5,
                "priority_level": 1,
                "warehouse_id": self.valid_warehouse_id,
                "pickup_x": 10.0,
                "pickup_y": 15.0,
                "dropoff_x": 20.0,
                "dropoff_y": 25.0,
            },
            {
                "tracking_number": "PKG-002",
                "weight_kg": 12.0,
                "priority_level": 2,
                "warehouse_id": self.valid_warehouse_id,
                "pickup_x": 30.0,
                "pickup_y": 35.0,
                "dropoff_x": 40.0,
                "dropoff_y": 45.0,
            },
        ]

    @patch("backend.main.broadcast_new_tasks", new_callable=AsyncMock)
    @patch("backend.main.get_supabase_client")
    def test_upload_tasks_success(self, mock_get_supabase, mock_broadcast):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase

        mock_pkg_table = MagicMock()
        mock_task_table = MagicMock()

        def get_table(name):
            if name == "packages":
                return mock_pkg_table
            elif name == "tasks":
                return mock_task_table
            return MagicMock()

        mock_supabase.table.side_effect = get_table

        # Mock packages response
        mock_pkg_res = MagicMock()
        mock_pkg_res.data = [
            {"package_id": "pkg-uuid-1", "tracking_number": "PKG-001"},
            {"package_id": "pkg-uuid-2", "tracking_number": "PKG-002"},
        ]
        mock_pkg_table.insert.return_value.execute.return_value = mock_pkg_res

        # Mock tasks response
        mock_task_res = MagicMock()
        mock_task_res.data = [
            {
                "task_id": "task-uuid-1",
                "package_id": "pkg-uuid-1",
                "warehouse_id": self.valid_warehouse_id,
                "pickup_x": 10.0,
                "pickup_y": 15.0,
                "dropoff_x": 20.0,
                "dropoff_y": 25.0,
                "status": "pending",
            },
            {
                "task_id": "task-uuid-2",
                "package_id": "pkg-uuid-2",
                "warehouse_id": self.valid_warehouse_id,
                "pickup_x": 30.0,
                "pickup_y": 35.0,
                "dropoff_x": 40.0,
                "dropoff_y": 45.0,
                "status": "pending",
            },
        ]
        mock_task_table.insert.return_value.execute.return_value = mock_task_res

        response = self.client.post("/upload-tasks", json=self.valid_task_payload)

        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertEqual(data["status"], "success")
        self.assertEqual(data["count"], 2)
        self.assertEqual(len(data["tasks"]), 2)
        self.assertEqual(data["tasks"][0]["task_id"], "task-uuid-1")

        # Verify broadcaster called with created tasks
        mock_broadcast.assert_called_once_with(mock_task_res.data)

        # Verify package insert payload omitted status/assigned_robot_id
        pkg_calls = mock_pkg_table.insert.call_args[0][0]
        self.assertEqual(len(pkg_calls), 2)
        self.assertEqual(pkg_calls[0]["tracking_number"], "PKG-001")

        # Verify tasks insert payload linked package_id and omitted status
        task_calls = mock_task_table.insert.call_args[0][0]
        self.assertEqual(len(task_calls), 2)
        self.assertEqual(task_calls[0]["package_id"], "pkg-uuid-1")
        self.assertNotIn("status", task_calls[0])

    def test_upload_tasks_invalid_data_negative_weight(self):
        payload = [
            {
                "tracking_number": "PKG-003",
                "weight_kg": -5.0,  # Invalid: gt=0.0
                "pickup_x": 0.0,
                "pickup_y": 0.0,
                "dropoff_x": 10.0,
                "dropoff_y": 10.0,
            }
        ]
        response = self.client.post("/upload-tasks", json=payload)
        self.assertEqual(response.status_code, 422)

    def test_upload_tasks_invalid_data_missing_coordinates(self):
        payload = [
            {
                "tracking_number": "PKG-004",
                "weight_kg": 5.0,
                # Missing coordinates
            }
        ]
        response = self.client.post("/upload-tasks", json=payload)
        self.assertEqual(response.status_code, 422)

    def test_upload_tasks_empty_list(self):
        response = self.client.post("/upload-tasks", json=[])
        self.assertEqual(response.status_code, 400)
        self.assertIn("At least one task must be provided", response.json()["detail"])

    @patch("backend.main.get_supabase_client")
    def test_upload_tasks_package_insert_failure(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase
        mock_pkg_table = MagicMock()
        mock_supabase.table.return_value = mock_pkg_table
        mock_pkg_table.insert.return_value.execute.side_effect = Exception("DB connection timeout")

        response = self.client.post("/upload-tasks", json=self.valid_task_payload)
        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json()["detail"], "Failed to persist package records.")

    @patch("backend.main.get_supabase_client")
    def test_upload_tasks_task_insert_failure(self, mock_get_supabase):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase

        mock_pkg_table = MagicMock()
        mock_task_table = MagicMock()

        def get_table(name):
            if name == "packages":
                return mock_pkg_table
            elif name == "tasks":
                return mock_task_table
            return MagicMock()

        mock_supabase.table.side_effect = get_table

        # Package insert succeeds
        mock_pkg_res = MagicMock()
        mock_pkg_res.data = [{"package_id": "pkg-uuid-1"}, {"package_id": "pkg-uuid-2"}]
        mock_pkg_table.insert.return_value.execute.return_value = mock_pkg_res

        # Task insert fails
        mock_task_table.insert.return_value.execute.side_effect = Exception("Foreign key constraint violation")

        response = self.client.post("/upload-tasks", json=self.valid_task_payload)
        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json()["detail"], "Failed to persist task records.")

    @patch("backend.main.broadcast_new_tasks", new_callable=AsyncMock)
    @patch("backend.main.get_supabase_client")
    def test_upload_tasks_broadcast_failure_does_not_fail_request(self, mock_get_supabase, mock_broadcast):
        mock_supabase = MagicMock()
        mock_get_supabase.return_value = mock_supabase

        mock_pkg_table = MagicMock()
        mock_task_table = MagicMock()

        def get_table(name):
            if name == "packages":
                return mock_pkg_table
            elif name == "tasks":
                return mock_task_table
            return MagicMock()

        mock_supabase.table.side_effect = get_table

        mock_pkg_res = MagicMock()
        mock_pkg_res.data = [{"package_id": "pkg-1"}]
        mock_pkg_table.insert.return_value.execute.return_value = mock_pkg_res

        mock_task_res = MagicMock()
        mock_task_res.data = [{"task_id": "task-1", "package_id": "pkg-1"}]
        mock_task_table.insert.return_value.execute.return_value = mock_task_res

        # Broadcaster raises exception (e.g. WebSocket connection dropped)
        mock_broadcast.side_effect = Exception("WebSocket broadcast connection reset")

        payload = [self.valid_task_payload[0]]
        response = self.client.post("/upload-tasks", json=payload)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["count"], 1)

    def test_existing_endpoints(self):
        res_root = self.client.get("/")
        self.assertEqual(res_root.status_code, 200)
        self.assertEqual(res_root.json(), {"message": "BidBots API is running"})

        res_health = self.client.get("/health")
        self.assertEqual(res_health.status_code, 200)
        self.assertEqual(res_health.json(), {"status": "healthy"})

    def test_openapi_schema(self):
        res_docs = self.client.get("/openapi.json")
        self.assertEqual(res_docs.status_code, 200)
        openapi = res_docs.json()
        self.assertIn("/upload-tasks", openapi["paths"])
        self.assertIn("post", openapi["paths"]["/upload-tasks"])


if __name__ == "__main__":
    unittest.main()
