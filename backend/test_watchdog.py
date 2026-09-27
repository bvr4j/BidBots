import unittest
from unittest.mock import AsyncMock, MagicMock, patch
from datetime import datetime, timezone, timedelta
import asyncio


class TestWatchdog(unittest.TestCase):
    """Unit tests for the fleet watchdog."""

    def setUp(self):
        self.robot_id = "AMR-ROBOT-01"
        self.other_robot_id = "AMR-ROBOT-02"
        self.task_id_1 = "task-uuid-1"
        self.task_id_2 = "task-uuid-2"

    def _make_supabase_mock(self):
        """Create a mock Supabase client that returns different tables based on table name."""
        mock_supabase = MagicMock()
        
        # Create separate mock tables
        mock_fleet_table = MagicMock()
        mock_tasks_table = MagicMock()
        
        def get_table(table_name):
            if table_name == "fleet_status":
                return mock_fleet_table
            elif table_name == "tasks":
                return mock_tasks_table
            return MagicMock()
        
        mock_supabase.table.side_effect = get_table
        return mock_supabase, mock_fleet_table, mock_tasks_table

    def _setup_stale_scan(self, mock_fleet_table, robots_data):
        """Setup the stale robot scan query chain on fleet_status table."""
        mock_select = MagicMock()
        mock_select.execute.return_value = MagicMock(data=robots_data)
        mock_select.neq.return_value = mock_select
        mock_select.lt.return_value = mock_select
        mock_fleet_table.select.return_value = mock_select
        return mock_select

    def _setup_offline_update(self, mock_fleet_table, affected_rows=None):
        """Setup the conditional offline update query chain on fleet_status table."""
        mock_update = MagicMock()
        mock_update.execute.return_value = MagicMock(data=affected_rows or [])
        mock_update.eq.return_value = mock_update
        mock_update.neq.return_value = mock_update
        mock_update.lt.return_value = mock_update
        mock_fleet_table.update.return_value = mock_update
        return mock_update

    def _setup_task_requeue(self, mock_tasks_table, affected_rows=None):
        """Setup the task requeue query chain on tasks table."""
        mock_update = MagicMock()
        mock_update.execute.return_value = MagicMock(data=affected_rows or [])
        mock_update.eq.return_value = mock_update
        mock_tasks_table.update.return_value = mock_update
        return mock_update

    @patch("backend.watchdog.broadcast_new_tasks", new_callable=AsyncMock)
    @patch("backend.watchdog.get_supabase_client")
    @patch("backend.watchdog.asyncio.sleep", new_callable=AsyncMock)
    def test_01_stale_robot_detected(self, mock_sleep, mock_get_supabase, mock_broadcast):
        """Test 1: A stale non-offline robot is detected."""
        mock_supabase, mock_fleet_table, mock_tasks_table = self._make_supabase_mock()
        mock_get_supabase.return_value = mock_supabase

        # Stale scan returns one stale robot
        stale_time = (datetime.now(timezone.utc) - timedelta(seconds=15)).isoformat()
        self._setup_stale_scan(mock_fleet_table, [{"robot_id": self.robot_id, "last_ping": stale_time}])

        # Offline update succeeds (1 row affected)
        self._setup_offline_update(mock_fleet_table, affected_rows=[{"robot_id": self.robot_id}])

        # No tasks to requeue
        self._setup_task_requeue(mock_tasks_table, affected_rows=[])

        # Stop the loop after one iteration
        mock_sleep.side_effect = StopAsyncIteration

        # Run the watchdog
        from backend.watchdog import fleet_watchdog_loop
        with self.assertRaises(StopAsyncIteration):
            asyncio.run(fleet_watchdog_loop())

        # Verify stale scan was called on fleet_status
        mock_fleet_table.select.assert_called_once_with("robot_id, last_ping")
        mock_fleet_table.select.return_value.neq.assert_called_once_with("status", "offline")
        mock_fleet_table.select.return_value.neq.return_value.lt.assert_called_once()

        # Verify offline update was called on fleet_status
        mock_fleet_table.update.assert_called_once()
        update_call = mock_fleet_table.update.call_args
        self.assertEqual(update_call[0][0], {"status": "offline"})

    @patch("backend.watchdog.broadcast_new_tasks", new_callable=AsyncMock)
    @patch("backend.watchdog.get_supabase_client")
    @patch("backend.watchdog.asyncio.sleep", new_callable=AsyncMock)
    def test_02_fresh_robot_ignored(self, mock_sleep, mock_get_supabase, mock_broadcast):
        """Test 2: A fresh robot (last_ping within timeout) is ignored."""
        mock_supabase, mock_fleet_table, mock_tasks_table = self._make_supabase_mock()
        mock_get_supabase.return_value = mock_supabase

        # Fresh robot - last_ping within 10 seconds
        # The scan query will filter by lt(last_ping, cutoff), so a fresh robot won't appear in results
        self._setup_stale_scan(mock_fleet_table, [])  # Empty result because fresh robot is filtered out by lt()

        mock_sleep.side_effect = StopAsyncIteration

        from backend.watchdog import fleet_watchdog_loop
        with self.assertRaises(StopAsyncIteration):
            asyncio.run(fleet_watchdog_loop())

        # Verify no failsafe executed - no offline update, no task requeue
        mock_fleet_table.update.assert_not_called()
        mock_tasks_table.update.assert_not_called()
        mock_broadcast.assert_not_awaited()

    @patch("backend.watchdog.broadcast_new_tasks", new_callable=AsyncMock)
    @patch("backend.watchdog.get_supabase_client")
    @patch("backend.watchdog.asyncio.sleep", new_callable=AsyncMock)
    def test_03_already_offline_robot_ignored(self, mock_sleep, mock_get_supabase, mock_broadcast):
        """Test 3: An already-offline robot is ignored by the stale scan."""
        mock_supabase, mock_fleet_table, mock_tasks_table = self._make_supabase_mock()
        mock_get_supabase.return_value = mock_supabase

        # The scan query filters out offline robots with neq("status", "offline")
        # So offline robots never appear in stale_robots
        self._setup_stale_scan(mock_fleet_table, [])

        mock_sleep.side_effect = StopAsyncIteration

        from backend.watchdog import fleet_watchdog_loop
        with self.assertRaises(StopAsyncIteration):
            asyncio.run(fleet_watchdog_loop())

        # No failsafe should execute
        mock_fleet_table.update.assert_not_called()
        mock_tasks_table.update.assert_not_called()

    @patch("backend.watchdog.broadcast_new_tasks", new_callable=AsyncMock)
    @patch("backend.watchdog.get_supabase_client")
    @patch("backend.watchdog.asyncio.sleep", new_callable=AsyncMock)
    def test_04_stale_robot_conditionally_marked_offline(self, mock_sleep, mock_get_supabase, mock_broadcast):
        """Test 4: A stale robot is conditionally marked offline with liveness re-check."""
        mock_supabase, mock_fleet_table, mock_tasks_table = self._make_supabase_mock()
        mock_get_supabase.return_value = mock_supabase

        stale_time = (datetime.now(timezone.utc) - timedelta(seconds=15)).isoformat()
        self._setup_stale_scan(mock_fleet_table, [{"robot_id": self.robot_id, "last_ping": stale_time}])

        # Offline update succeeds
        self._setup_offline_update(mock_fleet_table, affected_rows=[{"robot_id": self.robot_id, "status": "offline"}])

        # No tasks to requeue
        self._setup_task_requeue(mock_tasks_table, affected_rows=[])

        mock_sleep.side_effect = StopAsyncIteration

        from backend.watchdog import fleet_watchdog_loop
        with self.assertRaises(StopAsyncIteration):
            asyncio.run(fleet_watchdog_loop())

        # Verify the conditional offline update chain on fleet_status
        mock_fleet_table.update.assert_called_once()
        update_call = mock_fleet_table.update.call_args
        self.assertEqual(update_call[0][0], {"status": "offline"})

        # Verify the chain: eq("robot_id") -> neq("status", "offline") -> lt("last_ping", cutoff)
        eq_call = mock_fleet_table.update.return_value.eq.call_args
        self.assertEqual(eq_call[0][0], "robot_id")
        self.assertEqual(eq_call[0][1], self.robot_id)
        mock_fleet_table.update.return_value.neq.assert_called_once_with(
            "status", "offline"
        )
        offline_lt_call = mock_fleet_table.update.return_value.lt.call_args
        self.assertEqual(offline_lt_call.args[0], "last_ping")
        scan_lt_call = mock_fleet_table.select.return_value.lt.call_args
        self.assertEqual(scan_lt_call.args[0], "last_ping")
        self.assertEqual(offline_lt_call.args[1], scan_lt_call.args[1])

    @patch("backend.watchdog.broadcast_new_tasks", new_callable=AsyncMock)
    @patch("backend.watchdog.get_supabase_client")
    @patch("backend.watchdog.asyncio.sleep", new_callable=AsyncMock)
    def test_05_only_assigned_tasks_requeued(self, mock_sleep, mock_get_supabase, mock_broadcast):
        """Test 5: Only tasks with assigned_robot_id=stale AND status='assigned' are requeued."""
        mock_supabase, mock_fleet_table, mock_tasks_table = self._make_supabase_mock()
        mock_get_supabase.return_value = mock_supabase

        stale_time = (datetime.now(timezone.utc) - timedelta(seconds=15)).isoformat()
        self._setup_stale_scan(mock_fleet_table, [{"robot_id": self.robot_id, "last_ping": stale_time}])

        self._setup_offline_update(mock_fleet_table, affected_rows=[{"robot_id": self.robot_id}])

        # Task requeue returns one freed task
        freed_task = {
            "task_id": self.task_id_1,
            "status": "pending",
            "assigned_robot_id": None,
        }
        self._setup_task_requeue(mock_tasks_table, affected_rows=[freed_task])

        mock_sleep.side_effect = StopAsyncIteration

        from backend.watchdog import fleet_watchdog_loop
        with self.assertRaises(StopAsyncIteration):
            asyncio.run(fleet_watchdog_loop())

        # Verify task requeue was called on tasks table with correct conditions
        mock_tasks_table.update.assert_called_once()
        task_update_call = mock_tasks_table.update.call_args
        self.assertEqual(task_update_call[0][0], {"status": "pending", "assigned_robot_id": None})

        # Verify the chain: eq("assigned_robot_id") -> eq("status", "assigned")
        eq_calls = mock_tasks_table.update.return_value.eq.call_args_list
        self.assertEqual(len(eq_calls), 2)
        
        assigned_eq = eq_calls[0]
        self.assertEqual(assigned_eq[0][0], "assigned_robot_id")
        self.assertEqual(assigned_eq[0][1], self.robot_id)
        
        status_eq = eq_calls[1]
        self.assertEqual(status_eq[0][0], "status")
        self.assertEqual(status_eq[0][1], "assigned")

    @patch("backend.watchdog.broadcast_new_tasks", new_callable=AsyncMock)
    @patch("backend.watchdog.get_supabase_client")
    @patch("backend.watchdog.asyncio.sleep", new_callable=AsyncMock)
    def test_06_requeued_tasks_have_correct_values(self, mock_sleep, mock_get_supabase, mock_broadcast):
        """Test 6: Requeued tasks have status='pending' and assigned_robot_id=None."""
        mock_supabase, mock_fleet_table, mock_tasks_table = self._make_supabase_mock()
        mock_get_supabase.return_value = mock_supabase

        stale_time = (datetime.now(timezone.utc) - timedelta(seconds=15)).isoformat()
        self._setup_stale_scan(mock_fleet_table, [{"robot_id": self.robot_id, "last_ping": stale_time}])

        self._setup_offline_update(mock_fleet_table, affected_rows=[{"robot_id": self.robot_id}])

        freed_task = {
            "task_id": self.task_id_1,
            "status": "pending",
            "assigned_robot_id": None,
            "warehouse_id": "wh-1",
        }
        self._setup_task_requeue(mock_tasks_table, affected_rows=[freed_task])

        mock_sleep.side_effect = StopAsyncIteration

        from backend.watchdog import fleet_watchdog_loop
        with self.assertRaises(StopAsyncIteration):
            asyncio.run(fleet_watchdog_loop())

        # Verify the update payload
        task_update_call = mock_tasks_table.update.call_args
        update_payload = task_update_call[0][0]
        self.assertEqual(update_payload["status"], "pending")
        self.assertIsNone(update_payload["assigned_robot_id"])

    @patch("backend.watchdog.broadcast_new_tasks", new_callable=AsyncMock)
    @patch("backend.watchdog.get_supabase_client")
    @patch("backend.watchdog.asyncio.sleep", new_callable=AsyncMock)
    def test_07_multiple_assigned_tasks_requeued(self, mock_sleep, mock_get_supabase, mock_broadcast):
        """Test 7: Multiple assigned tasks for the same stale robot are all requeued."""
        mock_supabase, mock_fleet_table, mock_tasks_table = self._make_supabase_mock()
        mock_get_supabase.return_value = mock_supabase

        stale_time = (datetime.now(timezone.utc) - timedelta(seconds=15)).isoformat()
        self._setup_stale_scan(mock_fleet_table, [{"robot_id": self.robot_id, "last_ping": stale_time}])

        self._setup_offline_update(mock_fleet_table, affected_rows=[{"robot_id": self.robot_id}])

        freed_tasks = [
            {"task_id": self.task_id_1, "status": "pending", "assigned_robot_id": None},
            {"task_id": self.task_id_2, "status": "pending", "assigned_robot_id": None},
        ]
        self._setup_task_requeue(mock_tasks_table, affected_rows=freed_tasks)

        mock_sleep.side_effect = StopAsyncIteration

        from backend.watchdog import fleet_watchdog_loop
        with self.assertRaises(StopAsyncIteration):
            asyncio.run(fleet_watchdog_loop())

        # Verify broadcast was called with both tasks
        mock_broadcast.assert_awaited_once()
        broadcast_args = mock_broadcast.call_args[0][0]
        self.assertEqual(len(broadcast_args), 2)
        self.assertEqual(broadcast_args[0]["task_id"], self.task_id_1)
        self.assertEqual(broadcast_args[1]["task_id"], self.task_id_2)

    @patch("backend.watchdog.broadcast_new_tasks", new_callable=AsyncMock)
    @patch("backend.watchdog.get_supabase_client")
    @patch("backend.watchdog.asyncio.sleep", new_callable=AsyncMock)
    def test_08_freed_tasks_passed_to_broadcast(self, mock_sleep, mock_get_supabase, mock_broadcast):
        """Test 8: Freed tasks are passed to broadcast_new_tasks."""
        mock_supabase, mock_fleet_table, mock_tasks_table = self._make_supabase_mock()
        mock_get_supabase.return_value = mock_supabase

        stale_time = (datetime.now(timezone.utc) - timedelta(seconds=15)).isoformat()
        self._setup_stale_scan(mock_fleet_table, [{"robot_id": self.robot_id, "last_ping": stale_time}])

        self._setup_offline_update(mock_fleet_table, affected_rows=[{"robot_id": self.robot_id}])

        freed_task = {"task_id": self.task_id_1, "status": "pending", "assigned_robot_id": None}
        self._setup_task_requeue(mock_tasks_table, affected_rows=[freed_task])

        mock_sleep.side_effect = StopAsyncIteration

        from backend.watchdog import fleet_watchdog_loop
        with self.assertRaises(StopAsyncIteration):
            asyncio.run(fleet_watchdog_loop())

        mock_broadcast.assert_awaited_once_with([freed_task])

    @patch("backend.watchdog.broadcast_new_tasks", new_callable=AsyncMock)
    @patch("backend.watchdog.get_supabase_client")
    @patch("backend.watchdog.asyncio.sleep", new_callable=AsyncMock)
    def test_09_no_broadcast_when_no_tasks_freed(self, mock_sleep, mock_get_supabase, mock_broadcast):
        """Test 9: No broadcast occurs when no tasks are freed."""
        mock_supabase, mock_fleet_table, mock_tasks_table = self._make_supabase_mock()
        mock_get_supabase.return_value = mock_supabase

        stale_time = (datetime.now(timezone.utc) - timedelta(seconds=15)).isoformat()
        self._setup_stale_scan(mock_fleet_table, [{"robot_id": self.robot_id, "last_ping": stale_time}])

        self._setup_offline_update(mock_fleet_table, affected_rows=[{"robot_id": self.robot_id}])

        # No tasks to requeue
        self._setup_task_requeue(mock_tasks_table, affected_rows=[])

        mock_sleep.side_effect = StopAsyncIteration

        from backend.watchdog import fleet_watchdog_loop
        with self.assertRaises(StopAsyncIteration):
            asyncio.run(fleet_watchdog_loop())

        mock_broadcast.assert_not_awaited()

    @patch("backend.watchdog.broadcast_new_tasks", new_callable=AsyncMock)
    @patch("backend.watchdog.get_supabase_client")
    @patch("backend.watchdog.asyncio.sleep", new_callable=AsyncMock)
    def test_10_broadcast_exception_does_not_kill_watchdog(self, mock_sleep, mock_get_supabase, mock_broadcast):
        """Test 10: A broadcast exception does not terminate the watchdog loop."""
        mock_supabase, mock_fleet_table, mock_tasks_table = self._make_supabase_mock()
        mock_get_supabase.return_value = mock_supabase

        stale_time = (datetime.now(timezone.utc) - timedelta(seconds=15)).isoformat()
        stale_scan = self._setup_stale_scan(
            mock_fleet_table,
            [{"robot_id": self.robot_id, "last_ping": stale_time}],
        )
        stale_scan.execute.side_effect = [
            MagicMock(data=[{"robot_id": self.robot_id, "last_ping": stale_time}]),
            MagicMock(data=[]),
        ]

        self._setup_offline_update(mock_fleet_table, affected_rows=[{"robot_id": self.robot_id}])

        freed_task = {"task_id": self.task_id_1, "status": "pending", "assigned_robot_id": None}
        self._setup_task_requeue(mock_tasks_table, affected_rows=[freed_task])

        # Broadcast raises an exception
        mock_broadcast.side_effect = Exception("WebSocket connection failed")

        # Allow two iterations: first with exception, second stop
        call_count = 0
        async def sleep_side_effect(*args):
            nonlocal call_count
            call_count += 1
            if call_count == 1:
                return None  # Allow the next watchdog iteration
            raise StopAsyncIteration  # Stop after second check

        mock_sleep.side_effect = sleep_side_effect

        from backend.watchdog import fleet_watchdog_loop
        with self.assertRaises(StopAsyncIteration):
            asyncio.run(fleet_watchdog_loop())

        # The next scan occurs after the broadcast exception, and no robot is
        # processed again once the subsequent scan is empty.
        self.assertEqual(call_count, 2)
        self.assertEqual(stale_scan.execute.call_count, 2)
        mock_fleet_table.update.assert_called_once()
        mock_tasks_table.update.assert_called_once()

    @patch("backend.watchdog.broadcast_new_tasks", new_callable=AsyncMock)
    @patch("backend.watchdog.get_supabase_client")
    @patch("backend.watchdog.asyncio.sleep", new_callable=AsyncMock)
    def test_11_supabase_exception_does_not_kill_loop(self, mock_sleep, mock_get_supabase, mock_broadcast):
        """Test 11: A Supabase/query exception does not terminate the watchdog loop."""
        mock_supabase, mock_fleet_table, mock_tasks_table = self._make_supabase_mock()
        mock_get_supabase.return_value = mock_supabase

        # The initial scan raises; the next scan succeeds and is empty.
        stale_scan = self._setup_stale_scan(mock_fleet_table, [])
        stale_scan.execute.side_effect = [Exception("DB connection timeout"), MagicMock(data=[])]

        call_count = 0
        async def sleep_side_effect(*args):
            nonlocal call_count
            call_count += 1
            if call_count == 1:
                return None
            raise StopAsyncIteration

        mock_sleep.side_effect = sleep_side_effect

        from backend.watchdog import fleet_watchdog_loop
        with self.assertRaises(StopAsyncIteration):
            asyncio.run(fleet_watchdog_loop())

        # A second scan proves the loop survived the database exception.
        self.assertEqual(call_count, 2)
        self.assertEqual(stale_scan.execute.call_count, 2)

    @patch("backend.watchdog.broadcast_new_tasks", new_callable=AsyncMock)
    @patch("backend.watchdog.get_supabase_client")
    @patch("backend.watchdog.asyncio.sleep", new_callable=AsyncMock)
    def test_12_in_transit_task_not_requeued(self, mock_sleep, mock_get_supabase, mock_broadcast):
        """Test 12: An in_transit task is NOT requeued."""
        mock_supabase, mock_fleet_table, mock_tasks_table = self._make_supabase_mock()
        mock_get_supabase.return_value = mock_supabase

        stale_time = (datetime.now(timezone.utc) - timedelta(seconds=15)).isoformat()
        self._setup_stale_scan(mock_fleet_table, [{"robot_id": self.robot_id, "last_ping": stale_time}])

        self._setup_offline_update(mock_fleet_table, affected_rows=[{"robot_id": self.robot_id}])

        # Simulate a real in_transit row and apply the query's filters to it.
        in_transit_task = {
            "task_id": self.task_id_1,
            "status": "in_transit",
            "assigned_robot_id": self.robot_id,
        }
        task_update = self._setup_task_requeue(mock_tasks_table, affected_rows=[])

        def apply_task_update():
            filters = {
                call.args[0]: call.args[1]
                for call in task_update.eq.call_args_list
            }
            if all(in_transit_task.get(column) == value for column, value in filters.items()):
                in_transit_task.update(mock_tasks_table.update.call_args.args[0])
                return MagicMock(data=[in_transit_task.copy()])
            return MagicMock(data=[])

        task_update.execute.side_effect = apply_task_update

        mock_sleep.side_effect = StopAsyncIteration

        from backend.watchdog import fleet_watchdog_loop
        with self.assertRaises(StopAsyncIteration):
            asyncio.run(fleet_watchdog_loop())

        # Verify the requeue query filters by status='assigned' (not 'in_transit')
        mock_tasks_table.update.assert_called_once()
        task_update_call = mock_tasks_table.update.call_args
        update_payload = task_update_call[0][0]
        self.assertEqual(update_payload["status"], "pending")

        # The status eq filter should be 'assigned'
        eq_calls = mock_tasks_table.update.return_value.eq.call_args_list
        status_eq = None
        for call in eq_calls:
            if call[0][0] == "status":
                status_eq = call
        self.assertIsNotNone(status_eq)
        self.assertEqual(status_eq[0][1], "assigned")
        self.assertEqual(in_transit_task["status"], "in_transit")
        mock_broadcast.assert_not_awaited()

    @patch("backend.watchdog.broadcast_new_tasks", new_callable=AsyncMock)
    @patch("backend.watchdog.get_supabase_client")
    @patch("backend.watchdog.asyncio.sleep", new_callable=AsyncMock)
    def test_13_other_robot_tasks_not_modified(self, mock_sleep, mock_get_supabase, mock_broadcast):
        """Test 13: Tasks belonging to another robot are NOT modified."""
        mock_supabase, mock_fleet_table, mock_tasks_table = self._make_supabase_mock()
        mock_get_supabase.return_value = mock_supabase

        stale_time = (datetime.now(timezone.utc) - timedelta(seconds=15)).isoformat()
        self._setup_stale_scan(mock_fleet_table, [{"robot_id": self.robot_id, "last_ping": stale_time}])

        self._setup_offline_update(mock_fleet_table, affected_rows=[{"robot_id": self.robot_id}])

        # Simulate assigned tasks for both robots and apply the query predicates.
        robot_tasks = [
            {"task_id": self.task_id_1, "status": "assigned", "assigned_robot_id": self.robot_id},
            {"task_id": self.task_id_2, "status": "assigned", "assigned_robot_id": self.other_robot_id},
        ]
        task_update = self._setup_task_requeue(mock_tasks_table, affected_rows=[])

        def apply_task_update():
            filters = {
                call.args[0]: call.args[1]
                for call in task_update.eq.call_args_list
            }
            updated = []
            for task in robot_tasks:
                if all(task.get(column) == value for column, value in filters.items()):
                    task.update(mock_tasks_table.update.call_args.args[0])
                    updated.append(task.copy())
            return MagicMock(data=updated)

        task_update.execute.side_effect = apply_task_update

        mock_sleep.side_effect = StopAsyncIteration

        from backend.watchdog import fleet_watchdog_loop
        with self.assertRaises(StopAsyncIteration):
            asyncio.run(fleet_watchdog_loop())

        # Verify the requeue query uses the correct robot_id
        eq_calls = mock_tasks_table.update.return_value.eq.call_args_list
        assigned_eq = None
        for call in eq_calls:
            if call[0][0] == "assigned_robot_id":
                assigned_eq = call

        self.assertIsNotNone(assigned_eq)
        self.assertEqual(assigned_eq[0][1], self.robot_id)
        self.assertNotEqual(assigned_eq[0][1], self.other_robot_id)
        self.assertEqual(robot_tasks[0]["status"], "pending")
        self.assertIsNone(robot_tasks[0]["assigned_robot_id"])
        self.assertEqual(robot_tasks[1]["status"], "assigned")
        self.assertEqual(robot_tasks[1]["assigned_robot_id"], self.other_robot_id)

    @patch("backend.watchdog.broadcast_new_tasks", new_callable=AsyncMock)
    @patch("backend.watchdog.get_supabase_client")
    @patch("backend.watchdog.asyncio.sleep", new_callable=AsyncMock)
    def test_14_liveness_recheck_skips_failsafe(self, mock_sleep, mock_get_supabase, mock_broadcast):
        """Test 14: Conditional offline update returning no rows skips task requeue/broadcast."""
        mock_supabase, mock_fleet_table, mock_tasks_table = self._make_supabase_mock()
        mock_get_supabase.return_value = mock_supabase

        stale_time = (datetime.now(timezone.utc) - timedelta(seconds=15)).isoformat()
        self._setup_stale_scan(mock_fleet_table, [{"robot_id": self.robot_id, "last_ping": stale_time}])

        # Liveness re-check: offline update affects 0 rows (robot sent fresh telemetry)
        self._setup_offline_update(mock_fleet_table, affected_rows=[])

        mock_sleep.side_effect = StopAsyncIteration

        from backend.watchdog import fleet_watchdog_loop
        with self.assertRaises(StopAsyncIteration):
            asyncio.run(fleet_watchdog_loop())

        # Task requeue should NOT be called (continue skips to next robot)
        mock_tasks_table.update.assert_not_called()

        # Broadcast should NOT be called
        mock_broadcast.assert_not_awaited()


if __name__ == "__main__":
    unittest.main()