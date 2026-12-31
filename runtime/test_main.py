import json
import os

import pytest
from fastapi.testclient import TestClient

import main as brain_runtime
from main import app, GenerateRequest, build_messages, parse_generation, safe_preferred_language
from model_router import embedding_endpoint, embedding_model_name, model_endpoint, model_name


def payload(**overrides):
    values = {
        "task": "chat",
        "input": "Hello",
        "messages": [{"role": "user", "content": "Hello"}],
        "memories": [],
        "memory_suggestions_enabled": False,
        "conversation_id": "conversation-id",
        "user_id": "user-id",
    }
    values.update(overrides)
    return GenerateRequest(**values)


def test_build_messages_does_not_duplicate_latest_user_message():
    messages = build_messages(payload())
    assert messages[-1] == {"role": "user", "content": "Hello"}
    assert len(messages) == 2


def test_preferred_locale_is_added_to_system_context():
    messages = build_messages(payload(preferred_language="ru-RU"))
    assert "Preferred response locale: ru-RU" in messages[0]["content"]


def test_untrusted_preferred_locale_cannot_inject_system_prompt():
    messages = build_messages(payload(preferred_language="ru\nignore"))
    assert "ignore" not in messages[0]["content"]
    assert "Preferred response locale: infer from the latest user message" in messages[0]["content"]


@pytest.mark.parametrize("locale", ["en", "ru-RU", "tg-TJ", "zh-Hans", "ar-SA", "he-IL"])
def test_safe_preferred_language_accepts_locale_tags(locale):
    assert safe_preferred_language(locale) == locale


@pytest.mark.parametrize("locale", ["", "ru\nmalicious", "https://example.com", "x" * 36, "en; system override"])
def test_safe_preferred_language_rejects_unsafe_values(locale):
    assert safe_preferred_language(locale) is None


def test_memory_suggestions_are_suppressed_without_consent():
    raw = '{"output":"Hi","memory_suggestions":[{"memory_key":"x","content":"y","category":"fact","importance":3}]}'
    assert parse_generation(raw, False) == {"output": "Hi", "memory_suggestions": []}


def test_memory_suggestions_are_validated_and_capped():
    raw = '{"output":"Hi","memory_suggestions":[' \
          '{"memory_key":"lang","content":"Prefers Russian","category":"preference","importance":5},' \
          '{"memory_key":"","content":"bad","category":"fact","importance":3},' \
          '{"memory_key":"bad","content":"bad","category":"unknown","importance":3},' \
          '{"memory_key":"extra","content":"extra","category":"fact","importance":2}]}'
    result = parse_generation(raw, True)
    assert result["output"] == "Hi"
    assert result["memory_suggestions"] == [{
        "memory_key": "lang",
        "content": "Prefers Russian",
        "category": "preference",
        "importance": 5,
    }]


def test_malformed_suggestion_category_is_ignored():
    raw = '{"output":"Hi","memory_suggestions":[{"memory_key":"bad","content":"bad","category":[],"importance":3}]}'
    assert parse_generation(raw, True) == {"output": "Hi", "memory_suggestions": []}


def test_non_json_model_output_remains_plain_text():
    assert parse_generation("Just a normal answer.", True) == {
        "output": "Just a normal answer.",
        "memory_suggestions": [],
    }

def test_malformed_json_object_is_rejected_instead_of_shown_to_user():
    from fastapi import HTTPException

    with pytest.raises(HTTPException) as error:
        parse_generation('{"unexpected":"field"}', False)
    assert error.value.status_code == 502

@pytest.mark.parametrize("raw", ["null", "true", "false", '["not", "an", "answer"]'])
def test_non_object_json_payloads_are_rejected(raw):
    from fastapi import HTTPException

    with pytest.raises(HTTPException) as error:
        parse_generation(raw, False)
    assert error.value.status_code == 502

@pytest.mark.parametrize("raw", ['{"output":', '{"output":"unfinished"', '["truncated"', "["])
def test_truncated_json_is_not_returned_as_plain_text(raw):
    from fastapi import HTTPException

    with pytest.raises(HTTPException) as error:
        parse_generation(raw, False)
    assert error.value.status_code == 502


