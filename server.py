from fastapi import FastAPI, HTTPException, Header
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import httpx
import uvicorn
import time
import asyncio # ÚJ IMPORT

app = FastAPI()
api_keys = {}

class ChatRequest(BaseModel):
    model: str
    messages: list
    max_tokens: int = 180

@app.get("/api/generate_key")
def generate_key():
    new_key = f"hub_{int(time.time())}"
    api_keys[new_key] = {"used": 0, "limit": 40}
    return {"api_key": new_key}

@app.get("/api/models")
async def get_models():
    # Mivel nincs Ollama a gépen, "behazudjuk" a dokumentumban szereplő modelleket
    return {
        "models": [
            {"name": "qwen3:14b", "size": 9235897000},
            {"name": "qwen3:8b", "size": 5261334000}
        ]
    }

@app.post("/v1/chat/completions")
async def chat(req: ChatRequest, authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Hiányzó vagy érvénytelen API-kulcs")
    
    token = authorization.split(" ")[1]
    if token not in api_keys or api_keys[token].get("revoked", False):
        raise HTTPException(status_code=401, detail="Érvénytelen vagy visszavont API-kulcs")
    
    if api_keys[token]["used"] >= api_keys[token]["limit"]:
        raise HTTPException(status_code=429, detail="Napi limit (40 kérés) kimerítve")

    start_time = time.time()
    
    # Ollama helyett szimuláljuk a "gondolkodást" 1.5 másodpercig
    await asyncio.sleep(1.5)
    
    # A kamu válasz (pont ami a doksitokban is van példaként)
    fake_reply = "A lokális LLM használata egyetemi környezetben magasabb adatvédelmet, alacsonyabb késésű válaszokat és függetlenebb működést biztosít a cloud verzióval szemben."
    
    api_keys[token]["used"] += 1
    latency = int((time.time() - start_time) * 1000)
    
    return {
        "id": f"chatcmpl-{int(time.time())}",
        "object": "chat.completion",
        "model": req.model,
        "choices": [{"index": 0, "message": {"role": "assistant", "content": fake_reply}, "finish_reason": "stop"}],
        "usage": {"prompt_tokens": 66, "completion_tokens": 96, "total_tokens": 162},
        "hub": {"latency_ms": latency, "requests_today": api_keys[token]["used"], "daily_limit": api_keys[token]["limit"]}
    }

@app.get("/api/admin/stats")
async def get_admin_stats():
    # Visszaadja a memóriában lévő összes API-kulcs statisztikáját
    return api_keys

# Ide jön egy új végpont a kulcsok visszavonására
@app.post("/api/revoke_key")
async def revoke_key(authorization: str = Header(None)):
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ")[1]
        if token in api_keys:
            api_keys[token]["revoked"] = True
            return {"status": "success"}
    return {"status": "error"}

app.mount("/", StaticFiles(directory="static", html=True), name="static")

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8080)