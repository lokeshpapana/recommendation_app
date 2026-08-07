import urllib.request, json
from urllib.parse import quote

base = 'http://localhost:8001'

# Test 1: Products
r = urllib.request.urlopen(f'{base}/api/products?limit=5')
products = json.loads(r.read())
print(f'Products: {len(products)} returned')
for p in products[:2]:
    print(f'  - {p["id"]}: {p["name"]} | rating={p.get("rating")} | avg_rating={p.get("avg_rating")} | img={p["image_url"]}')

# Test 2: Categories
r = urllib.request.urlopen(f'{base}/api/categories')
cats = json.loads(r.read())
print(f'Categories: {cats["categories"][:3]}...')

# Test 3: Recommendations
r = urllib.request.urlopen(f'{base}/api/recommendations/USER_100?limit=3')
recs = json.loads(r.read())
print(f'Recommendations: {len(recs)} returned')
for rec in recs[:2]:
    print(f'  - {rec["id"]}: {rec["name"]} | rating={rec.get("rating")} | avg_rating={rec.get("avg_rating")} | img={rec["image_url"]}')

# Test 4: Next item (GET) - URL encoded
items_param = quote('Sugar Premium,Dal Large')
r = urllib.request.urlopen(f'{base}/api/next-item?items={items_param}')
ni = json.loads(r.read())
print(f'Next-item: current_items={ni["current_items"]}, predicted={len(ni["predicted_next_items"])}')

# Test 5: Coupons (GET)
r = urllib.request.urlopen(f'{base}/api/coupons?total_amount=500')
cp = json.loads(r.read())
print(f'Coupons: {len(cp["available_coupons"])} returned')
for c in cp["available_coupons"][:2]:
    print(f'  - {c["code"]}: {c["type"]} {c["discount_value"]}')

# Test 6: Checkout
data = json.dumps({'user_id': 'USER_100', 'payment_method': 'test_card'}).encode()
req = urllib.request.Request(f'{base}/api/checkout', data=data, headers={'Content-Type': 'application/json'})
r = urllib.request.urlopen(req)
co = json.loads(r.read())
print(f'Checkout: status={co["status"]}, order_id={co["order_id"]}')

# Test 7: Basket completion
data = json.dumps(['Sugar Premium', 'Dal Large']).encode()
req = urllib.request.Request(f'{base}/api/basket-completion', data=data, headers={'Content-Type': 'application/json'})
r = urllib.request.urlopen(req)
bc = json.loads(r.read())
print(f'Basket-completion: {len(bc["recommended_items"])} items')

print('\nAll API tests passed!')
