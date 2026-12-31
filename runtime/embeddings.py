from __future__ import annotations

import asyncio
import math
from uuid import UUID
from typing import Any, Literal

import httpx
from fastapi import HTTPException

from model_router import embedding_endpoint, embedding_model_name


EMBEDDING_DIMENSIONS = 1024


def parse_embedding_response(body: Any, expected_count: int, expected_dimensions: int = EMBEDDING_DIMENSIONS) -> list[list[float]]:
    """Validate an OpenAI-compatible embeddings response and preserve input order."""
    if not isinstance(body, dict) or not isinstance(body.get("data"), list):
        raise HTTPException(status_code=502, detail="Private embedding service returned an invalid payload")
    rows = body["data"]
    if len(rows) != expected_count:
        raise HTTPException(status_code=502, detail="Private embedding service returned an unexpected item count")

    ordered: list[list[float] | None] = [None] * expected_count
    dimensions: int | None = None
    for row in rows:
        if not isinstance(row, dict):
            raise HTTPException(status_code=502, detail="Private embedding service returned an invalid vector")
        index = row.get("index")
        vector = row.get("embedding")
        if not isinstance(index, int) or isinstance(index, bool) or index < 0 or index >= expected_count:
            raise HTTPException(status_code=502, detail="Private embedding service returned an invalid vector index")
        if ordered[index] is not None or not isinstance(vector, list) or not vector:
            raise HTTPException(status_code=502, detail="Private embedding service returned an invalid vector")
        if any(not isinstance(value, (int, float)) or isinstance(value, bool) or not math.isfinite(value) for value in vector):
            raise HTTPException(status_code=502, detail="Private embedding service returned a non-finite vector")
        if dimensions is None:
            dimensions = len(vector)
        elif len(vector) != dimensions:
            raise HTTPException(status_code=502, detail="Private embedding service returned inconsistent vector dimensions")
        ordered[index] = [float(value) for value in vector]

    if dimensions != expected_dimensions:
        raise HTTPException(status_code=502, detail="Private embedding service returned an unexpected vector dimension")
    if any(vector is None for vector in ordered):
        raise HTTPException(status_code=502, detail="Private embedding service omitted a vector")
    return [vector for vector in ordered if vector is not None]


async def embed_texts(texts: list[str], input_type: Literal["passage", "query"] = "passage") -> list[list[float]]:
    """Create passage or query embeddings through the configured private NVIDIA NIM endpoint."""
    if not texts or len(texts) > 64 or any(not isinstance(text, str) or not text.strip() or len(text) > 12000 for text in texts):
        raise HTTPException(status_code=400, detail="Embedding input must contain 1–64 non-empty texts of at most 12000 characters")
    endpoint = embedding_endpoint()
    model = embedding_model_name()
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(20.0, connect=3.0)) as client:
            response = await client.post(
                f"{endpoint}/v1/embeddings",
                json={"model": model, "input": texts, "input_type": input_type, "dimensions": EMBEDDING_DIMENSIONS, "encoding_format": "float", "truncate": "END"},
            )
            response.raise_for_status()
            body = response.json()
            for _ in range(10):
                if response.status_code != 202:
                    break
                request_id = body.get("requestId") if isinstance(body, dict) else None
                try:
                    request_id = str(UUID(str(request_id)))
                except (TypeError, ValueError):
                    raise HTTPException(status_code=502, detail="Private embedding service returned an invalid request ID")
                await asyncio.sleep(0.1)
                response = await client.get(f"{endpoint}/v1/status/{request_id}")
                response.raise_for_status()
                body = response.json()
            if response.status_code == 202:
                raise HTTPException(status_code=504, detail="Private embedding inference is still pending")
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="Private embedding inference timed out")
    except (httpx.HTTPError, ValueError):
        raise HTTPException(status_code=502, detail="Private embedding inference failed")
    return parse_embedding_response(body, len(texts), EMBEDDING_DIMENSIONS)
