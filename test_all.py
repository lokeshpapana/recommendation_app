import urllib.request, json
base = 'http://localhost:8001'

endpoints = ['/health', '/api/products?limit=3', '/api/categories', '/api/coupons?total_amount=500']
for ep in endpoints:
    try:
        r = urllib.request.urlopen(base + ep)
        d = json.loads(r.read())
        if isinstance(d, dict):
            print(f'{ep}: OK - keys={list(d.keys())[:4]}')
        elif isinstance(d, list):
            print(f'{ep}: OK - {len(d)} items')
    except Exception as e:
        print(f'{ep}: ERROR - {e}')

data = json.dumps(['Apple Large', 'Sugar Premium']).encode()
req = urllib.request.Request(f'{base}/api/cart-recommendations', data=data, headers={'Content-Type': 'application/json'})
r = urllib.request.urlopen(req)
d = json.loads(r.read())
print(f'cart-recommendations: {len(d["recommended_items"])} items')

data = json.dumps({'user_id': '1', 'payment_method': 'upi', 'total_amount': 500}).encode()
req = urllib.request.Request(f'{base}/api/checkout', data=data, headers={'Content-Type': 'application/json'})
r = urllib.request.urlopen(req)
d = json.loads(r.read())
print(f'checkout: status={d["status"]}')
