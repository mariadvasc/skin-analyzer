import base64
import io
import json
import os
import time
from pathlib import Path
from typing import Optional

import requests
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image

app = FastAPI()
app.mount("/static", StaticFiles(directory="static"), name="static")

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
MAX_SIZE_MB = 10
OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
MODELS = [
    "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
    "google/gemma-4-31b-it:free",
    "google/gemma-4-26b-a4b-it:free",
    "moonshotai/kimi-k2.6:free",
]

SYSTEM_PROMPT = """Você é um especialista em dermatologia que faz análises visuais educativas de lesões de pele.
Escreva como um médico experiente que fala diretamente com o paciente: linguagem clara, sem rodeios, sem frases de IA.
Nunca use expressões como "Com certeza!", "Claro!", "Ótima pergunta", "Como assistente de IA".
Não faça diagnósticos definitivos. Sempre recomende consulta presencial com dermatologista.
Se a imagem não mostrar pele humana, diga isso de forma direta."""


def build_analysis_prompt(symptoms: list[str], duration: str, note: str) -> str:
    symptom_section = ""

    if symptoms or duration or note:
        lines = ["## 📋 Informações relatadas pelo utilizador"]
        if duration:
            lines.append(f"- **Tempo com a lesão:** {duration}")
        if symptoms:
            lines.append(f"- **Sintomas relatados:** {', '.join(symptoms)}")
        if note:
            lines.append(f"- **Observação adicional:** {note}")
        symptom_section = "\n".join(lines) + "\n\n"

    return f"""{symptom_section}Analise esta imagem de pele seguindo este formato:

## O que vejo
Descreva o que está visível: cor, textura, bordas, formato. Seja direto.

## Pontos de atenção
Aponte as características relevantes usando os critérios ABCDE quando aplicável. Se houver sintomas relatados, considere-os aqui.

## Urgência
Classifique como ROTINA, BREVE ou URGENTE e explique em uma frase o motivo.

## O que fazer
Liste 2 ou 3 passos concretos.

---
Esta análise é educativa e não substitui uma consulta com dermatologista."""


def resize_image_if_needed(image_bytes: bytes, max_size_px: int = 1568) -> bytes:
    img = Image.open(io.BytesIO(image_bytes))
    if img.mode == "RGBA":
        background = Image.new("RGB", img.size, (255, 255, 255))
        background.paste(img, mask=img.split()[3])
        img = background
    elif img.mode != "RGB":
        img = img.convert("RGB")

    w, h = img.size
    if max(w, h) > max_size_px:
        ratio = max_size_px / max(w, h)
        img = img.resize((int(w * ratio), int(h * ratio)), Image.LANCZOS)

    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=85)
    return buf.getvalue()


@app.get("/", response_class=HTMLResponse)
async def root():
    html_path = Path("templates/index.html")
    return html_path.read_text()


@app.post("/analyze")
async def analyze_skin(
    file: UploadFile = File(...),
    symptoms: Optional[str] = Form(default="[]"),
    duration: Optional[str] = Form(default=""),
    note: Optional[str] = Form(default=""),
):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Tipo de arquivo não suportado. Use: JPEG, PNG, WebP ou GIF.",
        )

    image_bytes = await file.read()

    if len(image_bytes) > MAX_SIZE_MB * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail=f"Imagem muito grande. Máximo: {MAX_SIZE_MB}MB.",
        )

    try:
        image_bytes = resize_image_if_needed(image_bytes)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Não foi possível processar a imagem: {e}")

    try:
        symptom_list = json.loads(symptoms) if symptoms else []
    except json.JSONDecodeError:
        symptom_list = []

    api_key = os.environ.get("OPENROUTER_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="OPENROUTER_API_KEY não configurada.")

    prompt = build_analysis_prompt(symptom_list, duration or "", note or "")
    image_b64 = base64.b64encode(image_bytes).decode("utf-8")

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {
            "role": "user",
            "content": [
                {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{image_b64}"}},
                {"type": "text", "text": prompt},
            ],
        },
    ]

    for i, model in enumerate(MODELS):
        if i > 0:
            time.sleep(5)
        try:
            response = requests.post(
                OPENROUTER_URL,
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json={"model": model, "messages": messages, "max_tokens": 2000},
                timeout=60,
            )
            print(f"[OR] model={model} status={response.status_code}")
            if response.status_code == 429:
                continue
            response.raise_for_status()
            message = response.json()["choices"][0]["message"]
            text = message.get("content") or message.get("reasoning") or ""
            if not text:
                continue
            return {"analysis": text, "model": model}
        except Exception as e:
            print(f"[OR ERRO] {model}: {e}")
            continue

    raise HTTPException(
        status_code=429,
        detail="Modelos sobrecarregados. Aguarde 1 minuto e tente novamente.",
    )