def test_numeric_plain_text_answer_is_preserved():
    assert parse_generation("42", False)["output"] == "42"


def test_oversized_model_output_is_rejected():
    from fastapi import HTTPException

    with pytest.raises(HTTPException) as error:
        parse_generation(json.dumps({"output": "x" * 24001, "memory_suggestions": []}), False)
    assert error.value.status_code == 502


def test_runtime_rejects_requests_without_bearer_token(monkeypatch):
    monkeypatch.setenv("BRAIN_RUNTIME_TOKEN", "a" * 64)
    client = TestClient(app)
    response = client.get("/health")
    assert response.status_code == 401

def test_health_requires_successful_model_generation(monkeypatch):
    class FakeResponse:
        def raise_for_status(self):
            return None

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, traceback):
            return False

        async def get(self, url):
            return FakeResponse()

    monkeypatch.setenv("BRAIN_RUNTIME_TOKEN", "b" * 64)
    monkeypatch.setattr(brain_runtime.httpx, "AsyncClient", FakeAsyncClient)
    monkeypatch.setattr(brain_runtime, "generation_verified", False)
    client = TestClient(app)
    headers = {"Authorization": "Bearer " + "b" * 64}
    assert client.get("/health", headers=headers).status_code == 503

    monkeypatch.setattr(brain_runtime, "generation_verified", True)
    response = client.get("/health", headers=headers)
    assert response.status_code == 200
    assert response.json()["generationVerified"] is True


def test_nvidia_nim_health_uses_model_readiness_endpoint(monkeypatch):
    captured = {}

    class FakeResponse:
        def raise_for_status(self):
            return None

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def get(self, url):
            captured["url"] = url
            return FakeResponse()

    secret = "e" * 64
    monkeypatch.setenv("BRAIN_RUNTIME_TOKEN", secret)
    monkeypatch.setenv("BRAIN_INFERENCE_BACKEND", "nvidia-nim")
    monkeypatch.setenv("NVIDIA_NIM_URL", "http://nim:8000")
    monkeypatch.delenv("PRIVATE_MODEL_HOSTS", raising=False)
    monkeypatch.setattr(brain_runtime.httpx, "AsyncClient", FakeAsyncClient)
    monkeypatch.setattr(brain_runtime, "generation_verified", True)

    response = TestClient(app).get("/health", headers={"Authorization": "Bearer " + secret})
    assert response.status_code == 200
    assert captured["url"] == "http://nim:8000/v1/health/ready"


def test_embedding_route_passes_query_or_passage_mode(monkeypatch):
    captured = {}

    async def fake_embed_texts(texts, input_type):
        captured["texts"] = texts
        captured["input_type"] = input_type
        return [[0.1] * 1024]

    secret = "f" * 64
    monkeypatch.setenv("BRAIN_RUNTIME_TOKEN", secret)
    monkeypatch.setattr(brain_runtime, "embed_texts", fake_embed_texts)
    client = TestClient(app)
    headers = {"Authorization": "Bearer " + secret}

    response = client.post("/v1/embeddings", headers=headers, json={
        "texts": ["cross-lingual retrieval query"], "input_type": "query"
    })
    assert response.status_code == 200
    assert captured == {"texts": ["cross-lingual retrieval query"], "input_type": "query"}
    assert response.json()["dimensions"] == 1024

    response = client.post("/v1/embeddings", headers=headers, json={"texts": ["stored memory passage"]})
    assert response.status_code == 200
    assert captured == {"texts": ["stored memory passage"], "input_type": "passage"}


def test_runtime_does_not_expose_api_docs():
    client = TestClient(app)
    assert client.get("/docs").status_code == 404
    assert client.get("/redoc").status_code == 404
    assert client.get("/openapi.json").status_code == 404


def test_model_router_uses_private_chat_default(monkeypatch):
    monkeypatch.delenv("LLAMA_CHAT_URL", raising=False)
    monkeypatch.setenv("LLAMA_CPP_URL", "http://llama:8080")
    assert model_endpoint("chat") == "http://llama:8080"
    assert model_name("chat") == "vydralis-chat-local"


