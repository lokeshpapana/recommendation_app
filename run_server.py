import subprocess
import sys
import os
import threading
import time

os.chdir(os.path.dirname(os.path.abspath(__file__)))

proc = subprocess.Popen(
    [sys.executable, "-m", "uvicorn", "app:app", "--host", "127.0.0.1", "--port", "8000", "--log-level", "error"],
    stdout=subprocess.PIPE,
    stderr=subprocess.STDOUT,
    text=True
)

print(f"Server PID: {proc.pid}")
print("MartRec running at http://127.0.0.1:8000")
print("Press Ctrl+C to stop")

try:
    for line in proc.stdout:
        print(line, end="")
except KeyboardInterrupt:
    proc.terminate()
    print("\nServer stopped")