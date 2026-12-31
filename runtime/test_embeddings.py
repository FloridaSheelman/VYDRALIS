import pytest
from fastapi import HTTPException

from embeddings import parse_embedding_response


def test_embedding_response_is_ordered_by_index():
    result = parse_embedding_response(
        {"data": [
            {"index": 1, "embedding": [3, 4]},
            {"index": 0, "embedding": [1, 2]},
        ]},
        2,
        expected_dimensions=2,
    )
    assert result == [[1.0, 2.0], [3.0, 4.0]]


@pytest.mark.parametrize("body,count", [
    ({}, 1),
    ({"data": [{"index": 0, "embedding": [1.0]}]}, 2),
    ({"data": [{"index": 2, "embedding": [1.0]}]}, 1),
    ({"data": [{"index": 0, "embedding": [1.0]}, {"index": 0, "embedding": [2.0]}]}, 2),
    ({"data": [{"index": 0, "embedding": [float("nan")]}]}, 1),
    ({"data": [{"index": 0, "embedding": [1.0]}, {"index": 1, "embedding": [1.0, 2.0]}]}, 2),
])
def test_embedding_response_rejects_invalid_vectors(body, count):
    with pytest.raises(HTTPException) as error:
        parse_embedding_response(body, count)
    assert error.value.status_code == 502


def test_embedding_response_rejects_wrong_configured_dimension():
    with pytest.raises(HTTPException) as error:
        parse_embedding_response(
            {"data": [{"index": 0, "embedding": [0.1, 0.2]}]},
            1,
            expected_dimensions=1024,
        )
    assert error.value.status_code == 502


def test_embed_texts_sends_query_mode_and_dimensions(monkeypatch):
    import asyncio
    import embeddings

    captured = {}

    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {"data": [{"index": 0, "embedding": [0.0] * 1024}]}

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def post(self, url, json):
            captured["url"] = url
            captured["body"] = json
            return FakeResponse()

    monkeypatch.setenv("NVIDIA_NIM_EMBEDDING_URL", "http://nim-embedding:8000")
    monkeypatch.setenv("NVIDIA_NIM_EMBEDDING_MODEL", "nvidia/llama-nemotron-embed-1b-v2")
    monkeypatch.delenv("PRIVATE_MODEL_HOSTS", raising=False)
    monkeypatch.setattr(embeddings.httpx, "AsyncClient", FakeAsyncClient)

    vectors = asyncio.run(embeddings.embed_texts(["question"], input_type="query"))
    assert len(vectors[0]) == 1024
    assert captured["url"] == "http://nim-embedding:8000/v1/embeddings"
    assert captured["body"] == {
        "model": "nvidia/llama-nemotron-embed-1b-v2",
        "input": ["question"],
        "input_type": "query",
        "dimensions": 1024,
    }