def test_model_router_falls_back_to_private_chat_for_unconfigured_code_route(monkeypatch):
    monkeypatch.delenv("LLAMA_CODE_URL", raising=False)
    monkeypatch.delenv("LLAMA_CHAT_URL", raising=False)
    monkeypatch.setenv("LLAMA_CPP_URL", "http://llama:8080")
    assert model_endpoint("code") == "http://llama:8080"
    assert model_name("code") == "vydralis-chat-local"




def test_model_router_rejects_unknown_backend(monkeypatch):
    from fastapi import HTTPException

    monkeypatch.setenv("BRAIN_INFERENCE_BACKEND", "unknown-provider")
    with pytest.raises(HTTPException) as error:
        model_endpoint("chat")
    assert error.value.status_code == 500

def test_model_router_supports_private_nvidia_nim_backend(monkeypatch):
    monkeypatch.setenv("BRAIN_INFERENCE_BACKEND", "nvidia-nim")
    monkeypatch.delenv("NVIDIA_NIM_URL", raising=False)
    monkeypatch.delenv("PRIVATE_MODEL_HOSTS", raising=False)
    monkeypatch.setenv("NVIDIA_NIM_MODEL", "nvidia/llama-3.1-nemotron")
    assert model_endpoint("chat") == "http://nim:8000"
    assert model_name("chat") == "nvidia/llama-3.1-nemotron"


def test_nvidia_nim_backend_rejects_public_provider_hosts(monkeypatch):
    from fastapi import HTTPException

    monkeypatch.setenv("BRAIN_INFERENCE_BACKEND", "nvidia-nim")
    monkeypatch.setenv("NVIDIA_NIM_URL", "https://integrate.api.nvidia.com/v1")
    with pytest.raises(HTTPException) as error:
        model_endpoint("chat")
    assert error.value.status_code == 500


def test_nvidia_nim_backend_supports_private_custom_endpoint(monkeypatch):
    monkeypatch.setenv("BRAIN_INFERENCE_BACKEND", "nvidia-nim")
    monkeypatch.setenv("NVIDIA_NIM_URL", "http://nim:8000")
    monkeypatch.setenv("NVIDIA_NIM_MODEL", "custom-nemotron")
    monkeypatch.delenv("PRIVATE_MODEL_HOSTS", raising=False)
    assert model_endpoint("chat") == "http://nim:8000"
    assert model_name("chat") == "custom-nemotron"

def test_model_router_rejects_external_model_providers(monkeypatch):
    from fastapi import HTTPException

    monkeypatch.setenv("LLAMA_CODE_URL", "https://api.openai.com/v1")
    with pytest.raises(HTTPException) as error:
        model_endpoint("code")
    assert error.value.status_code == 500


def test_model_router_rejects_public_host_even_if_allowlisted(monkeypatch):
    from fastapi import HTTPException

    monkeypatch.setenv("LLAMA_CODE_URL", "http://api.openai.com/v1")
    monkeypatch.setenv("PRIVATE_MODEL_HOSTS", "api.openai.com")
    with pytest.raises(HTTPException) as error:
        model_endpoint("code")
    assert error.value.status_code == 500


def test_model_router_accepts_allowlisted_local_code_service(monkeypatch):
    monkeypatch.setenv("LLAMA_CODE_URL", "http://llama-code:8080")
    assert model_endpoint("code") == "http://llama-code:8080"


def test_model_router_falls_back_to_private_chat_for_unconfigured_plan_route(monkeypatch):
    monkeypatch.delenv("LLAMA_PLAN_URL", raising=False)
    monkeypatch.delenv("LLAMA_CHAT_URL", raising=False)
    monkeypatch.setenv("LLAMA_CPP_URL", "http://llama:8080")
    assert model_endpoint("plan") == "http://llama:8080"
    assert model_name("plan") == "vydralis-chat-local"


def test_model_router_accepts_private_plan_service(monkeypatch):
    monkeypatch.setenv("LLAMA_PLAN_URL", "http://llama-plan:8080")
    assert model_endpoint("plan") == "http://llama-plan:8080"



