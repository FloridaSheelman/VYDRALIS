import os

import pytest
from fastapi.testclient import TestClient

from runtime.main import app, GenerateRequest, build_messages, parse_generation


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


def test_runtime_rejects_requests_without_bearer_token(monkeypatch):
    monkeypatch.setenv("BRAIN_RUNTIME_TOKEN", "a" * 64)
    client = TestClient(app)
    response = client.get("/health")
    assert response.status_code == 401
