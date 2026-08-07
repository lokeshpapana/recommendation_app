import urllib.request, json
base = 'https://recommendation-app-ea6b.onrender.com'

r = urllib.request.urlopen(base + '/health')
print('Health:', json.loads(r.read()))

r = urllib.request.urlopen(base + '/api/products?limit=3')
d = json.loads(r.read())
print(f'Products: {len(d)} items')
print(f'First: {d[0]["name"]}')

r = urllib.request.urlopen(base + '/api/categories')
d = json.loads(r.read())
print(f'Categories: {len(d["categories"])}')

data = json.dumps(['Apple Premium', 'Milk Premium']).encode()
req = urllib.request.Request(base + '/api/cart-recommendations', data=data, headers={'Content-Type': 'application/json'})
r = urllib.request.urlopen(req)
d = json.loads(r.read())
print(f'Cart recommendations: {len(d["recommended_items"])} items')
