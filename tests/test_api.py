import csv
import os
import sqlite3
import tempfile
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient


class RecommendationApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp_dir = tempfile.TemporaryDirectory()
        cls.db_path = os.path.join(cls.temp_dir.name, "test.db")
        cls.db_env = patch.dict(os.environ, {"SUPERMARKET_DB_FILE": cls.db_path})
        cls.db_env.start()

        import supermarket_backend

        cls.app_module = supermarket_backend
        cls.client = TestClient(supermarket_backend.app)

    @classmethod
    def tearDownClass(cls):
        cls.client.close()
        cls.db_env.stop()
        cls.temp_dir.cleanup()

    def test_homepage_loads_matching_frontend(self):
        response = self.client.get("/")

        self.assertEqual(response.status_code, 200)
        self.assertIn('/static/js/app.js?v=4', response.text)

    def test_products_and_categories_match_frontend_contract(self):
        products_response = self.client.get("/api/products?limit=5")
        categories_response = self.client.get("/api/categories")

        self.assertEqual(products_response.status_code, 200)
        products = products_response.json()
        self.assertEqual(len(products), 5)
        self.assertTrue({"id", "name", "category", "price", "image_url"} <= products[0].keys())

        self.assertEqual(categories_response.status_code, 200)
        self.assertIn("Dairy", categories_response.json()["categories"])

    def test_basket_completion_returns_matching_product_and_rule_shapes(self):
        response = self.client.post("/api/basket-completion", json=["Milk Premium"])
        cart_recommendations = self.client.post(
            "/api/cart-recommendations", json=["Milk Premium"]
        )

        self.assertEqual(response.status_code, 200)
        result = response.json()
        self.assertIn("Milk Premium", [item["name"] for item in result["current_items"]])
        self.assertIn("Bread Premium", [item["name"] for item in result["recommended_items"]])
        self.assertTrue(result["rules_used"])

        self.assertEqual(cart_recommendations.status_code, 200)
        self.assertIn(
            "Bread Premium",
            [item["name"] for item in cart_recommendations.json()["recommended_items"]],
        )

    def test_checkout_and_health_endpoints(self):
        checkout = self.client.post(
            "/api/checkout",
            json={"user_id": 1, "payment_method": "upi", "total_amount": 125.5},
        )
        health = self.client.get("/health")

        self.assertEqual(checkout.status_code, 200)
        self.assertEqual(checkout.json()["status"], "success")
        self.assertEqual(health.status_code, 200)
        self.assertTrue(health.json()["database"])

    def test_csv_loader_populates_products_transactions_and_items(self):
        columns = [
            "item_id", "item_name", "category", "unit_price",
            "transaction_id", "user_id", "date", "hour", "is_weekend",
            "payment_type", "coupon_code", "discount_amount", "final_amount",
            "amount", "quantity", "store_id", "day_of_week",
        ]
        rows = [
            ["ITEM_001", "Apple", "Fruits", 2.5, "TXN1", "USER1", "2026-01-01", 10, 0,
             "upi", "NO_COUPON", 0, 5.0, 2.5, 1, "Store A", "Thursday"],
            ["ITEM_002", "Milk", "Dairy", 2.5, "TXN1", "USER1", "2026-01-01", 10, 0,
             "upi", "NO_COUPON", 0, 5.0, 2.5, 1, "Store A", "Thursday"],
        ]

        with tempfile.TemporaryDirectory() as temp_dir:
            data_path = os.path.join(temp_dir, "data.csv")
            db_path = os.path.join(temp_dir, "dataset.db")
            with open(data_path, "w", newline="", encoding="utf-8") as data_file:
                writer = csv.writer(data_file)
                writer.writerow(columns)
                writer.writerows(rows)

            with patch.object(self.app_module, "DB_FILE", db_path), patch.object(
                self.app_module, "DATA_FILE", data_path
            ):
                self.app_module.init_database()
                self.app_module.load_data()

            conn = sqlite3.connect(db_path)
            try:
                products = conn.execute(
                    "SELECT item_id, image_url FROM products ORDER BY item_id"
                ).fetchall()
                transaction = conn.execute(
                    "SELECT total_amount FROM transactions WHERE transaction_id = 'TXN1'"
                ).fetchone()
                item_count = conn.execute(
                    "SELECT COUNT(*) FROM transaction_items WHERE transaction_id = 'TXN1'"
                ).fetchone()[0]
            finally:
                conn.close()

        self.assertEqual(products, [
            ("ITEM_001", "/static/images/products/ITEM_001.svg"),
            ("ITEM_002", "/static/images/products/ITEM_002.svg"),
        ])
        self.assertEqual(transaction, (5.0,))
        self.assertEqual(item_count, 2)


if __name__ == "__main__":
    unittest.main()
