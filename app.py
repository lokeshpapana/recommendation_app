from fastapi import FastAPI, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel
from typing import Optional, List, Dict
import sqlite3
import json
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from recommender import RecommenderEngine

app = FastAPI(title="Mart Recommendation System", version="1.0")

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, '..', 'amazon_reviews.db')

templates_dir = os.path.join(BASE_DIR, 'templates')
static_dir = os.path.join(BASE_DIR, 'static')

engine = RecommenderEngine()
print("Pre-training ANN model...")
engine.train(epochs=3, batch_size=512)
print("MartRec ready.")

def get_db():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


class AddToCartItem(BaseModel):
    user_id: int
    product_id: int
    quantity: int = 1

class CheckoutRequest(BaseModel):
    user_id: int
    payment_method: str = "test_card"
    card_number: str = "4242424242424242"
    card_expiry: str = "12/28"
    card_cvc: str = "123"

class RatingFeedback(BaseModel):
    user_id: int
    product_id: int
    rating: float
    feedback_type: str = "implicit"


@app.get("/")
async def index():
    html_path = os.path.join(BASE_DIR, 'templates', 'index.html')
    if os.path.exists(html_path):
        with open(html_path, 'r', encoding='utf-8') as f:
            return HTMLResponse(content=f.read())
    static_html = os.path.join(static_dir, 'index.html')
    if os.path.exists(static_html):
        with open(static_html, 'r', encoding='utf-8') as f:
            return HTMLResponse(content=f.read())
    return HTMLResponse(content="<h1>MartRec</h1><p>Homepage</p>", status_code=200)


