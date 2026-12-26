# University AI Hub — Local Open-Weight LLM Gateway PoC

Proof-of-concept web gateway for self-hosted open-weight LLMs (Ollama / Qwen3 8B & 14B Q4 benchmarks), built as a 3-person team project at Széchenyi István University (Nov 2026).

Designed alongside an institutional hardware-sizing and **On-Premise GPU vs. Cloud API Total Cost of Ownership (TCO) / ROI** analysis modeled for 15,000 students and 1,375 faculty.

## Features

- **Self-Service API Key Lifecycle:** Issue, inspect, and revoke per-user API keys (`hub_...`) with daily request quotas.
- **OpenAI-Compatible Gateway Endpoint:** Proxies authenticated chat-completion requests to a local Ollama backend and reports latency and token usage.
- **Admin Monitoring View (`static/admin.html`):** Tracks active keys, daily consumption, and quota limits.

## Quickstart

Requires **Python 3.10+** and a running local [Ollama](https://ollama.com/) instance (e.g. `ollama pull qwen3:8b`).

```bash
pip install -r requirements.txt
uvicorn server:app --reload --port 8000
```

Then open `http://127.0.0.1:8000/` (user portal) or `http://127.0.0.1:8000/admin.html` (admin view).

## License

MIT License — see [LICENSE](LICENSE).
