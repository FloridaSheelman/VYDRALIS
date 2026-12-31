# NVIDIA integration architecture

Status: architecture baseline committed; no NVIDIA service is deployed or connected yet.

VYDRALIS will use NVIDIA components where they provide a concrete capability. The integration remains optional and modular: the public website and Cloudflare Worker must continue to run without an NVIDIA GPU, NVIDIA account, or NVIDIA-only browser dependency.

## Capability map

| Product area | Intended VYDRALIS use | Integration boundary / limitation |
|---|---|---|
| NeMo / Nemotron | Model evaluation, customization experiments, agent and language workflows | Requires compatible model weights, GPU capacity for many workflows, and license review. Not a magic AGI upgrade. |
| NeMo Retriever / RAG Blueprint | Retrieval over user-authorized documents and knowledge sources | Must preserve per-user Supabase RLS and tenant isolation. Never mix users' retrieval indexes or caches. |
| Riva / Nemotron Speech | Speech-to-text, text-to-speech and real-time voice | Separate private speech service; evaluate language coverage, especially Tajik, before enabling. |
| TensorRT / TensorRT-LLM | Optimize compatible model inference on NVIDIA GPUs | GPU-specific deployment target; keep a CPU/local fallback. |
| Triton Inference Server / Dynamo | Serve and scale private models and route inference workloads | Add only when a suitable GPU host and measured traffic justify the operational complexity. |
| DeepStream / VSS | Video understanding, indexing, search, summarization and analytics | These are video-AI pipelines, not a complete timeline-based video editor. |
| NVIDIA AI for Media | Explore GPU-accelerated media processing workflows | Validate exact SDK/license/host requirements before selecting a production pipeline. |
| Cosmos | Physical-world data, simulation and world-model research | Not to be represented as a general-purpose text-to-video endpoint. |
| Omniverse / OpenUSD | 3D scene interchange, simulation and digital-content workflows | Primarily creator/workstation/server workflows; not a dependency for the mobile web UI. |
| CUDA / RAPIDS | GPU-accelerated compute and data processing | Runs on supported NVIDIA hardware only. |

## Architecture rules

1. **Private by default.** Model, speech, video and retrieval services run behind authenticated private endpoints. Browser clients never receive service credentials.
2. **No external-provider fallback.** If a private NVIDIA service is unavailable, the Brain reports a clear unavailable state or uses an explicitly configured private fallback. It must not silently route user content to a hosted third-party model.
3. **Tenant isolation.** Every document, embedding, transcript, video job and generated asset is scoped to the authenticated user. Re-check ownership at every API boundary and use short-lived signed asset URLs.
4. **Capability-based routing.** The gateway chooses a service by task (chat, code, translation, speech, video analysis, 3D), not by exposing vendor/model labels in the user-facing product.
5. **Measured adoption.** Add a GPU service only after a benchmark demonstrates a quality, latency or throughput benefit over the current private runtime.
6. **Cost and licensing.** Prefer open components where suitable. NVIDIA SDKs, model weights, NIM containers, cloud GPU hosting and enterprise products can have separate hardware, account, license or usage requirements. Verify each before deployment.
7. **Graceful CPU mode.** The current llama.cpp runtime remains the starter path. CUDA/TensorRT acceleration is an optional backend and cannot be assumed on Cloudflare Workers or on Android devices with non-NVIDIA GPUs.

## Delivery sequence

### N0 — Architecture and inventory
- Keep this capability map and maintain a verified component/license/hardware matrix.
- Preserve the existing private-runtime contract and its security controls.
- Do not mark NVIDIA integration as deployed.

### N1 — AI agent and retrieval evaluation
- Evaluate NVIDIA RAG Blueprint / NeMo Retriever against the existing PostgreSQL full-text memory retrieval.
- Benchmark retrieval quality and multilingual behavior before changing the memory backend.
- Keep Supabase RLS as the authorization boundary.

### N2 — Private GPU inference
- Select a supported NVIDIA GPU host only after cost and availability are known.
- Evaluate a private NIM or Triton endpoint and an appropriate TensorRT-LLM/Dynamo serving path.
- Add a tested adapter to the Brain gateway; keep the existing local llama.cpp backend available.
- Verify health only after a real authenticated generation succeeds.

### N3 — Voice
- Prototype private ASR/TTS with Riva or Nemotron Speech.
- Benchmark Tajik, Russian and English separately; do not advertise a language as supported until tested.
- Add user-controlled microphone permission, transcript review and voice playback.

### N4 — Video intelligence and creator tools
- Use DeepStream/VSS for video understanding, indexing and search where appropriate.
- Treat editing (trim, crop, timeline, transitions, subtitles, audio mix and export) as a separate media pipeline, using browser-native tools or FFmpeg where suitable.
- Store source media and exports privately with ownership checks, quotas and retention controls.

