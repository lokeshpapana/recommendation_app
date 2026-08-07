import urllib.request, json
from urllib.error import HTTPError

base = 'http://localhost:8001'

# Test cart recommendations
data = json.dumps(["Apple Large", "Sugar Premium"]).encode()
try:
    req = urllib.request.Request(f'{base}/api/cart-recommendations', data=data, headers={'Content-Type': 'application/json'})
    r = urllib.request.urlopen(req)
    result = json.loads(r.read())
    print(f'Cart recommendations: {len(result["recommended_items"])} items')
    for item in result['recommended_items'][:3]:
        print(f'  - {item["name"]} ({item["category"]})')
except HTTPError as e:
    print(f'Error: {e.code} {e.read().decode()[:200]}')

# Test checkout
data2 = json.dumps({'user_id': 1, 'payment_method': 'upi', 'total_amount': 500}).encode()
try:
    req = urllib.request.Request(f'{base}/api/checkout', data=data2, headers={'Content-Type': 'application/json'})
    r = urllib.request.urlopen(req)
    result = json.loads(r.read())
    print(f'Checkout: status={result["status"]}, order_id={result["order_id"]}')
except HTTPError as e:
    print(f'Checkout error: {e.code} {e.read().decode()[:200]}')