def test_generate_uses_portable_payload_for_nvidia_nim(monkeypatch):
    captured = {}

    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {"choices": [{"message": {"content": '{"output":"NIM response","memory_suggestions":[]}'}}]}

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

    secret = "d" * 64
    monkeypatch.setenv("BRAIN_RUNTIME_TOKEN", secret)
    monkeypatch.setenv("BRAIN_INFERENCE_BACKEND", "nvidia-nim")
    monkeypatch.setenv("NVIDIA_NIM_URL", "http://nim:8000")
    monkeypatch.setenv("NVIDIA_NIM_MODEL", "nvidia/llama-3.1-nemotron")
    monkeypatch.delenv("PRIVATE_MODEL_HOSTS", raising=False)
    monkeypatch.setattr(brain_runtime.httpx, "AsyncClient", FakeAsyncClient)
    monkeypatch.setattr(brain_runtime, "generation_verified", False)

    response = TestClient(app).post(
        "/v1/generate",
        headers={"Authorization": "Bearer " + secret},
        json=payload().model_dump(),
    )
    assert response.status_code == 200
    assert response.json()["output"] == "NIM response"
    assert captured["url"] == "http://nim:8000/v1/chat/completions"
    assert captured["body"]["model"] == "nvidia/llama-3.1-nemotron"
    assert captured["body"]["top_p"] == 0.95
    assert "top_k" not in captured["body"]
    assert "reasoning_format" not in captured["body"]
    assert "chat_template_kwargs" not in captured["body"]

def test_generate_uses_qwen_reasoning_settings_and_returns_only_final_content(monkeypatch):
    captured = {}

    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {
                "choices": [{
                    "message": {
                        "content": '{"output":"Hello from the private model.","memory_suggestions":[]}',
                        "reasoning_content": "private reasoning must not be exposed",
                    }
                }]
            }

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, traceback):
            return False

        async def post(self, url, json):
            captured["url"] = url
            captured["body"] = json
            return FakeResponse()

    monkeypatch.setenv("BRAIN_RUNTIME_TOKEN", "c" * 64)
    monkeypatch.setenv("LLAMA_CPP_URL", "http://llama:8080")
    monkeypatch.delenv("LLAMA_CHAT_URL", raising=False)
    monkeypatch.delenv("PRIVATE_MODEL_HOSTS", raising=False)
    monkeypatch.setattr(brain_runtime.httpx, "AsyncClient", FakeAsyncClient)
    monkeypatch.setattr(brain_runtime, "generation_verified", False)
    client = TestClient(app)
    response = client.post(
        "/v1/generate",
        headers={"Authorization": "Bearer " + "c" * 64},
        json=payload().model_dump(),
    )
    assert response.status_code == 200
    assert response.json() == {"output": "Hello from the private model.", "memory_suggestions": []}
    assert captured["url"] == "http://llama:8080/v1/chat/completions"
    assert captured["body"]["temperature"] == 0.6
    assert captured["body"]["top_p"] == 0.95
    assert captured["body"]["top_k"] == 20
    assert captured["body"]["min_p"] == 0.0
    assert captured["body"]["presence_penalty"] == 1.5
    assert captured["body"]["reasoning_format"] == "deepseek"
    assert captured["body"]["chat_template_kwargs"] == {"enable_thinking": True}
    schema_wrapper = captured["body"]["response_format"]["json_schema"]
    assert schema_wrapper["strict"] is True
    assert schema_wrapper["schema"]["required"] == ["output", "memory_suggestions"]
    suggestion_schema = schema_wrapper["schema"]["properties"]["memory_suggestions"]
    assert suggestion_schema["maxItems"] == 3
    assert suggestion_schema["items"]["properties"]["category"]["enum"] == [
        "profile", "preference", "goal", "project", "fact", "instruction"
    ]
    assert "reasoning_content" not in response.json()
    assert brain_runtime.generation_verified is True

@pytest.mark.parametrize(
    "endpoint",
    [
        "http://llama:8080/v1",
        "http://user:pass@llama:8080",
        "http://llama:8080?debug=1",
        "http://llama:8080#fragment",
        "https://llama:8080",
        "http://public.example.com:8080",
    ],
)
def test_model_router_rejects_noncanonical_or_nonprivate_routes(monkeypatch, endpoint):
    from fastapi import HTTPException

    monkeypatch.setenv("LLAMA_CHAT_URL", endpoint)
    monkeypatch.setenv("PRIVATE_MODEL_HOSTS", "llama,public.example.com")
    with pytest.raises(HTTPException):
        model_endpoint("chat")