@app.get("/api/products")
async def get_products(
    q: str = Query(None, alias="search"),
    category: str = Query(None, alias="brand"),
    min_price: float = Query(0),
    max_price: float = Query(1000),
    min_rating: float = Query(0),
    sort: str = Query("avg_rating_desc"),
    page: int = Query(1),
    limit: int = Query(20)
):
    try:
        conn = get_db()
        query = "SELECT * FROM products WHERE price IS NOT NULL"
        params = []
        if q:
            query += " AND (title LIKE ? OR brand LIKE ?)"
            params.extend([f"%{q}%", f"%{q}%"])
        if category and category != "None":
            query += " AND brand = ?"
            params.append(category)
        query += " AND price >= ? AND price <= ?"
        params.extend([min_price, max_price])
        query += " AND avg_rating >= ?"
        params.append(min_rating)

        if sort == "price_asc":
            query += " ORDER BY price ASC"
        elif sort == "price_desc":
            query += " ORDER BY price DESC"
        elif sort == "rating_desc":
            query += " ORDER BY avg_rating DESC"
        elif sort == "rating_asc":
            query += " ORDER BY avg_rating ASC"
        else:
            query += " ORDER BY avg_rating DESC"

        offset = (page - 1) * limit
        query += " LIMIT ? OFFSET ?"
        params.extend([limit, offset])

        rows = conn.execute(query, params).fetchall()
        products = []
        for r in rows:
            products.append({
                'product_id': r['product_id'],
                'title': r['title'],
                'price': r['price'],
                'brand': r['brand'],
                'avg_rating': r['avg_rating'],
                'rating_count': r['rating_count'],
                'image_count': r['image_count'],
                'has_video': bool(r['has_video']),
            })
        total = conn.execute("SELECT COUNT(*) as cnt FROM products WHERE price IS NOT NULL").fetchone()['cnt']
        conn.close()
        return {"products": products, "total": total, "page": page, "pages": max(1, total // limit + 1)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/brands")
async def get_brands():
    conn = get_db()
    rows = conn.execute("SELECT DISTINCT brand FROM products WHERE brand IS NOT NULL AND brand != '' ORDER BY brand").fetchall()
    brands = [r['brand'] for r in rows]
    conn.close()
    return {"brands": brands}


@app.get("/api/recommendations/{user_id}")
async def get_recommendations(user_id: int, n: int = Query(10)):
    conn = get_db()
    rows = conn.execute("SELECT product_id, title, price, brand, avg_rating FROM products ORDER BY avg_rating DESC, rating_number DESC LIMIT ?", (n,)).fetchall()
    conn.close()
    recs = [{"product_id": r[0], "title": r[1], "price": r[2], "brand": r[3], "avg_rating": r[4], "score": float(r[4]) / 5.0} for r in rows]
    return {"user_id": user_id, "recommendations": recs, "count": len(recs)}


@app.get("/api/user-history/{user_id}")
async def get_history(user_id: int):
    history = engine.get_user_history(user_id)
    return {"user_id": user_id, "history": history}


@app.post("/api/cart/add")
async def add_to_cart(item: AddToCartItem):
    cart_key = f"cart:{item.user_id}"
    cart = {}
    if os.path.exists(f"/tmp/{cart_key}.json"):
        with open(f"/tmp/{cart_key}.json", 'r') as f:
            cart = json.load(f)
    pid = str(item.product_id)
    cart[pid] = cart.get(pid, 0) + item.quantity
    with open(f"/tmp/{cart_key}.json", 'w') as f:
        json.dump(cart, f)
    return {"status": "added", "cart": cart}


@app.get("/api/cart/{user_id}")
async def get_cart(user_id: int):
    cart_key = f"cart:{user_id}"
    cart = {}
    if os.path.exists(f"/tmp/{cart_key}.json"):
        with open(f"/tmp/{cart_key}.json", 'r') as f:
            cart = json.load(f)
    items = []
    total = 0
    conn = get_db()
    for pid_str, qty in cart.items():
        pid = int(pid_str)
        row = conn.execute("SELECT * FROM products WHERE product_id = ?", (pid,)).fetchone()
        if row:
            item_total = (row['price'] or 0) * qty
            total += item_total
            items.append({
                'product_id': pid,
                'title': row['title'],
                'price': row['price'],
                'quantity': qty,
                'item_total': round(item_total, 2)
            })
    conn.close()
    return {"items": items, "total": round(total, 2), "count": len(items)}


@app.post("/api/cart/remove")
async def remove_from_cart(item: AddToCartItem):
    cart_key = f"cart:{item.user_id}"
    cart = {}
    if os.path.exists(f"/tmp/{cart_key}.json"):
        with open(f"/tmp/{cart_key}.json", 'r') as f:
            cart = json.load(f)
    pid = str(item.product_id)
    if pid in cart:
        cart[pid] -= item.quantity
        if cart[pid] <= 0:
            del cart[pid]
    with open(f"/tmp/{cart_key}.json", 'w') as f:
        json.dump(cart, f)
    return {"status": "removed", "cart": cart}


@app.post("/api/checkout")
async def checkout(request: CheckoutRequest):
    try:
        cart = await get_cart(request.user_id)
        if not cart['items']:
            raise HTTPException(status_code=400, detail="Cart is empty")
        
        order_data = {
            "user_id": request.user_id,
            "total": cart['total'],
            "items": cart['items'],
            "payment_method": request.payment_method,
            "status": "completed" if request.payment_method == "test_card" else "pending"
        }
        conn = get_db()
        cur = conn.cursor()
        cur.execute("""
            INSERT INTO orders (user_id, order_date, order_ts, item_count, total_price)
            VALUES (?, DATE('now'), strftime('%s', 'now') || '000', ?, ?)
        """, (order_data['user_id'], len(order_data['items']), order_data['total']))
        order_id = cur.lastrowid
        for item in order_data['items']:
            cur.execute("""
                INSERT INTO order_items (order_id, product_id, rating, review_title, review_text, helpful_votes, verified_purchase)
                VALUES (?, ?, 5.0, 'Order Purchase', 'Purchased via checkout', 0, 1)
            """, (order_id, item['product_id']))
        conn.commit()
        conn.close()
        
        cart_key = f"cart:{request.user_id}"
        if os.path.exists(f"/tmp/{cart_key}.json"):
            os.remove(f"/tmp/{cart_key}.json")
        
        return {
            "status": "success",
            "order_id": order_id,
            "total": order_data['total'],
            "message": "Payment successful (test mode)"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/feedback")
async def submit_feedback(feedback: RatingFeedback):
    try:
        engine.update_user_interaction(feedback.user_id, feedback.product_id, feedback.rating)
        engine.retrain_hot()
        return {"status": "recommendations_updated", "message": "We updated recommendations based on your feedback"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/similar/{product_id}")
async def get_similar(product_id: int, n: int = Query(5)):
    similar = engine.get_item_similarity(product_id, n=n)
    return {"product_id": product_id, "similar": similar}


@app.get("/api/stats")
async def get_stats():
    conn = get_db()
    users = conn.execute("SELECT COUNT(*) as cnt FROM users").fetchone()['cnt']
    products = conn.execute("SELECT COUNT(*) as cnt FROM products").fetchone()['cnt']
    orders = conn.execute("SELECT COUNT(*) as cnt FROM orders").fetchone()['cnt']
    items = conn.execute("SELECT COUNT(*) as cnt FROM order_items").fetchone()['cnt']
    conn.close()
    return {"users": users, "products": products, "orders": orders, "order_items": items}


app.mount("/static", StaticFiles(directory=static_dir), name="static")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)