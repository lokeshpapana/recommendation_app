@echo off
echo Initializing supermarket database...
echo.

if exist "supermarket.db" (
    echo Removing existing database...
    del "supermarket.db"
)

echo Running database initialization...
python3 init_db.py

if %ERRORLEVEL%==0 (
    echo SUCCESS: Database initialized successfully!
) else (
    echo ERROR: Failed to initialize database.
    pause
    exit /b 1
)

echo.
echo Database is ready. Starting FastAPI server...
python3 -m uvicorn supermarket_backend:app --host 0.0.0.0 --port 8002 --no-reload