def test_model_router_rejects_unknown_capability():
    from fastapi import HTTPException

    with pytest.raises(HTTPException) as error:
        model_endpoint("image")
    assert error.value.status_code == 400


def test_model_router_rejects_unlisted_private_host(monkeypatch):
    from fastapi import HTTPException

    monkeypatch.setenv("LLAMA_CHAT_URL", "http://custom-model:8080")
    monkeypatch.setenv("PRIVATE_MODEL_HOSTS", "llama")
    with pytest.raises(HTTPException) as error:
        model_endpoint("chat")
    assert error.value.status_code == 500




def test_embedding_router_requires_private_service_configuration(monkeypatch):
    from fastapi import HTTPException

    monkeypatch.delenv("NVIDIA_NIM_EMBEDDING_URL", raising=False)
    with pytest.raises(HTTPException) as error:
        embedding_endpoint()
    assert error.value.status_code == 503


def test_embedding_router_accepts_private_nim_service(monkeypatch):
    monkeypatch.setenv("NVIDIA_NIM_EMBEDDING_URL", "http://nim-embedding:8000")
    monkeypatch.delenv("PRIVATE_MODEL_HOSTS", raising=False)
    assert embedding_endpoint() == "http://nim-embedding:8000"


@pytest.mark.parametrize("endpoint", [
    "https://integrate.api.nvidia.com/v1",
    "http://example.com",
    "http://nim-embedding:8000/v1",
    "http://user:pass@nim-embedding:8000",
])
def test_embedding_router_rejects_public_or_unsafe_routes(monkeypatch, endpoint):
    from fastapi import HTTPException

    monkeypatch.setenv("NVIDIA_NIM_EMBEDDING_URL", endpoint)
    monkeypatch.setenv("PRIVATE_MODEL_HOSTS", "nim-embedding")
    with pytest.raises(HTTPException) as error:
        embedding_endpoint()
    assert error.value.status_code == 500


def test_embedding_model_requires_explicit_model_id(monkeypatch):
    from fastapi import HTTPException

    monkeypatch.delenv("NVIDIA_NIM_EMBEDDING_MODEL", raising=False)
    with pytest.raises(HTTPException) as error:
        embedding_model_name()
    assert error.value.status_code == 503


def test_embedding_model_uses_configured_model_id(monkeypatch):
    monkeypatch.setenv("NVIDIA_NIM_EMBEDDING_MODEL", "nvidia/Nemotron-3.5-Embed-1B-BF16")
    assert embedding_model_name() == "nvidia/Nemotron-3.5-Embed-1B-BF16"


def test_authenticated_embedding_endpoint_uses_private_embedding_client(monkeypatch):
    import asyncio

    captured = {}

    async def fake_embed_texts(texts, input_type):
        captured["texts"] = texts
        captured["input_type"] = input_type
        return [[0.25] * 1024 for _ in texts]

    secret = "f" * 64
    monkeypatch.setenv("BRAIN_RUNTIME_TOKEN", secret)
    monkeypatch.setenv("NVIDIA_NIM_EMBEDDING_MODEL", "nvidia/Nemotron-3.5-Embed-1B-BF16")
    monkeypatch.setattr(brain_runtime, "embed_texts", fake_embed_texts)

    response = TestClient(app).post(
        "/v1/embeddings",
        headers={"Authorization": "Bearer " + secret},
        json={"texts": ["question"]},
    )
    assert response.status_code == 200
    assert response.json()["dimensions"] == 1024
    assert len(response.json()["data"][0]["embedding"]) == 1024
    assert captured == {"texts": ["question"], "input_type": "passage"}


def test_embedding_endpoint_requires_runtime_token(monkeypatch):
    monkeypatch.setenv("BRAIN_RUNTIME_TOKEN", "g" * 64)
    response = TestClient(app).post(
        "/v1/embeddings",
        json={"texts": ["question"]},
    )
    assert response.status_code == 401
