@echo off
cd /d "%~dp0"
echo Starting Supermart Recommendation System...
echo The database is created automatically when the server starts.
echo Open http://127.0.0.1:8000 in your browser.
python -m uvicorn supermarket_backend:app --host 127.0.0.1 --port 8000
