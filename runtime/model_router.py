from __future__ import annotations

import ipaddress
import os
from urllib.parse import urlparse

from fastapi import HTTPException

TASK_ENV = {
    "chat": "LLAMA_CHAT_URL",
    "code": "LLAMA_CODE_URL",
    "translate": "LLAMA_TRANSLATE_URL",
    "plan": "LLAMA_PLAN_URL",
}
DEFAULT_PRIVATE_HOSTS = {"llama", "llama-chat", "llama-code", "llama-translate", "llama-plan", "nim", "nim-embedding", "localhost", "127.0.0.1"}


def inference_backend() -> str:
    backend = os.getenv("BRAIN_INFERENCE_BACKEND", "llama").strip().lower()
    if backend not in {"llama", "nvidia-nim"}:
        raise HTTPException(status_code=500, detail="Unsupported private inference backend")
    return backend


def model_endpoint(task: str) -> str:
    env_name = TASK_ENV.get(task)
    if not env_name:
        raise HTTPException(status_code=400, detail="Unsupported private model task")

    backend = inference_backend()
    if backend == "nvidia-nim" and task == "chat":
        endpoint = os.getenv("NVIDIA_NIM_URL", "http://nim:8000").strip()
    elif backend == "nvidia-nim":
        endpoint = os.getenv(f"NVIDIA_NIM_{task.upper()}_URL", "").strip() or os.getenv("NVIDIA_NIM_URL", "http://nim:8000").strip()
    else:
        endpoint = os.getenv(env_name, "").strip()
    if not endpoint:
        endpoint = os.getenv("LLAMA_CHAT_URL", "").strip() or os.getenv("LLAMA_CPP_URL", "http://llama:8080").strip()

    parsed = urlparse(endpoint)
    allowed_hosts = {
        host.strip().lower()
        for host in os.getenv("PRIVATE_MODEL_HOSTS", ",".join(sorted(DEFAULT_PRIVATE_HOSTS))).split(",")
        if host.strip()
    }
    hostname = parsed.hostname.lower() if parsed.hostname else ""
    if parsed.scheme != "http" or not hostname or hostname not in allowed_hosts:
        raise HTTPException(status_code=500, detail="Model routes must target an allow-listed private HTTP host")
    private_host = hostname in DEFAULT_PRIVATE_HOSTS or hostname.endswith((".local", ".internal")) or "." not in hostname
    try:
        private_host = private_host or ipaddress.ip_address(hostname).is_private or ipaddress.ip_address(hostname).is_loopback
    except ValueError:
        pass
    if not private_host:
        raise HTTPException(status_code=500, detail="Public model-provider hosts are not permitted")
    if parsed.path not in ("", "/") or parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise HTTPException(status_code=500, detail="Model route URL contains unsupported components")
    return endpoint.rstrip("/")


def model_name(task: str) -> str:
    if inference_backend() == "nvidia-nim":
        return os.getenv(f"NVIDIA_NIM_MODEL_{task.upper()}", "").strip() or os.getenv("NVIDIA_NIM_MODEL", "nvidia-nim").strip()
    env_name = f"LLAMA_MODEL_NAME_{task.upper()}"
    configured_route = os.getenv(TASK_ENV[task], "").strip()
    if task != "chat" and not configured_route:
        return os.getenv("LLAMA_MODEL_NAME_CHAT", "vydralis-chat-local")
    return os.getenv(env_name, f"vydralis-{task}-local")



def embedding_endpoint() -> str:
    """Return an allow-listed private NVIDIA embedding NIM endpoint."""
    endpoint = os.getenv("NVIDIA_NIM_EMBEDDING_URL", "").strip()
    if not endpoint:
        raise HTTPException(status_code=503, detail="Private embedding service is not configured")
    parsed = urlparse(endpoint)
    allowed_hosts = {
        host.strip().lower()
        for host in os.getenv("PRIVATE_MODEL_HOSTS", ",".join(sorted(DEFAULT_PRIVATE_HOSTS))).split(",")
        if host.strip()
    }
    hostname = parsed.hostname.lower() if parsed.hostname else ""
    if (
        parsed.scheme != "http"
        or not hostname
        or hostname not in allowed_hosts
        or parsed.path not in ("", "/")
        or parsed.username
        or parsed.password
        or parsed.query
        or parsed.fragment
    ):
        raise HTTPException(status_code=500, detail="Embedding route must target an allow-listed private HTTP host")
    private_host = hostname in DEFAULT_PRIVATE_HOSTS or hostname.endswith((".local", ".internal")) or "." not in hostname
    try:
        address = ipaddress.ip_address(hostname)
        private_host = private_host or address.is_private or address.is_loopback
    except ValueError:
        pass
    if not private_host:
        raise HTTPException(status_code=500, detail="Public embedding-provider hosts are not permitted")
    return endpoint.rstrip("/")


def embedding_model_name() -> str:
    model = os.getenv("NVIDIA_NIM_EMBEDDING_MODEL", "").strip()
    if not model:
        raise HTTPException(status_code=503, detail="Private embedding model is not configured")
    return model
