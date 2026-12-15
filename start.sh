#!/bin/bash
cd "$(dirname "$0")"
echo "Starting Supermart Recommendation System..."
echo "Open http://127.0.0.1:8000 in your browser"
exec python3 -m uvicorn supermarket_backend:app --host 127.0.0.1 --port "${PORT:-8000}"
