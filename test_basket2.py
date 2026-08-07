import urllib.request, json
from urllib.error import HTTPError

base = 'http://localhost:8001'

# Test basket-completion with wrapped object
print("Testing with {items: [...]}...")
data = json.dumps({'items': ['Sugar Premium', 'Dal Large']}).encode()
req = urllib.request.Request(f'{base}/api/basket-completion', data=data, headers={'Content-Type': 'application/json'})
try:
    r = urllib.request.urlopen(req)
    bc = json.loads(r.read())
    print(f'  OK: {len(bc["recommended_items"])} recommended')
except HTTPError as e:
    body = e.read().decode()
    print(f'  Error {e.code}: {body}')

# Test basket-completion with raw array
print("Testing with raw array [...]")
data = json.dumps(['Sugar Premium', 'Dal Large']).encode()
req = urllib.request.Request(f'{base}/api/basket-completion', data=data, headers={'Content-Type': 'application/json'})
try:
    r = urllib.request.urlopen(req)
    bc = json.loads(r.read())
    print(f'  OK: {len(bc["recommended_items"])} recommended')
except HTTPError as e:
    body = e.read().decode()
    print(f'  Error {e.code}: {body}')
