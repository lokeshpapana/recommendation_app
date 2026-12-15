# Supermart Recommendation System

## Run locally

Python 3.11 or newer is recommended. From the repository directory, create and
activate a virtual environment, then install the app dependencies:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python run_server.py
```

Open <http://127.0.0.1:8000>. On first startup, when `supermarket.db` does not
exist, the server loads the configured CSV dataset if present; otherwise, it
creates the database with the in-code sample catalog and recommendation rules.
To use a CSV at another location, set `SUPERMARKET_DATA_FILE` to its path before
starting the server. Set `PORT` to use a different local port.

On macOS or Linux, install the same requirements and run `./start.sh`.
`run_init.bat` is the Windows launcher; it uses the same server and database
initialization as `run_server.py`.

## Run API tests

Install the test dependencies and run the focused endpoint tests:

```powershell
python -m pip install -r requirements-dev.txt
python -m unittest discover -s tests -v
```