### N5 — 3D and simulation
- Use OpenUSD/Omniverse for 3D asset exchange, scene assembly and simulation workflows.
- Deliver optimized glTF/GLB or other web-ready assets to the website; do not require Omniverse to load the public site.

### N6 — Validation and rollout
- Add unit, integration, authorization, tenant-isolation, load and language-quality tests for each enabled capability.
- Deploy behind feature flags; enable only after a verified end-to-end production test.

## Current repository facts

- The current Worker runs on Cloudflare and cannot execute CUDA workloads.
- The current private Brain runtime uses a llama.cpp-compatible local inference endpoint.
- No NVIDIA GPU host, NIM/Triton service, Riva service, DeepStream/VSS pipeline or Omniverse workstation has been provisioned by this change.
- The user's Android device uses a non-NVIDIA mobile GPU, so CUDA acceleration must run on a separate supported host.

## Official references

- NVIDIA Skills catalog: https://github.com/NVIDIA/skills
- NVIDIA generative AI stack: https://developer.nvidia.com/topics/ai/generative-ai
- TensorRT: https://developer.nvidia.com/tensorrt
- NVIDIA AI Enterprise application software overview: https://docs.nvidia.com/ai-enterprise/software/latest/application-software.html
- Omniverse technical requirements: https://docs.omniverse.nvidia.com/dev-overview/latest/common/technical-requirements.html

## Implementation update — private NVIDIA NIM adapter

The Brain runtime now has an opt-in NIM-compatible inference backend:
- Set `BRAIN_INFERENCE_BACKEND=nvidia-nim` and configure `NVIDIA_NIM_URL` / `NVIDIA_NIM_MODEL`.
- The router accepts only allow-listed private HTTP hosts; public hosted inference endpoints are rejected.
- NIM requests use a portable OpenAI-compatible chat payload and omit llama.cpp-only sampling/template fields.
- `runtime/compose.yaml` contains an optional `nvidia-nim` profile with GPU reservation and NGC credential injection.
- Unit tests cover private routing, public-host rejection and portable NIM request construction.

This is an adapter and deployment profile, not proof that a NIM model is running. A model-specific NIM image, valid NGC credentials, compatible NVIDIA GPU/driver, model license acceptance and a successful live generation test are still required.

## Remaining NVIDIA work

- Speech: add and validate a private Riva/Nemotron Speech ASR/TTS adapter, including Tajik/Russian/English quality checks and authenticated media handling.
- Video: distinguish video understanding (DeepStream / VSS) from timeline editing and export; implement a private job API, storage ownership, quotas and worker orchestration before enabling models.
- 3D: use OpenUSD/Omniverse for creator-side assets and simulation; publish optimized web-ready assets rather than making Omniverse a runtime dependency.
- Retrieval: benchmark NeMo Retriever/RAG Blueprint against the existing RLS-scoped PostgreSQL retrieval before replacing it. Tenant authorization must remain in Supabase.
- Production: provision a supported NVIDIA GPU host, deploy the model-specific container, configure secrets outside Git, run authenticated end-to-end generation and measure latency/cost.

## NVIDIA Skills catalog mapping

The live NVIDIA Skills catalog was checked. These catalog entries are the closest workflow playbooks for VYDRALIS:

| VYDRALIS workstream | NVIDIA skill IDs | Intended use |
|---|---|---|
| RAG and retrieval | `rag-blueprint`, `nemo-retriever`, `rag-eval` | Deploy/evaluate NVIDIA retrieval stacks and compare against current Supabase RLS-scoped memory search. |
| Private model serving | `nim-deploy`, `nim-smoke-check`, `nim-benchmark`, `dynamo-deploy-recipe` | Deploy, smoke-test, benchmark and scale private NIM inference. |
| Model customization | `nemotron-customize` | Evaluate fine-tuning/customization only after a model, dataset and GPU budget are selected. |
| Voice | `nemotron-speech`, `nemotron-asr-finetune` | ASR, TTS and speech translation; language coverage must be measured. |
| Video understanding | `vss-build-vision-ai`, `vss-search-archive`, `vss-summarize-video`, `deepstream-generate-pipeline` | Search, caption, detect, summarize and analyze video streams/archives. |
| 3D and simulation | `omniverse-usd-performance-tuning`, `omniverse-content-services`, `omniverse-realtime-viewer` | Optimize USD scenes, manage content and serve realtime 3D experiences. |
| GPU data and kernels | `cuda-python`, `accelerated-computing-cudf`, `cuml` | Accelerate selected compute/data workloads on supported NVIDIA GPUs. |

Catalog source: https://raw.githubusercontent.com/NVIDIA/skills/main/skills.sh.json

These are external agent skill packages/playbooks. Listing them here does not install them into ChatGPT or the user's coding-agent environment. Installation into an external agent requires an explicit target agent and approval. VYDRALIS runtime code remains independently deployable without these skill packages.
