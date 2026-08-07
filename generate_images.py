#!/usr/bin/env python3
import os
import sqlite3
import random

os.chdir(r'C:\Users\lokes\Downloads\projects\project 1\mart_system')

conn = sqlite3.connect('supermarket.db')
cursor = conn.cursor()
cursor.execute('SELECT item_id, item_name, category, unit_price FROM products')
products = cursor.fetchall()
conn.close()

os.makedirs('static/images/products', exist_ok=True)

for item_id, name, category, price in products:
    safe_name = name.replace('"', '\\"').replace("'", "\\'")[:25]
    svg = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="150" viewBox="0 0 200 150">'
    svg += '<rect width="200" height="150" fill="#f0f2f5"/>'
    svg += '<rect x="50" y="25" width="100" height="80" rx="10" fill="#e0e0e0"/>'
    svg += '<text x="100" y="75" text-anchor="middle" font-family="Arial" font-size="11" fill="#666" dominant-baseline="middle">' + safe_name + '</text>'
    svg += '<text x="100" y="95" text-anchor="middle" font-family="Arial" font-size="10" fill="#999">$' + str(price) + '</text>'
    svg += '<text x="100" y="120" text-anchor="middle" font-family="Arial" font-size="8" fill="#aaa">' + category + '</text>'
    svg += '</svg>'
    with open('static/images/products/' + item_id + '.svg', 'w') as f:
        f.write(svg)

print('Generated ' + str(len(products)) + ' SVG product images')

conn = sqlite3.connect('supermarket.db')
cursor = conn.cursor()
try:
    cursor.execute('ALTER TABLE products ADD COLUMN rating REAL DEFAULT 4.0')
    cursor.execute('ALTER TABLE products ADD COLUMN review_count INTEGER DEFAULT 0')
except:
    pass

random.seed(42)
for item_id, name, category, price in products:
    base_rating = 3.5 + (price / 500.0) * 1.5
    rating = round(min(5.0, max(3.0, base_rating + random.uniform(-0.5, 0.5))), 1)
    reviews = random.randint(10, 500)
    cursor.execute('UPDATE products SET rating = ?, review_count = ? WHERE item_id = ?', (rating, reviews, item_id))

conn.commit()
conn.close()
print('Added synthetic ratings to products')