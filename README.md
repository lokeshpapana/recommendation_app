# Supermarket Recommendation App

A FastAPI supermarket recommendation service with a static web frontend,
association-rule recommendations, basket completion, next-item prediction,
coupons, checkout, and an optional GNN recommendation endpoint.

## Run locally

```powershell
py -3.11 -m pip install -r requirements.txt
py -3.11 -m uvicorn supermarket_backend:app --host 127.0.0.1 --port 8001
```

The service creates `supermarket.db` on first start. If a source CSV is
available, set `SUPERMARKET_DATA_FILE` to its path; otherwise it initializes a
small sample catalog so the application remains runnable for development and
demonstration.

## API checks

```powershell
py -3.11 -m pytest -q
```

The smoke tests cover health, catalog, categories, basket completion, cart
recommendations, and checkout. Main endpoints are available under `/api`, with
interactive FastAPI documentation at `/docs`.

## Deployment

`render.yaml` starts `supermarket_backend:app` on Render and uses the platform
`PORT` value. Set `SUPERMARKET_DATA_FILE` in the deployment environment when
loading a full transaction dataset.
