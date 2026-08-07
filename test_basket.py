import urllib.request, json
from urllib.error import HTTPError

base = 'http://localhost:8001'

# Test basket-completion with error details
data = json.dumps(['Sugar Premium', 'Dal Large']).encode()
req = urllib.request.Request(f'{base}/api/basket-completion', data=data, headers={'Content-Type': 'application/json'})
try:
    r = urllib.request.urlopen(req)
    bc = json.loads(r.read())
    print(f'Basket-completion: {len(bc["recommended_items"])} recommended, {len(bc["current_items"])} current')
    for item in bc['recommended_items'][:3]:
        print(f'  Rec: {item["id"]}: {item["name"]}')
except HTTPError as e:
    body = e.read().decode()
    print(f'Error {e.code}: {body}')
