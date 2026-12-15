"""
Supermarket Recommendation System - FastAPI Backend
"""
import os
import sqlite3
import pandas as pd
import numpy as np
from itertools import combinations
from collections import defaultdict
from fastapi import FastAPI, HTTPException, Body
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Optional, Tuple, Union

# Import GNN Model
import sys
sys.path.insert(0, os.path.dirname(__file__))
from gnn_model import ProductGraph, SimpleGNN, PerformanceMetrics

# Paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_FILE = os.environ.get(
    "SUPERMARKET_DATA_FILE",
    os.path.join(BASE_DIR, "data", "supermarket_100k_200items_FIXED_100k.csv"),
)
DB_FILE = os.environ.get("SUPERMARKET_DB_FILE", os.path.join(BASE_DIR, "supermarket.db"))
STATIC_DIR = os.path.join(BASE_DIR, "static")

# FastAPI app
app = FastAPI(title="Supermarket Recommendation System", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

# ==================== Data Models ====================
class ProductInfo(BaseModel):
    id: str
    name: str
    category: str
    price: float
    image_url: str
    rating: float = 4.0
    review_count: int = 0
    avg_rating: Optional[float] = None

class BasketItem(BaseModel):
    item_name: str
    quantity: int
    price: float

class BasketCompletion(BaseModel):
    current_items: List[ProductInfo]
    recommended_items: List[ProductInfo]
    rules_used: List[Dict]

class NextItemPrediction(BaseModel):
    current_items: List[str]
    predicted_next_items: List[ProductInfo]
    model_type: str

class CouponRecommendation(BaseModel):
    user_id: str
    basket_items: List[str]
    total_amount: float
    available_coupons: List[Dict]

class AssociationRule(BaseModel):
    antecedent: List[str]
    consequent: List[str]
    support: float
    confidence: float
    lift: float

# ==================== Database Initialization ====================
def init_database():
    """Initialize SQLite database from CSV data"""
    if os.path.exists(DB_FILE):
        os.remove(DB_FILE)
    
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    
    cursor.execute("""
        CREATE TABLE users (
            user_id TEXT PRIMARY KEY,
            age INTEGER,
            gender TEXT,
            city TEXT,
            membership_type TEXT
        )
    """)
    
    cursor.execute("""
        CREATE TABLE products (
            item_id TEXT PRIMARY KEY,
            item_name TEXT UNIQUE,
            category TEXT,
            unit_price REAL,
            rating REAL DEFAULT 4.0,
            review_count INTEGER DEFAULT 0,
            image_url TEXT
        )
    """)
    
    cursor.execute("""
        CREATE TABLE transactions (
            transaction_id TEXT PRIMARY KEY,
            user_id TEXT,
            date TEXT,
            hour INTEGER,
            is_weekend INTEGER,
            payment_type TEXT,
            total_amount REAL,
            coupon_code TEXT,
            discount_amount REAL,
            final_amount REAL,
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        )
    """)
    
    cursor.execute("""
        CREATE TABLE transaction_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            transaction_id TEXT,
            item_id TEXT,
            item_name TEXT,
            quantity INTEGER,
            unit_price REAL,
            amount REAL,
            FOREIGN KEY (transaction_id) REFERENCES transactions(transaction_id)
        )
    """)
    
    cursor.execute("""
        CREATE TABLE coupons (
            coupon_code TEXT PRIMARY KEY,
            coupon_type TEXT,
            discount_value REAL,
            description TEXT
        )
    """)
    
    cursor.execute("""
        CREATE TABLE user_item_interactions (
            user_id TEXT,
            item_name TEXT,
            interaction_count INTEGER,
            PRIMARY KEY (user_id, item_name)
        )
    """)
    
    cursor.execute("""
        CREATE TABLE association_rules (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            antecedent TEXT,
            consequent TEXT,
            support REAL,
            confidence REAL,
            lift REAL
        )
    """)
    
    cursor.execute("CREATE INDEX idx_tx_items_txn_id ON transaction_items(transaction_id)")
    cursor.execute("CREATE INDEX idx_tx_items_item_name ON transaction_items(item_name)")
    cursor.execute("CREATE INDEX idx_tx_user_id ON transactions(user_id)")
    cursor.execute("CREATE INDEX idx_tx_date ON transactions(date)")
    cursor.execute("CREATE INDEX idx_rules_antecedent ON association_rules(antecedent)")
    
    conn.commit()
    conn.close()
    print("Database tables created successfully")

def load_data():
    """Load CSV data into SQLite database"""
    df = pd.read_csv(DATA_FILE)
    
    conn = sqlite3.connect(DB_FILE)
    
    users_df = df.groupby('user_id').agg(
        age=('user_id', 'count'),
        gender=('payment_type', lambda x: 'Unknown'),
        city=('store_id', str),
        membership_type=('day_of_week', lambda x: 'Regular')
    ).reset_index()
    users_df.columns = ['user_id', 'age', 'gender', 'city', 'membership_type']
    users_df['age'] = users_df['age'].astype(int)
    users_df.to_sql('users', conn, if_exists='append', index=False)
    
    products_df = df.drop_duplicates(subset=['item_id'])[
        ['item_id', 'item_name', 'category', 'unit_price']
    ].copy()
    products_df['rating'] = 4.0
    products_df['review_count'] = 0
    products_df['image_url'] = products_df['item_id'].map(
        lambda item_id: f"/static/images/products/{item_id}.svg"
    )
    products_df.to_sql('products', conn, if_exists='append', index=False)

    transaction_columns = [
        'transaction_id', 'user_id', 'date', 'hour', 'is_weekend',
        'payment_type', 'coupon_code', 'discount_amount', 'final_amount',
    ]
    transactions_df = df[transaction_columns].drop_duplicates(
        subset=['transaction_id']
    ).copy()
    transaction_totals = df.groupby('transaction_id')['amount'].sum().rename('total_amount')
    transactions_df = transactions_df.merge(
        transaction_totals, on='transaction_id'
    )
    transactions_df['hour'] = transactions_df['hour'].astype(int)
    transactions_df['is_weekend'] = transactions_df['is_weekend'].astype(int)
    transactions_df.to_sql('transactions', conn, if_exists='append', index=False)
    
    tx_items_df = df[['transaction_id', 'item_id', 'item_name', 'quantity', 'unit_price', 'amount']].copy()
    tx_items_df['quantity'] = tx_items_df['quantity'].astype(int)
    tx_items_df.to_sql('transaction_items', conn, if_exists='append', index=False)
    
    coupons_df = pd.DataFrame([
        {'coupon_code': 'SAVE10', 'coupon_type': 'percentage', 'discount_value': 10, 'description': '10% off on orders above $50'},
        {'coupon_code': 'SAVE20', 'coupon_type': 'percentage', 'discount_value': 20, 'description': '20% off on orders above $100'},
        {'coupon_code': 'BOGO', 'coupon_type': 'bogo', 'discount_value': 100, 'description': 'Buy one get one free on selected items'},
        {'coupon_code': 'WELCOME', 'coupon_type': 'fixed', 'discount_value': 50, 'description': '$50 welcome discount'},
        {'coupon_code': 'FIRST50', 'coupon_type': 'fixed', 'discount_value': 50, 'description': 'First 50 orders get $50 off'},
        {'coupon_code': 'FESTIVE15', 'coupon_type': 'percentage', 'discount_value': 15, 'description': '15% off on festive season'},
        {'coupon_code': 'NO_COUPON', 'coupon_type': 'none', 'discount_value': 0, 'description': 'No discount applied'}
    ])
    coupons_df.to_sql('coupons', conn, if_exists='append', index=False)
    
    user_item_df = df.groupby(['user_id', 'item_name']).agg(
        interaction_count=('quantity', 'sum')
    ).reset_index()
    user_item_df.columns = ['user_id', 'item_name', 'interaction_count']
    user_item_df['interaction_count'] = user_item_df['interaction_count'].astype(int)
    user_item_df.to_sql('user_item_interactions', conn, if_exists='append', index=False)
    
    conn.commit()
    conn.close()
    print(f"Data loaded: {len(df)} rows, {df['transaction_id'].nunique()} transactions, {df['item_name'].nunique()} products")

def mine_association_rules():
    """Mine association rules from transactions using Apriori algorithm"""
    conn = sqlite3.connect(DB_FILE)
    
    cursor = conn.cursor()
    cursor.execute("""
        SELECT transaction_id, item_name 
        FROM transaction_items 
        ORDER BY transaction_id, item_id
    """)
    
    tx_items = cursor.fetchall()
    baskets = defaultdict(set)
    for txn_id, item_name in tx_items:
        baskets[txn_id].add(item_name)
    
    conn.close()
    
    basket_list = [items for items in baskets.values()]
    n_baskets = len(basket_list)
    
    item_counts = defaultdict(int)
    for basket in basket_list:
        for item in basket:
            item_counts[item] += 1
    
    min_support = 0.02
    min_confidence = 0.2
    min_lift = 1.1
    
    frequent_items = {item for item, count in item_counts.items() 
                      if count / n_baskets >= min_support}
    
    pair_counts = defaultdict(int)
    for basket in basket_list:
        frequent_in_basket = basket & frequent_items
        for pair in combinations(sorted(frequent_in_basket), 2):
            pair_counts[pair] += 1
    
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    
    for (item1, item2), count in pair_counts.items():
        support = count / n_baskets
        
        if item_counts[item1] > 0:
            confidence = count / item_counts[item1]
            lift = confidence / (item_counts[item2] / n_baskets)
            if confidence >= min_confidence and lift >= min_lift:
                cursor.execute("""
                    INSERT OR REPLACE INTO association_rules 
                    (antecedent, consequent, support, confidence, lift)
                    VALUES (?, ?, ?, ?, ?)
                """, (item1, item2, support, confidence, lift))
            
            if item_counts[item2] > 0:
                confidence2 = count / item_counts[item2]
                lift2 = confidence2 / (item_counts[item1] / n_baskets)
                if confidence2 >= min_confidence and lift2 >= min_lift:
                    cursor.execute("""
                        INSERT OR REPLACE INTO association_rules 
                        (antecedent, consequent, support, confidence, lift)
                        VALUES (?, ?, ?, ?, ?)
                    """, (item2, item1, support, confidence2, lift2))
    
    conn.commit()
    conn.close()
    print(f"Association rules mined successfully")

def create_sample_data():
    """Create sample data when CSV file is not available"""
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    sample_products = [
        ("ITEM_001", "Apple Premium", "Fruits", 120),
        ("ITEM_002", "Apple Standard", "Fruits", 80),
        ("ITEM_003", "Banana Premium", "Fruits", 60),
        ("ITEM_004", "Banana Standard", "Fruits", 40),
        ("ITEM_005", "Orange Premium", "Fruits", 100),
        ("ITEM_006", "Mango Premium", "Fruits", 200),
        ("ITEM_007", "Grapes Premium", "Fruits", 150),
        ("ITEM_008", "Milk Premium", "Dairy", 60),
        ("ITEM_009", "Milk Standard", "Dairy", 45),
        ("ITEM_010", "Butter Premium", "Dairy", 120),
        ("ITEM_011", "Cheese Premium", "Dairy", 180),
        ("ITEM_012", "Curd Standard", "Dairy", 40),
        ("ITEM_013", "Paneer Premium", "Dairy", 200),
        ("ITEM_014", "Bread Premium", "Bakery", 50),
        ("ITEM_015", "Bread Standard", "Bakery", 35),
        ("ITEM_016", "Biscuits Premium", "Bakery", 80),
        ("ITEM_017", "Cake Premium", "Bakery", 250),
        ("ITEM_018", "Sugar Premium", "Staples", 50),
        ("ITEM_019", "Sugar Standard", "Staples", 40),
        ("ITEM_020", "Rice Premium", "Staples", 150),
        ("ITEM_021", "Rice Standard", "Staples", 100),
        ("ITEM_022", "Wheat Flour Premium", "Staples", 80),
        ("ITEM_023", "Dal Premium", "Staples", 120),
        ("ITEM_024", "Dal Standard", "Staples", 90),
        ("ITEM_025", "Tea Premium", "Beverages", 200),
        ("ITEM_026", "Tea Standard", "Beverages", 120),
        ("ITEM_027", "Coffee Premium", "Beverages", 300),
        ("ITEM_028", "Juice Premium", "Beverages", 150),
        ("ITEM_029", "Onion Premium", "Vegetables", 40),
        ("ITEM_030", "Potato Premium", "Vegetables", 30),
        ("ITEM_031", "Tomato Premium", "Vegetables", 50),
        ("ITEM_032", "Chilli Premium", "Vegetables", 60),
        ("ITEM_033", "Chips Premium", "Snacks", 50),
        ("ITEM_034", "Namkeen Premium", "Snacks", 80),
        ("ITEM_035", "Chocolate Premium", "Snacks", 120),
        ("ITEM_036", "Soap Premium", "Personal Care", 60),
        ("ITEM_037", "Shampoo Premium", "Personal Care", 150),
        ("ITEM_038", "Toothpaste Premium", "Personal Care", 80),
        ("ITEM_039", "Face Wash Premium", "Personal Care", 120),
    ]

    for item_id, name, category, price in sample_products:
        image_url = f"/static/images/products/{item_id}.jpg"
        cursor.execute("""
            INSERT OR REPLACE INTO products (item_id, item_name, category, unit_price, rating, review_count, image_url)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (item_id, name, category, price, 4.0, 10, image_url))

    sample_rules = [
        ("Apple Premium", "Banana Premium", 0.05, 0.4, 1.5),
        ("Milk Premium", "Bread Premium", 0.06, 0.5, 1.8),
        ("Tea Premium", "Sugar Premium", 0.07, 0.6, 2.0),
        ("Rice Premium", "Dal Premium", 0.08, 0.55, 1.7),
        ("Butter Premium", "Bread Premium", 0.04, 0.45, 1.6),
        ("Onion Premium", "Potato Premium", 0.06, 0.5, 1.4),
        ("Coffee Premium", "Sugar Premium", 0.05, 0.5, 1.8),
        ("Chips Premium", "Chocolate Premium", 0.04, 0.35, 1.3),
    ]

    for ant, conf, sup, conf2, lift in sample_rules:
        cursor.execute("""
            INSERT OR REPLACE INTO association_rules (antecedent, consequent, support, confidence, lift)
            VALUES (?, ?, ?, ?, ?)
        """, (ant, conf, sup, conf2, lift))

    sample_coupons = [
        ("SAVE10", "percentage", 10, "10% off on orders above ₹200"),
        ("FLAT50", "fixed", 50, "₹50 off on orders above ₹300"),
        ("WELCOME20", "percentage", 20, "20% off for new users"),
        ("FREESHIP", "fixed", 40, "Free shipping on orders above ₹500"),
    ]

    for code, ctype, val, desc in sample_coupons:
        cursor.execute("""
            INSERT OR REPLACE INTO coupons (coupon_code, coupon_type, discount_value, description)
            VALUES (?, ?, ?, ?)
        """, (code, ctype, val, desc))

    conn.commit()
    conn.close()
    print("Sample data created successfully")

def ensure_database():
    """Ensure database exists and is populated"""
    if not os.path.exists(DB_FILE):
        init_database()
        if os.path.exists(DATA_FILE):
            load_data()
            mine_association_rules()
        else:
            print("CSV data file not found, creating sample data...")
            create_sample_data()

    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM association_rules")
    rule_count = cursor.fetchone()[0]
    conn.close()

    if rule_count == 0:
        mine_association_rules()

ensure_database()

# ==================== GNN Model Initialization (Lazy) ====================
gnn_graph = None
gnn_model = None
gnn_initialized = False

def init_gnn():
    """Initialize GNN model lazily"""
    global gnn_graph, gnn_model, gnn_initialized
    if gnn_initialized:
        return
    print("Initializing GNN Model...")
    gnn_graph = ProductGraph()
    gnn_model = SimpleGNN(embedding_dim=16, num_layers=1, learning_rate=0.05)

    # Build graph from transaction data
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT transaction_id, item_name FROM transaction_items ORDER BY transaction_id")
    rows = cursor.fetchall()

    # Group by transaction
    transactions = defaultdict(list)
    for txn_id, item_name in rows:
        transactions[txn_id].append(item_name)

    transaction_list = list(transactions.values())
    conn.close()

    # Build graph and train GNN (limit to 1000 transactions for speed)
    if transaction_list:
        sample = transaction_list[:1000]
        print(f"Building graph from {len(sample)} transactions...")
        gnn_graph.build_from_transactions(sample)
        print(f"Graph built: {len(gnn_graph.product_list)} nodes")
        print("Training GNN model...")
        gnn_model.train(gnn_graph, num_epochs=5)
        print("GNN model trained successfully!")
    else:
        print("No transaction data for GNN training")
    gnn_initialized = True

# ==================== Helper Functions ====================
def get_db():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn

def get_product_info(item_name: str, conn) -> Dict:
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM products WHERE item_name = ?", (item_name,))
    row = cursor.fetchone()
    if row:
        return {
            "id": row['item_id'],
            "name": row['item_name'],
            "category": row['category'],
            "price": row['unit_price'],
            "image_url": row['image_url'] if 'image_url' in row.keys() and row['image_url'] else f"/static/images/products/{row['item_id']}.svg",
            "rating": row['rating'] if 'rating' in row.keys() else 4.0,
            "review_count": row['review_count'] if 'review_count' in row.keys() else 0,
            "avg_rating": row['rating'] if 'rating' in row.keys() else 4.0
        }
    return None

# ==================== API Endpoints ====================
@app.get("/api/products", response_model=List[ProductInfo])
def get_products(category: Optional[str] = None, limit: int = 100):
    conn = get_db()
    cursor = conn.cursor()
    
    if category:
        cursor.execute("SELECT * FROM products WHERE category = ? ORDER BY item_name LIMIT ?", (category, limit))
    else:
        cursor.execute("SELECT * FROM products ORDER BY item_name LIMIT ?", (limit,))
    
    rows = cursor.fetchall()
    conn.close()
    
    return [ProductInfo(
        id=row['item_id'],
        name=row['item_name'],
        category=row['category'],
        price=row['unit_price'],
        image_url=row['image_url'] if row['image_url'] else f"/static/images/products/{row['item_id']}.svg",
        rating=row['rating'] if 'rating' in row.keys() else 4.0,
        review_count=row['review_count'] if 'review_count' in row.keys() else 0,
        avg_rating=row['rating'] if 'rating' in row.keys() else 4.0
    ) for row in rows]

@app.get("/api/categories")
def get_categories():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT DISTINCT category FROM products ORDER BY category")
    categories = [row['category'] for row in cursor.fetchall()]
    conn.close()
    return {"categories": categories}

@app.get("/api/association-rules", response_model=List[AssociationRule])
def get_association_rules(antecedent: Optional[str] = None, min_confidence: float = 0.2, limit: int = 50):
    conn = get_db()
    cursor = conn.cursor()
    
    if antecedent:
        cursor.execute("""
            SELECT antecedent, consequent, support, confidence, lift 
            FROM association_rules 
            WHERE antecedent = ? AND confidence >= ?
            ORDER BY confidence DESC, lift DESC
            LIMIT ?
        """, (antecedent, min_confidence, limit))
    else:
        cursor.execute("""
            SELECT antecedent, consequent, support, confidence, lift 
            FROM association_rules 
            WHERE confidence >= ?
            ORDER BY confidence DESC, lift DESC
            LIMIT ?
        """, (min_confidence, limit))
    
    rows = cursor.fetchall()
    conn.close()
    
    return [AssociationRule(
        antecedent=[row['antecedent']],
        consequent=[row['consequent']],
        support=row['support'],
        confidence=row['confidence'],
        lift=row['lift']
    ) for row in rows]

@app.post("/api/basket-completion", response_model=BasketCompletion)
def basket_completion(items: List[str] = Body(...)):
    conn = get_db()
    cursor = conn.cursor()

    rules_used = []
    recommended_names = set()

    for item in items:
        cursor.execute("""
            SELECT antecedent, consequent, support, confidence, lift
            FROM association_rules
            WHERE antecedent = ?
            ORDER BY confidence DESC, lift DESC
            LIMIT 10
        """, (item,))

        for row in cursor.fetchall():
            if row['consequent'] not in items and row['consequent'] not in recommended_names:
                recommended_names.add(row['consequent'])
                rules_used.append({
                    "antecedent": row['antecedent'],
                    "consequent": row['consequent'],
                    "confidence": row['confidence'],
                    "lift": row['lift']
                })

    current_items_info = []
    for name in items:
        info = get_product_info(name, conn)
        if info:
            rec = ProductInfo(**info)
            rec.avg_rating = info.get('avg_rating', 4.0)
            current_items_info.append(rec)

    recommended_items = []
    for name in list(recommended_names)[:10]:
        info = get_product_info(name, conn)
        if info:
            rec = ProductInfo(**info)
            rec.avg_rating = info.get('avg_rating', 4.0)
            recommended_items.append(rec)

    conn.close()

    return BasketCompletion(
        current_items=current_items_info,
        recommended_items=recommended_items,
        rules_used=rules_used[:10]
    )

@app.get("/api/next-item", response_model=NextItemPrediction)
@app.post("/api/next-item", response_model=NextItemPrediction)
def predict_next_item(user_id: Optional[str] = None, items: Optional[List[str]] = None):
    conn = get_db()
    cursor = conn.cursor()

    candidate_items = items or []
    predicted_items = []

    if user_id:
        cursor.execute("""
            SELECT item_name, interaction_count
            FROM user_item_interactions
            WHERE user_id = ?
            ORDER BY interaction_count DESC
            LIMIT 20
        """, (user_id,))

        for row in cursor.fetchall():
            if row['item_name'] not in candidate_items:
                candidate_items.append(row['item_name'])

    if items:
        for item in items:
            cursor.execute("""
                SELECT consequent, confidence, lift
                FROM association_rules
                WHERE antecedent = ?
                ORDER BY confidence DESC, lift DESC
                LIMIT 5
            """, (item,))

            for row in cursor.fetchall():
                if row['consequent'] not in candidate_items and row['consequent'] not in predicted_items:
                    predicted_items.append(row['consequent'])

    if not predicted_items:
        cursor.execute("SELECT item_name FROM products ORDER BY RANDOM() LIMIT 10")
        for row in cursor.fetchall():
            if row['item_name'] not in candidate_items:
                predicted_items.append(row['item_name'])

    result = []
    for item_name in predicted_items[:10]:
        info = get_product_info(item_name, conn)
        if info:
            result.append(ProductInfo(**info))

    conn.close()

    return NextItemPrediction(
        current_items=candidate_items[:10],
        predicted_next_items=result,
        model_type="association_rules" if items else "collaborative_filtering"
    )

@app.post("/api/cart-recommendations")
def cart_recommendations(items: List[str] = Body(...)):
    conn = get_db()
    cursor = conn.cursor()

    recommended_names = set()
    rules_used = []

    for item in items:
        cursor.execute("""
            SELECT consequent, confidence, lift
            FROM association_rules
            WHERE antecedent = ?
            ORDER BY confidence DESC, lift DESC
            LIMIT 5
        """, (item,))

        for row in cursor.fetchall():
            if row['consequent'] not in items and row['consequent'] not in recommended_names:
                recommended_names.add(row['consequent'])
                rules_used.append({
                    "antecedent": row['consequent'],
                    "confidence": row['confidence'],
                    "lift": row['lift']
                })

    if len(recommended_names) < 6:
        cursor.execute("""
            SELECT antecedent, confidence, lift
            FROM association_rules
            WHERE consequent IN ({})
            ORDER BY confidence DESC, lift DESC
            LIMIT 10
        """.format(','.join('?' * len(items))), items)

        for row in cursor.fetchall():
            if row['antecedent'] not in items and row['antecedent'] not in recommended_names:
                recommended_names.add(row['antecedent'])

    recommended_items = []
    for name in list(recommended_names)[:8]:
        info = get_product_info(name, conn)
        if info:
            recommended_items.append(info)

    conn.close()

    return {
        "cart_items": items,
        "recommended_items": recommended_items,
        "rules_used": rules_used[:8],
        "model_type": "ANN_Association_Rules"
    }

@app.post("/api/gnn-recommendations")
def gnn_recommendations(items: List[str] = Body(...)):
    """GNN-based recommendations using graph neural networks"""
    init_gnn()
    # Get product name to ID mapping
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT item_id, item_name FROM products")
    name_to_id = {row['item_name']: row['item_id'] for row in cursor.fetchall()}
    id_to_name = {v: k for k, v in name_to_id.items()}

    # Get GNN recommendations (returns product names with similarity scores)
    gnn_results = gnn_model.get_recommendations_for_basket(items, top_k=6)

    recommended_items = []
    for product_name, score in gnn_results:
        info = get_product_info(product_name, conn)
        if info:
            info['gnn_score'] = round(score, 4)
            recommended_items.append(info)

    conn.close()

    return {
        "cart_items": items,
        "recommended_items": recommended_items,
        "model_type": "GNN_GraphSAGE"
    }

@app.get("/api/performance-metrics")
def performance_metrics():
    """Compare performance of Association Rules vs GNN"""
    import time
    init_gnn()

    conn = get_db()
    cursor = conn.cursor()

    # Get all transactions for testing
    cursor.execute("SELECT transaction_id, item_name FROM transaction_items ORDER BY transaction_id")
    rows = cursor.fetchall()
    transactions = defaultdict(list)
    for txn_id, item_name in rows:
        transactions[txn_id].append(item_name)
    transaction_list = [items for items in transactions.values() if len(items) >= 4]

    # Get product categories
    cursor.execute("SELECT item_name, category FROM products")
    product_categories = {row['item_name']: row['category'] for row in cursor.fetchall()}
    conn.close()

    # Use subset for testing
    test_data = transaction_list[:1000]

    # Association Rules recommendation function
    def ar_recommend(input_items, top_k=5):
        conn = get_db()
        cursor = conn.cursor()
        recommended = set()
        for item in input_items:
            cursor.execute("""
                SELECT consequent FROM association_rules
                WHERE antecedent = ? ORDER BY confidence DESC LIMIT 5
            """, (item,))
            for row in cursor.fetchall():
                if row['consequent'] not in input_items:
                    recommended.add(row['consequent'])
        conn.close()
        return [(name, 1.0) for name in list(recommended)[:top_k]]

    # GNN recommendation function
    def gnn_recommend(input_items, top_k=5):
        return gnn_model.get_recommendations_for_basket(input_items, top_k=top_k)

    # Evaluate both models
    metrics = PerformanceMetrics()

    # Measure latency
    start = time.time()
    ar_results = metrics.evaluate_model(test_data, ar_recommend, product_categories, k=5)
    ar_latency = (time.time() - start) * 1000

    start = time.time()
    gnn_results = metrics.evaluate_model(test_data, gnn_recommend, product_categories, k=5)
    gnn_latency = (time.time() - start) * 1000

    return {
        "association_rules": {
            "precision_at_5": round(ar_results['precision_at_k'], 4),
            "recall_at_5": round(ar_results['recall_at_k'], 4),
            "hit_rate": round(ar_results['hit_rate'], 4),
            "diversity": round(ar_results['diversity'], 4),
            "coverage": round(ar_results['coverage'], 4),
            "latency_ms": round(ar_latency, 2),
            "test_cases": ar_results['num_test_cases']
        },
        "gnn": {
            "precision_at_5": round(gnn_results['precision_at_k'], 4),
            "recall_at_5": round(gnn_results['recall_at_k'], 4),
            "hit_rate": round(gnn_results['hit_rate'], 4),
            "diversity": round(gnn_results['diversity'], 4),
            "coverage": round(gnn_results['coverage'], 4),
            "latency_ms": round(gnn_latency, 2),
            "test_cases": gnn_results['num_test_cases']
        },
        "winner": "GNN" if (gnn_results['precision_at_k'] + gnn_results['recall_at_k']) > (ar_results['precision_at_k'] + ar_results['recall_at_k']) else "Association Rules",
        "comparison": {
            "better_precision": "GNN" if gnn_results['precision_at_k'] > ar_results['precision_at_k'] else "AR",
            "better_recall": "GNN" if gnn_results['recall_at_k'] > ar_results['recall_at_k'] else "AR",
            "better_diversity": "GNN" if gnn_results['diversity'] > ar_results['diversity'] else "AR",
            "faster": "GNN" if gnn_latency < ar_latency else "AR"
        }
    }

@app.get("/api/recommendations/{user_id}", response_model=List[ProductInfo])
def get_recommendations(user_id: str, limit: int = 10):
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT ti.item_name, COUNT(*) as freq 
        FROM transactions t
        JOIN transaction_items ti ON t.transaction_id = ti.transaction_id
        WHERE t.user_id = ?
        GROUP BY ti.item_name
        ORDER BY freq DESC
        LIMIT 5
    """, (user_id,))
    
    recent_items = [row['item_name'] for row in cursor.fetchall()]
    
    recommended = []
    for item in recent_items:
        cursor.execute("""
            SELECT consequent, confidence 
            FROM association_rules 
            WHERE antecedent = ? 
            ORDER BY confidence DESC
            LIMIT 2
        """, (item,))
        
        for row in cursor.fetchall():
            if row['consequent'] not in [r.name for r in recommended]:
                info = get_product_info(row['consequent'], conn)
                if info:
                    rec = ProductInfo(**info)
                    rec.avg_rating = info.get('avg_rating', 4.0)
                    recommended.append(rec)
                    break
    
    if len(recommended) < limit:
        cursor.execute("""
            SELECT item_name, interaction_count 
            FROM user_item_interactions 
            WHERE user_id != ? 
            GROUP BY item_name 
            ORDER BY SUM(interaction_count) DESC 
            LIMIT 20
        """, (user_id,))
        
        for row in cursor.fetchall():
            item_name = row['item_name']
            if item_name not in [r.name for r in recommended]:
                info = get_product_info(item_name, conn)
                if info:
                    rec = ProductInfo(**info)
                    rec.avg_rating = info.get('avg_rating', 4.0)
                    recommended.append(rec)
                    if len(recommended) >= limit:
                        break
    
    conn.close()
    return recommended[:limit]

@app.get("/api/coupons", response_model=CouponRecommendation)
@app.post("/api/coupons", response_model=CouponRecommendation)
def get_coupons(user_id: Optional[str] = None, items: Optional[List[str]] = None, total_amount: float = 0):
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM coupons ORDER BY coupon_code")
    rows = cursor.fetchall()
    
    available_coupons = []
    for row in rows:
        if row['coupon_code'] == 'NO_COUPON':
            continue
        
        eligible = True
        if row['coupon_type'] == 'percentage' and total_amount < 50:
            eligible = False
        elif row['coupon_type'] == 'percentage' and row['discount_value'] == 20 and total_amount < 100:
            eligible = False
        
        if eligible:
            available_coupons.append({
                "code": row['coupon_code'],
                "type": row['coupon_type'],
                "discount_value": row['discount_value'],
                "description": row['description'],
                "estimated_savings": (
                    total_amount * row['discount_value'] / 100 if row['coupon_type'] == 'percentage'
                    else min(row['discount_value'], total_amount)
                )
            })
    
    available_coupons.sort(key=lambda x: x['estimated_savings'], reverse=True)
    
    conn.close()
    
    return CouponRecommendation(
        user_id=user_id or "anonymous",
        basket_items=items or [],
        total_amount=total_amount,
        available_coupons=available_coupons[:5]
    )

@app.get("/api/dashboard/stats")
def get_dashboard_stats():
    conn = get_db()
    cursor = conn.cursor()
    
    stats = {}
    
    cursor.execute("SELECT COUNT(*) as count FROM users")
    stats['total_users'] = cursor.fetchone()['count']
    
    cursor.execute("SELECT COUNT(*) as count FROM products")
    stats['total_products'] = cursor.fetchone()['count']
    
    cursor.execute("SELECT COUNT(*) as count FROM transactions")
    stats['total_transactions'] = cursor.fetchone()['count']
    
    cursor.execute("SELECT COUNT(*) as count FROM association_rules")
    stats['total_rules'] = cursor.fetchone()['count']
    
    cursor.execute("SELECT AVG(final_amount) as avg FROM transactions")
    stats['avg_basket_value'] = round(cursor.fetchone()['avg'], 2)
    
    cursor.execute("""
        SELECT category, COUNT(*) as count 
        FROM products 
        GROUP BY category 
        ORDER BY count DESC
    """)
    stats['products_by_category'] = [
        {"category": row['category'], "count": row['count']} 
        for row in cursor.fetchall()
    ]
    
    cursor.execute("""
        SELECT date(date, 'weekday 0', '+1 day') as week, 
               COUNT(*) as txns, SUM(final_amount) as revenue
        FROM transactions 
        GROUP BY week
        ORDER BY week DESC
        LIMIT 8
    """)
    stats['weekly_sales'] = [
        {"week": row['week'], "txns": row['txns'], "revenue": round(row['revenue'], 2)}
        for row in cursor.fetchall()
    ]
    
    cursor.execute("""
        SELECT coupon_code, COUNT(*) as usage_count, AVG(discount_amount) as avg_discount
        FROM transactions 
        WHERE coupon_code != 'NO_COUPON'
        GROUP BY coupon_code
        ORDER BY usage_count DESC
    """)
    stats['coupon_usage'] = [
        {
            "coupon_code": row['coupon_code'],
            "usage_count": row['usage_count'],
            "avg_discount": round(row['avg_discount'], 2)
        }
        for row in cursor.fetchall()
    ]
    
    conn.close()
    return stats

class CheckoutRequest(BaseModel):
    user_id: Optional[Union[str, int]] = None
    payment_method: str = "upi"
    card_number: Optional[str] = None
    card_expiry: Optional[str] = None
    card_cvc: Optional[str] = None
    items: Optional[List[str]] = None
    coupon_code: Optional[str] = None
    total_amount: float = 0

@app.post("/api/checkout")
def checkout(request: CheckoutRequest):
    conn = get_db()
    cursor = conn.cursor()

    import time
    transaction_id = "TXN" + str(int(time.time()))

    cursor.execute("""
        INSERT INTO transactions (
            transaction_id, user_id, date, hour, is_weekend,
            payment_type, total_amount, coupon_code, discount_amount, final_amount
        ) VALUES (?, ?, date('now'), strftime('%H', 'now'), 0, ?, ?, ?, 0, ?)
    """, (
        transaction_id,
        str(request.user_id) if request.user_id else "anonymous",
        request.payment_method,
        request.total_amount,
        request.coupon_code or "NO_COUPON",
        request.total_amount
    ))
    conn.commit()
    conn.close()

    return {
        "status": "success",
        "order_id": transaction_id,
        "transaction_id": transaction_id,
        "message": "Payment processed successfully",
        "payment_method": request.payment_method
    }

@app.get("/", response_class=HTMLResponse)
def serve_frontend():
    with open(os.path.join(STATIC_DIR, "index.html"), "r") as f:
        return HTMLResponse(content=f.read())

@app.get("/health")
def health_check():
    return {"status": "healthy", "database": os.path.exists(DB_FILE)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
