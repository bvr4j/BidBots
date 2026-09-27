#!/usr/bin/env python3
"""Stress-test the deployed BidBots /telemetry endpoint.

This script intentionally does not modify production code. It sends real telemetry
payloads for 10 unique robot IDs concurrently to the deployed Render endpoint, then
summarizes request results and latency.

The script is deliberately minimal and keeps to the standard library.
"""

import argparse
import json
import os
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from typing import Any, Dict, List
from urllib import error, request

DEFAULT_BASE_URL = "https://bidbots.onrender.com"
TELEMETRY_PATH = "/telemetry"
ROBOT_COUNT = 10
CONCURRENT_BATCHES = 2
HEARTBEAT_INTERVAL_SECONDS = 1.0


def iso_utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def make_robot_id(index: int) -> str:
    return f"STRESS-AMR-{index:02d}"


def build_payload(robot_id: str, index: int) -> Dict[str, Any]:
    base_x = 5.0 + (index * 2.4)
    base_y = 11.0 + (index * 1.7)
    heading = (index * 36.0) % 360.0
    battery = 90.0 - (index * 1.1)
    return {
        "robot_id": robot_id,
        "x": round(base_x, 2),
        "y": round(base_y, 2),
        "heading": round(heading, 1),
        "battery": round(battery, 1),
        "status": "Moving" if index % 2 else "idle",
        "timestamp": iso_utc_now(),
    }


def send_telemetry(url: str, robot_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    started = time.perf_counter()
    body = json.dumps(payload).encode("utf-8")
    req = request.Request(
        url,
        data=body,
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )

    try:
        with request.urlopen(req, timeout=20) as response:
            raw = response.read().decode("utf-8", errors="replace")
            elapsed_ms = round((time.perf_counter() - started) * 1000, 2)
            parsed = json.loads(raw) if raw else {}
            return {
                "robot_id": robot_id,
                "status": response.status,
                "success": True,
                "latency_ms": elapsed_ms,
                "response": parsed,
                "error": None,
            }
    except error.HTTPError as exc:
        elapsed_ms = round((time.perf_counter() - started) * 1000, 2)
        raw = exc.read().decode("utf-8", errors="replace")
        try:
            parsed = json.loads(raw) if raw else {}
        except json.JSONDecodeError:
            parsed = {"raw": raw[:500]}
        return {
            "robot_id": robot_id,
            "status": exc.code,
            "success": False,
            "latency_ms": elapsed_ms,
            "response": parsed,
            "error": str(exc),
        }
    except Exception as exc:  # pragma: no cover - network path diagnostics
        elapsed_ms = round((time.perf_counter() - started) * 1000, 2)
        return {
            "robot_id": robot_id,
            "status": None,
            "success": False,
            "latency_ms": elapsed_ms,
            "response": {"exception": type(exc).__name__},
            "error": str(exc),
        }


def run_batch(base_url: str, batch_index: int, robot_ids: List[str]) -> List[Dict[str, Any]]:
    telemetry_url = base_url.rstrip("/") + TELEMETRY_PATH
    results: List[Dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=len(robot_ids)) as executor:
        futures = {}
        for robot_id in robot_ids:
            payload = build_payload(robot_id, batch_index * len(robot_ids) + int(robot_id.split("-")[-1]))
            futures[executor.submit(send_telemetry, telemetry_url, robot_id, payload)] = robot_id
        for future in as_completed(futures):
            results.append(future.result())
    return results


def summarize(results: List[Dict[str, Any]]) -> Dict[str, Any]:
    total = len(results)
    success_count = sum(1 for result in results if result["success"])
    failure_count = total - success_count
    latencies = [result["latency_ms"] for result in results if result.get("latency_ms") is not None]
    return {
        "total_requests": total,
        "successful_requests": success_count,
        "failed_requests": failure_count,
        "minimum_latency_ms": min(latencies) if latencies else 0.0,
        "maximum_latency_ms": max(latencies) if latencies else 0.0,
        "average_latency_ms": round(sum(latencies) / len(latencies), 2) if latencies else 0.0,
        "results": results,
    }


def print_result_table(results: List[Dict[str, Any]]) -> None:
    print("\nTelemetry results per robot:")
    print("-" * 110)
    print(f"{'Robot ID':<14} {'Status':<8} {'OK':<4} {'Latency(ms)':>12} {'Detail':<50}")
    for result in sorted(results, key=lambda item: item["robot_id"]):
        status = result.get("status")
        ok = "yes" if result.get("success") else "no"
        latency = result.get("latency_ms", 0)
        detail = result.get("response") or result.get("error") or ""
        if isinstance(detail, dict):
            detail = json.dumps(detail, separators=(",", ":"))[:80]
        else:
            detail = str(detail)[:80]
        print(f"{result['robot_id']:<14} {str(status):<8} {ok:<4} {latency:>12.2f} {detail:<50}")
    print("-" * 110)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Concurrent telemetry stress test for BidBots Render backend.")
    parser.add_argument(
        "--url",
        default=os.getenv("BIDBOTS_BASE_URL", DEFAULT_BASE_URL),
        help="Base URL of the deployed backend. Defaults to https://bidbots.onrender.com or BIDBOTS_BASE_URL.",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    base_url = args.url.rstrip("/")
    robot_ids = [make_robot_id(i) for i in range(1, ROBOT_COUNT + 1)]

    print(f"Target: {base_url}")
    print(f"Unique robots: {len(robot_ids)}")
    print(f"Concurrent batches: {CONCURRENT_BATCHES}")
    print("Sending concurrent telemetry heartbeats to the real deployed /telemetry endpoint...\n")

    all_results: List[Dict[str, Any]] = []
    overall_started = time.perf_counter()
    for batch_index in range(CONCURRENT_BATCHES):
        if batch_index > 0:
            time.sleep(HEARTBEAT_INTERVAL_SECONDS)
        batch_results = run_batch(base_url, batch_index, robot_ids)
        all_results.extend(batch_results)
        print(f"Batch {batch_index + 1}/{CONCURRENT_BATCHES} complete: {len(batch_results)} requests sent.")
    total_elapsed = time.perf_counter() - overall_started

    summary = summarize(all_results)
    print_result_table(all_results)

    print("\nStress-test summary:")
    print(f"  total requests: {summary['total_requests']}")
    print(f"  successful requests: {summary['successful_requests']}")
    print(f"  failed requests: {summary['failed_requests']}")
    print(f"  minimum latency: {summary['minimum_latency_ms']} ms")
    print(f"  maximum latency: {summary['maximum_latency_ms']} ms")
    print(f"  average latency: {summary['average_latency_ms']} ms")
    print(f"  total elapsed time: {total_elapsed:.2f} s")

    if summary["failed_requests"] > 0:
        print("\nFAILURE: One or more telemetry requests failed.")
        return 1

    print("\nPASS: All telemetry requests succeeded under the tested concurrent load.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
