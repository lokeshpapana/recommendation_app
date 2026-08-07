import urllib.request, json
from urllib.error import HTTPError

base = 'http://localhost:8001'

# Test with integer user_id (as frontend sends)
data = json.dumps({'user_id': 1, 'payment_method': 'test_card'}).encode()
try:
    req = urllib.request.Request(f'{base}/api/checkout', data=data, headers={'Content-Type': 'application/json'})
    r = urllib.request.urlopen(req)
    result = json.loads(r.read())
    print(f'With int user_id: status={result["status"]}')
except HTTPError as e:
    print(f'With int user_id: {e.code} {e.read().decode()}')

# Test with undefined user_id (omitted from JSON)
data2 = json.dumps({'payment_method': 'test_card'}).encode()
try:
    req = urllib.request.Request(f'{base}/api/checkout', data=data2, headers={'Content-Type': 'application/json'})
    r = urllib.request.urlopen(req)
    result = json.loads(r.read())
    print(f'Without user_id: status={result["status"]}')
except HTTPError as e:
    print(f'Without user_id: {e.code} {e.read().decode()}')
