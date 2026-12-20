"""Deterministic in-process checks for the deployed FastAPI backend."""

from fastapi.testclient import TestClient

from supermarket_backend import app


client = TestClient(app)


def test_health_and_catalog() -> None:
    assert client.get("/health").status_code == 200
    products = client.get("/api/products?limit=3")
    assert products.status_code == 200
    assert len(products.json()) == 3
    assert client.get("/api/categories").status_code == 200


def test_recommendation_endpoints() -> None:
    items = ["Sugar Premium", "Dal Large"]
    basket = client.post("/api/basket-completion", json=items)
    assert basket.status_code == 200
    assert "recommended_items" in basket.json()

    cart = client.post("/api/cart-recommendations", json=items)
    assert cart.status_code == 200
    assert cart.json()["model_type"]


def test_checkout() -> None:
    response = client.post(
        "/api/checkout",
        json={"user_id": "USER_100", "payment_method": "test_card"},
    )
    assert response.status_code == 200
    assert response.json()["status"] == "success"
