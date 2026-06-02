#!/bin/bash
cd "$(dirname "$0")"

if [ -f .env ]; then
  export $(grep -v '^#' .env | xargs)
fi

if [ -z "$OPENROUTER_API_KEY" ]; then
  echo "⚠️  OPENROUTER_API_KEY não definida no arquivo .env"
  exit 1
fi

echo "🔬 A iniciar DermaScan em http://localhost:8000"
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
