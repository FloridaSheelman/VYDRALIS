"""Verify that the private NVIDIA embedding NIM is ready and serves the configured model."""
from __future__ import annotations

import base64
import json
import math
import os
import struct
import sys
import time
import zlib
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from uuid import UUID


def _get_json(url: str, timeout: float) -> dict:
    request = Request(url, headers={"accept": "application/json"})
    with urlopen(request, timeout=timeout) as response:
        payload = json.loads(response.read().decode("utf-8"))
    if not isinstance(payload, dict):
        raise ValueError(f"Expected a JSON object from {url}")
    return payload


def _post_json(url: str, body: dict, timeout: float):
    request = Request(
        url,
        data=json.dumps(body).encode("utf-8"),
        headers={"accept": "application/json", "content-type": "application/json"},
        method="POST",
    )
    return urlopen(request, timeout=timeout)



def _synthetic_png_data_url() -> str:
    """Build a small deterministic RGB image without filesystem or network access."""
    width = height = 224
    rows = []
    for y in range(height):
        row = bytearray([0])
        for x in range(width):
            row.extend((x % 256, y % 256, (x + y) % 256))
        rows.append(bytes(row))
    raw = b"".join(rows)

    def chunk(kind: bytes, data: bytes) -> bytes:
        return (
            struct.pack(">I", len(data))
            + kind
            + data
            + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)
        )

    png = (
        b"\\x89PNG\\r\\n\\x1a\\n"
        + chunk(b"IHDR", struct.pack(">2I5B", width, height, 8, 2, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(raw))
        + chunk(b"IEND", b"")
    )
    return "data:image/png;base64," + base64.b64encode(png).decode("ascii")


def _resolve_embedding_response(base: str, body: dict, status_code: int, timeout: float) -> tuple[bool, dict | str]:
    if status_code != 202:
        return True, body
    raw_request_id = body.get("requestId") if isinstance(body, dict) else None
    try:
        request_id = str(UUID(str(raw_request_id)))
    except (ValueError, TypeError, AttributeError):
        return False, "NIM returned HTTP 202 without a valid UUID requestId"
    for _ in range(10):
        time.sleep(0.1)
        status_request = Request(
            f"{base}/v1/status/{request_id}",
            headers={"accept": "application/json"},
        )
        with urlopen(status_request, timeout=timeout) as response:
            body = json.loads(response.read().decode("utf-8"))
            status_code = getattr(response, "status", 200)
        if not isinstance(body, dict):
            return False, "NIM status endpoint returned a non-object JSON response"
        state = str(body.get("status", "")).lower()
        if state in {"failed", "error", "cancelled", "canceled"}:
            detail = body.get("message") or body.get("detail") or state
            return False, f"NIM embedding request failed: {detail}"
        if status_code != 202 and state not in {"pending", "queued", "running", "in_progress"}:
            return True, body
    return False, "Embedding inference is still pending after 10 status checks"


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

        with _post_json(
            f"{base}/v1/embeddings",
            {
                "model": expected_model,
                "input": ["VYDRALIS private text embedding readiness check"],
                "input_type": "passage",
                "modality": "text",
                "dimensions": 1024,
                "encoding_format": "float",
                "truncate": "END",
            },
            timeout,
        ) as response:
            body = json.loads(response.read().decode("utf-8"))
            status_code = getattr(response, "status", 200)
        resolved, result = _resolve_embedding_response(base, body, status_code, timeout)
        if not resolved:
            return False, str(result)
        body = result
        rows = body.get("data") if isinstance(body, dict) else None
        if not isinstance(rows, list) or len(rows) != 1:
            return False, "Embedding smoke test returned an unexpected item count"
        row = rows[0]
        vector = row.get("embedding") if isinstance(row, dict) else None
        if not isinstance(row, dict) or row.get("index") != 0 or not isinstance(vector, list) or len(vector) != 1024:
            return False, "Embedding smoke test did not return one 1024-dimensional vector"
        if any(not isinstance(value, (int, float)) or isinstance(value, bool) or not math.isfinite(value) for value in vector):
            return False, "Text embedding smoke test returned invalid vector values"

        # Nemotron 3.5 Embed accepts document images as passage inputs. A local
        # synthetic PNG keeps this check independent of external APIs and keys.
        with _post_json(
            f"{base}/v1/embeddings",
            {
                "model": expected_model,
                "input": [_synthetic_png_data_url()],
                "input_type": "passage",
                "modality": "image",
                "dimensions": 1024,
                "encoding_format": "float",
                "truncate": "END",
            },
            timeout,
        ) as response:
            image_body = json.loads(response.read().decode("utf-8"))
            image_status = getattr(response, "status", 200)
        resolved, image_result = _resolve_embedding_response(base, image_body, image_status, timeout)
        if not resolved:
            return False, f"Image embedding smoke test failed: {image_result}"
        image_rows = image_result.get("data") if isinstance(image_result, dict) else None
        if not isinstance(image_rows, list) or len(image_rows) != 1:
            return False, "Image embedding smoke test returned an unexpected item count"
        image_row = image_rows[0]
        image_vector = image_row.get("embedding") if isinstance(image_row, dict) else None
        if not isinstance(image_row, dict) or image_row.get("index") != 0 or not isinstance(image_vector, list) or len(image_vector) != 1024:
            return False, "Image embedding smoke test did not return one 1024-dimensional vector"
        if any(not isinstance(value, (int, float)) or isinstance(value, bool) or not math.isfinite(value) for value in image_vector):
            return False, "Image embedding smoke test returned invalid vector values"
        return True, f"NIM is ready, serves {expected_model}, and generated valid 1024-dimensional text and image embeddings"
    except (HTTPError, URLError, TimeoutError, OSError, ValueError, json.JSONDecodeError) as error:
        return False, f"NIM verification failed: {error}"


def main() -> int:
    base_url = os.getenv("NVIDIA_NIM_EMBEDDING_URL", "http://nim-embedding:8000")
    expected_model = os.getenv("NVIDIA_NIM_EMBEDDING_MODEL", "nvidia/Nemotron-3.5-Embed-1B-BF16")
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
