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


def test_embed_texts_sends_nemotron_35_passage_request(monkeypatch):
    import asyncio
    import embeddings

    captured = {}

    class FakeResponse:
        status_code = 200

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
    monkeypatch.setenv("NVIDIA_NIM_EMBEDDING_MODEL", "nvidia/Nemotron-3.5-Embed-1B-BF16")
    monkeypatch.delenv("PRIVATE_MODEL_HOSTS", raising=False)
    monkeypatch.setattr(embeddings.httpx, "AsyncClient", FakeAsyncClient)

    vectors = asyncio.run(embeddings.embed_texts(["question"], "passage"))
    assert len(vectors[0]) == 1024
    assert captured["url"] == "http://nim-embedding:8000/v1/embeddings"
    assert captured["body"] == {
        "model": "nvidia/Nemotron-3.5-Embed-1B-BF16",
        "input": ["question"],
        "input_type": "passage",
        "dimensions": 1024,
        "encoding_format": "float",
        "truncate": "END",
    }


def test_embed_texts_polls_asynchronous_nim_response(monkeypatch):
    import asyncio
    import embeddings

    captured = {}

    class FakeResponse:
        def __init__(self, status_code, body):
            self.status_code = status_code
            self._body = body

        def raise_for_status(self):
            return None

        def json(self):
            return self._body

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            self.responses = [
                FakeResponse(202, {"requestId": "12345678-1234-4234-8234-123456789012"}),
                FakeResponse(200, {"data": [{"index": 0, "embedding": [0.1] * 1024}]}),
            ]

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def post(self, url, json):
            captured["post_url"] = url
            return self.responses.pop(0)

        async def get(self, url):
            captured["poll_url"] = url
            return self.responses.pop(0)

    monkeypatch.setenv("NVIDIA_NIM_EMBEDDING_URL", "http://nim-embedding:8000")
    monkeypatch.setenv("NVIDIA_NIM_EMBEDDING_MODEL", "nvidia/Nemotron-3.5-Embed-1B-BF16")
    monkeypatch.delenv("PRIVATE_MODEL_HOSTS", raising=False)
    monkeypatch.setattr(embeddings.httpx, "AsyncClient", FakeAsyncClient)

    vectors = asyncio.run(embeddings.embed_texts(["question"]))
    assert len(vectors[0]) == 1024
    assert captured["post_url"] == "http://nim-embedding:8000/v1/embeddings"
    assert captured["poll_url"] == "http://nim-embedding:8000/v1/status/12345678-1234-4234-8234-123456789012"


import json
from unittest.mock import patch

import verify_nim_embedding


class FakeResponse:
    def __init__(self, body, status=200):
        self.body = json.dumps(body).encode()
        self.status = status

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def read(self):
        return self.body


def test_verify_nim_requires_ready_endpoint_and_expected_model():
    responses = [
        FakeResponse({"status": "ready"}),
        FakeResponse({"data": [{"id": "nvidia/Nemotron-3.5-Embed-1B-BF16"}]}),
        FakeResponse({"data": [{"index": 0, "embedding": [0.01] * 1024}]}),
        FakeResponse({"data": [{"index": 0, "embedding": [0.02] * 1024}]}),
    ]
    with patch.object(verify_nim_embedding, "urlopen", side_effect=responses) as mocked:
        ok, message = verify_nim_embedding.verify_nim("http://nim-embedding:8000", "nvidia/Nemotron-3.5-Embed-1B-BF16")
    assert ok is True
    assert "text and image embeddings" in message
    assert mocked.call_count == 4
    image_request = json.loads(mocked.call_args_list[3].args[0].data)
    assert image_request["input_type"] == "passage"
    assert image_request["modality"] == "image"
    assert image_request["input"][0].startswith("data:image/png;base64,")


