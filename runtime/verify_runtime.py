import asyncio
import os
import time

import httpx

RUNTIME_URL = os.getenv("RUNTIME_URL", "http://127.0.0.1:8000").rstrip("/")
TOKEN = os.getenv("BRAIN_RUNTIME_TOKEN", "")

CASES = [
    ("en", "Explain in one short sentence what a private AI assistant does.", "Answer in English."),
    ("ru", "Объясни одним коротким предложением, что делает личный ИИ-помощник.", "Ответь по-русски."),
    ("tg", "Бо як ҷумла фаҳмон, ки ёвари шахсии зеҳни сунъӣ чӣ кор мекунад.", "Ба забони тоҷикӣ ҷавоб деҳ."),
    ("es", "Explica en una frase breve qué hace un asistente de IA privado.", "Responde en español."),
    ("zh-CN", "用一句简短的话说明私人 AI 助手的作用。", "请用简体中文回答。"),
    ("fr", "Explique en une phrase courte le rôle d'un assistant IA privé.", "Réponds en français."),
    ("de", "Erkläre in einem kurzen Satz, was ein privater KI-Assistent macht.", "Antworte auf Deutsch."),
    ("pt-BR", "Explique em uma frase curta o que faz um assistente de IA privado.", "Responda em português do Brasil."),
    ("tr", "Özel bir yapay zekâ asistanının ne yaptığını tek kısa cümleyle açıkla.", "Türkçe yanıt ver."),
    ("id", "Jelaskan dalam satu kalimat singkat fungsi asisten AI pribadi.", "Jawab dalam bahasa Indonesia."),
    ("ja-JP", "プライベートAIアシスタントの役割を短い一文で説明してください。", "日本語で答えてください。"),
    ("ko-KR", "개인 AI 비서가 하는 일을 짧은 한 문장으로 설명하세요.", "한국어로 답변하세요."),
    ("hi-IN", "निजी AI सहायक क्या करता है, इसे एक छोटे वाक्य में समझाएँ।", "हिंदी में उत्तर दें।"),
    ("it-IT", "Spiega in una breve frase cosa fa un assistente IA privato.", "Rispondi in italiano."),
    ("nl-NL", "Leg in één korte zin uit wat een privé-AI-assistent doet.", "Antwoord in het Nederlands."),
    ("ar-SA", "اشرح في جملة قصيرة ما الذي يفعله المساعد الذكي الخاص.", "أجب باللغة العربية."),
    ("he-IL", "הסבר במשפט קצר מה עושה עוזר AI פרטי.", "ענה בעברית."),
]


async def main() -> None:
    if len(TOKEN) < 32:
        raise SystemExit("Set BRAIN_RUNTIME_TOKEN to the same 32+ character secret configured in the runtime.")
    headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
    async with httpx.AsyncClient(timeout=30.0) as client:
        for locale, prompt, instruction in CASES:
            started = time.perf_counter()
            response = await client.post(
                f"{RUNTIME_URL}/v1/generate",
                headers=headers,
                json={
                    "task": "chat",
                    "input": f"{instruction} {prompt}",
                    "messages": [],
                    "memories": [],
                    "memory_suggestions_enabled": False,
                    "preferred_language": locale,
                    "conversation_id": "runtime-smoke-test",
                    "user_id": "runtime-smoke-test",
                },
            )
            response.raise_for_status()
            body = response.json()
            output = body.get("output")
            if not isinstance(output, str) or not output.strip():
                raise SystemExit(f"Empty model output for locale {locale}")
            elapsed = time.perf_counter() - started
            print(f"[PASS] {locale}: {elapsed:.1f}s — {output[:180].replace(chr(10), ' ')}")

        health = await client.get(f"{RUNTIME_URL}/health", headers=headers)
        health.raise_for_status()
        if health.json().get("generationVerified") is not True:
            raise SystemExit("Runtime did not report generationVerified=true after successful smoke tests.")
        print("[PASS] private runtime health and generation verification")


if __name__ == "__main__":
    asyncio.run(main())
