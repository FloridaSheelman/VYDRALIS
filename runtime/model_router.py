from __future__ import annotations

import os
from urllib.parse import urlparse

from fastapi import HTTPException

TASK_ENV = {
    "chat": "LLAMA_CHAT_URL",
    "code": "LLAMA_CODE_URL",
    "translate": "LLAMA_TRANSLATE_URL",
}
DEFAULT_PRIVATE_HOSTS = {"llama", "llama-chat", "llama-code", "llama-translate", "localhost", "127.0.0.1"}


def model_endpoint(task: str) -> str:
    env_name = TASK_ENV.get(task)
    if not env_name:
        raise HTTPException(status_code=400, detail="Unsupported private model task")

    endpoint = os.getenv(env_name, "").strip()
    if not endpoint and task == "chat":
        endpoint = os.getenv("LLAMA_CPP_URL", "http://llama:8080").strip()
    if not endpoint:
        raise HTTPException(status_code=503, detail=f"Private {task} model route is not configured")

    parsed = urlparse(endpoint)
    allowed_hosts = {
        host.strip().lower()
        for host in os.getenv("PRIVATE_MODEL_HOSTS", ",".join(sorted(DEFAULT_PRIVATE_HOSTS))).split(",")
        if host.strip()
    }
    if parsed.scheme != "http" or not parsed.hostname or parsed.hostname.lower() not in allowed_hosts:
        raise HTTPException(status_code=500, detail="Model routes must target an allow-listed private HTTP host")
    if parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise HTTPException(status_code=500, detail="Model route URL contains unsupported components")
    return endpoint.rstrip("/")


def model_name(task: str) -> str:
    env_name = f"LLAMA_MODEL_NAME_{task.upper()}"
    return os.getenv(env_name, f"vydralis-{task}-local")