def test_verify_nim_rejects_wrong_served_model():
    responses = [
        FakeResponse({"status": "ready"}),
        FakeResponse({"data": [{"id": "nvidia/nemotron-embed"}]}),
    ]
    with patch.object(verify_nim_embedding, "urlopen", side_effect=responses):
        ok, message = verify_nim_embedding.verify_nim("http://nim-embedding:8000", "nvidia/Nemotron-3.5-Embed-1B-BF16")
    assert ok is False
    assert "Expected model" in message


def test_verify_nim_rejects_non_ready_health():
    with patch.object(verify_nim_embedding, "_get_json", return_value={"status": "starting"}):
        ok, message = verify_nim_embedding.verify_nim("http://nim-embedding:8000", "nvidia/Nemotron-3.5-Embed-1B-BF16")
    assert ok is False
    assert "not ready" in message



def test_verify_nim_rejects_wrong_embedding_dimensions():
    responses = [
        FakeResponse({"status": "ready"}),
        FakeResponse({"data": [{"id": "nvidia/Nemotron-3.5-Embed-1B-BF16"}]}),
        FakeResponse({"data": [{"index": 0, "embedding": [0.01] * 768}]}),
    ]
    with patch.object(verify_nim_embedding, "urlopen", side_effect=responses):
        ok, message = verify_nim_embedding.verify_nim("http://nim-embedding:8000", "nvidia/Nemotron-3.5-Embed-1B-BF16")
    assert ok is False
    assert "1024-dimensional" in message



def test_verify_nim_polls_async_request_until_embedding_is_ready(monkeypatch):
    request_id = "12345678-1234-4234-8234-123456789012"
    responses = [
        FakeResponse({"status": "ready"}),
        FakeResponse({"data": [{"id": "nvidia/Nemotron-3.5-Embed-1B-BF16"}]}),
        FakeResponse({"requestId": request_id}, status=202),
        FakeResponse({"status": "running"}),
        FakeResponse({"status": "completed", "data": [{"index": 0, "embedding": [0.02] * 1024}]}),
        FakeResponse({"data": [{"index": 0, "embedding": [0.03] * 1024}]}),
    ]
    monkeypatch.setattr(verify_nim_embedding.time, "sleep", lambda *_: None)
    with patch.object(verify_nim_embedding, "urlopen", side_effect=responses) as mocked:
        ok, message = verify_nim_embedding.verify_nim("http://nim-embedding:8000", "nvidia/Nemotron-3.5-Embed-1B-BF16")
    assert ok is True
    assert "text and image embeddings" in message
    assert mocked.call_count == 6


def test_verify_nim_rejects_async_request_without_valid_request_id():
    responses = [
        FakeResponse({"status": "ready"}),
        FakeResponse({"data": [{"id": "nvidia/Nemotron-3.5-Embed-1B-BF16"}]}),
        FakeResponse({"requestId": "not-a-uuid"}, status=202),
    ]
    with patch.object(verify_nim_embedding, "urlopen", side_effect=responses):
        ok, message = verify_nim_embedding.verify_nim("http://nim-embedding:8000", "nvidia/Nemotron-3.5-Embed-1B-BF16")
    assert ok is False
    assert "valid UUID requestId" in message


def test_verify_nim_reports_async_inference_failure(monkeypatch):
    request_id = "12345678-1234-4234-8234-123456789012"
    responses = [
        FakeResponse({"status": "ready"}),
        FakeResponse({"data": [{"id": "nvidia/Nemotron-3.5-Embed-1B-BF16"}]}),
        FakeResponse({"requestId": request_id}, status=202),
        FakeResponse({"status": "failed", "message": "model execution failed"}),
    ]
    monkeypatch.setattr(verify_nim_embedding.time, "sleep", lambda *_: None)
    with patch.object(verify_nim_embedding, "urlopen", side_effect=responses):
        ok, message = verify_nim_embedding.verify_nim("http://nim-embedding:8000", "nvidia/Nemotron-3.5-Embed-1B-BF16")
    assert ok is False
    assert "model execution failed" in message
