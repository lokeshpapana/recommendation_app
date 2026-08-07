#!/usr/bin/env python3

import pandas as pd
import sqlite3
from collections import defaultdict
import os

# Get the directory where this script is located
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_FILE = os.path.join(SCRIPT_DIR, "..", "data", "supermarket_100k_200items_FIXED_100k.csv")

# Load CSV data
df = pd.read_csv(DATA_FILE)
print(f'Loaded {len(df)} rows from CSV')

# Initialize SQLite database
conn = sqlite3.connect('supermarket.db')
cursor = conn.cursor()

# Create tables
cursor.execute('''
    CREATE TABLE products (
        item_id TEXT PRIMARY KEY,
        item_name TEXT UNIQUE,
        category TEXT,
        unit_price REAL
    )
''')

cursor.execute('''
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
        final_amount REAL
    )
''')

cursor.execute('''
    CREATE TABLE transaction_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        transaction_id TEXT,
        item_id TEXT,
        item_name TEXT,
        quantity INTEGER,
        unit_price REAL,
        amount REAL
    )
''')

cursor.execute('''
    CREATE TABLE users (
        user_id TEXT PRIMARY KEY,
        age INTEGER,
        gender TEXT,
        city TEXT,
        membership_type TEXT
    )
''')

cursor.execute('''
    CREATE TABLE coupons (
        coupon_code TEXT PRIMARY KEY,
        coupon_type TEXT,
        discount_value REAL,
        description TEXT
    )
''')

cursor.execute('''
    CREATE TABLE user_item_interactions (
        user_id TEXT,
        item_name TEXT,
        interaction_count INTEGER,
        PRIMARY KEY (user_id, item_name)
    )
''')

cursor.execute('''
    CREATE TABLE association_rules (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        antecedent TEXT,
        consequent TEXT,
        support REAL,
        confidence REAL,
        lift REAL
    )
''')

conn.commit()

# Load products
products_df = df.drop_duplicates(subset=['item_id']).reset_index(drop=True)
products_df = products_df[['item_id', 'item_name', 'category', 'unit_price']]
products_df.to_sql('products', conn, if_exists='append', index=False)

# Load transactions
txn_cols = ['transaction_id', 'user_id', 'date', 'hour', 'is_weekend', 
            'payment_type', 'coupon_code', 'discount_amount', 'final_amount']
transactions_df = df[txn_cols].drop_duplicates(subset=['transaction_id']).copy()
total_by_txn = df.groupby('transaction_id')['amount'].sum().reset_index()
transactions_df = transactions_df.merge(total_by_txn, on='transaction_id')
transactions_df = transactions_df.rename(columns={'amount': 'total_amount'})
transactions_df['hour'] = transactions_df['hour'].astype(int)
transactions_df['is_weekend'] = transactions_df['is_weekend'].astype(int)
transactions_df.to_sql('transactions', conn, if_exists='append', index=False)

# Load transaction items
tx_items_df = df[['transaction_id', 'item_id', 'item_name', 'quantity', 'unit_price', 'amount']].copy()
tx_items_df['quantity'] = tx_items_df['quantity'].astype(int)
tx_items_df.to_sql('transaction_items', conn, if_exists='append', index=False)

# Load users
users_df = df.groupby('user_id').agg(
    age=('user_id', 'count'),
    gender=('payment_type', lambda x: 'Unknown'),
    city=('store_id', str),
    membership_type=('day_of_week', lambda x: 'Regular')
).reset_index()
users_df.columns = ['user_id', 'age', 'gender', 'city', 'membership_type']
users_df['age'] = users_df['age'].astype(int)
users_df.to_sql('users', conn, if_exists='append', index=False)

# Load coupons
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

# Load user interactions
user_item_df = df.groupby(['user_id', 'item_name']).agg(
    interaction_count=('quantity', 'sum')
).reset_index()
user_item_df.columns = ['user_id', 'item_name', 'interaction_count']
user_item_df['interaction_count'] = user_item_df['interaction_count'].astype(int)
user_item_df.to_sql('user_item_interactions', conn, if_exists='append', index=False)

conn.commit()
conn.close()

print('Data loaded successfully:')
print(f'  - Products: {products_df["item_id"].nunique()}')
print(f'  - Transactions: {transactions_df["transaction_id"].nunique()}')
print(f'  - Users: {users_df["user_id"].nunique()}')
print(f'  - Coupons: {coupons_df.shape[0]}')

# Mine association rules
conn = sqlite3.connect('supermarket.db')
cursor = conn.cursor()

cursor.execute('SELECT transaction_id, item_name FROM transaction_items ORDER BY transaction_id, item_id')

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
    if len(frequent_in_basket) >= 2:
        items_list = list(frequent_in_basket)
        for i in range(len(items_list)):
            for j in range(i + 1, len(items_list)):
                item1, item2 = items_list[i], items_list[j]
                pair_counts[tuple(sorted([item1, item2]))] += 1

conn = sqlite3.connect('supermarket.db')
cursor = conn.cursor()

for (item1, item2), count in pair_counts.items():
    support = count / n_baskets
    
    if item_counts[item1] > 0:
        confidence = count / item_counts[item1]
        lift = confidence / (item_counts[item2] / n_baskets)
        if confidence >= min_confidence and lift >= min_lift:
            cursor.execute('INSERT OR REPLACE INTO association_rules (antecedent, consequent, support, confidence, lift) VALUES (?, ?, ?, ?, ?)', (item1, item2, support, confidence, lift))
    
    if item_counts[item2] > 0:
        confidence2 = count / item_counts[item2]
        lift2 = confidence2 / (item_counts[item1] / n_baskets)
        if confidence2 >= min_confidence and lift2 >= min_lift:
            cursor.execute('INSERT OR REPLACE INTO association_rules (antecedent, consequent, support, confidence, lift) VALUES (?, ?, ?, ?, ?)', (item2, item1, support, confidence2, lift2))

conn.commit()
conn.close()

print(f'Association rules mined: {len(pair_counts)}')
print('All initialization complete!')
