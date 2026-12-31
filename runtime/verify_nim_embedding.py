"""Verify that the private NVIDIA embedding NIM is ready and serves the configured model."""
from __future__ import annotations

import json
import os
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


def _get_json(url: str, timeout: float) -> dict:
    request = Request(url, headers={"accept": "application/json"})
    with urlopen(request, timeout=timeout) as response:
        payload = json.loads(response.read().decode("utf-8"))
    if not isinstance(payload, dict):
        raise ValueError(f"Expected a JSON object from {url}")
    return payload


def verify_nim(base_url: str, expected_model: str, timeout: float = 10.0) -> tuple[bool, str]:
    base = base_url.rstrip("/")
    try:
        health = _get_json(f"{base}/v1/health/ready", timeout)
        if health.get("status") not in ("ready", "ok", "healthy", None):
            return False, f"NIM readiness response is not ready: {health}"
        models = _get_json(f"{base}/v1/models", timeout)
        entries = models.get("data")
        if not isinstance(entries, list):
            return False, "NIM /v1/models response has no data array"
        served = {
            entry.get("id")
            for entry in entries
            if isinstance(entry, dict) and isinstance(entry.get("id"), str)
        }
        if expected_model not in served:
            return False, f"Expected model {expected_model!r}; NIM serves: {sorted(served)}"
        return True, f"NIM is ready and serves {expected_model}"
    except (HTTPError, URLError, TimeoutError, OSError, ValueError, json.JSONDecodeError) as error:
        return False, f"NIM verification failed: {error}"


def main() -> int:
    base_url = os.getenv("NVIDIA_NIM_EMBEDDING_URL", "http://nim-embedding:8000")
    expected_model = os.getenv("NVIDIA_NIM_EMBEDDING_MODEL", "baai/bge-m3")
    timeout = float(os.getenv("NIM_VERIFY_TIMEOUT_SECONDS", "600"))
    interval = float(os.getenv("NIM_VERIFY_INTERVAL_SECONDS", "5"))
    deadline = time.monotonic() + max(0.0, timeout)

    while True:
        ok, message = verify_nim(base_url, expected_model)
        if ok:
            print(message)
            return 0
        if time.monotonic() >= deadline:
            print(message, file=sys.stderr)
            return 1
        print(f"Waiting for private embedding NIM: {message}", file=sys.stderr)
        time.sleep(max(0.1, interval))


if __name__ == "__main__":
    raise SystemExit(main())
