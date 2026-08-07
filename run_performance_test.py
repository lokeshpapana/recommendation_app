import urllib.request, json, time

base = 'http://localhost:8001'

# Wait for server to be ready
for i in range(10):
    try:
        r = urllib.request.urlopen(base + '/health', timeout=2)
        print('Server ready:', json.loads(r.read()))
        break
    except:
        time.sleep(2)

# Test GNN recommendations
print('\n=== GNN Recommendations ===')
data = json.dumps(['Apple Premium', 'Milk Premium']).encode()
req = urllib.request.Request(base + '/api/gnn-recommendations', data=data, headers={'Content-Type': 'application/json'})
try:
    r = urllib.request.urlopen(req, timeout=30)
    d = json.loads(r.read())
    print(f'Model: {d["model_type"]}')
    print(f'Recommendations: {len(d["recommended_items"])}')
    for item in d['recommended_items']:
        print(f'  - {item["name"]} (score: {item.get("gnn_score", "N/A")})')
except Exception as e:
    print(f'Error: {e}')

# Test Association Rules recommendations
print('\n=== Association Rules Recommendations ===')
req = urllib.request.Request(base + '/api/cart-recommendations', data=data, headers={'Content-Type': 'application/json'})
try:
    r = urllib.request.urlopen(req, timeout=30)
    d = json.loads(r.read())
    print(f'Model: {d["model_type"]}')
    print(f'Recommendations: {len(d["recommended_items"])}')
    for item in d['recommended_items']:
        print(f'  - {item["name"]} ({item["category"]})')
except Exception as e:
    print(f'Error: {e}')

# Performance Metrics
print('\n=== Performance Metrics ===')
try:
    r = urllib.request.urlopen(base + '/api/performance-metrics', timeout=60)
    d = json.loads(r.read())
    ar = d['association_rules']
    gnn = d['gnn']
    print(f'{"Metric":<20} {"Association Rules":<20} {"GNN":<20} {"Winner"}')
    print('-' * 70)
    print(f'{"Precision@5":<20} {ar["precision_at_5"]:.4f}{"":<14} {gnn["precision_at_5"]:.4f}{"":<14} {"GNN" if gnn["precision_at_5"] > ar["precision_at_5"] else "AR"}')
    print(f'{"Recall@5":<20} {ar["recall_at_5"]:.4f}{"":<14} {gnn["recall_at_5"]:.4f}{"":<14} {"GNN" if gnn["recall_at_5"] > ar["recall_at_5"] else "AR"}')
    print(f'{"Hit Rate":<20} {ar["hit_rate"]:.4f}{"":<14} {gnn["hit_rate"]:.4f}{"":<14} {"GNN" if gnn["hit_rate"] > ar["hit_rate"] else "AR"}')
    print(f'{"Diversity":<20} {ar["diversity"]:.4f}{"":<14} {gnn["diversity"]:.4f}{"":<14} {"GNN" if gnn["diversity"] > ar["diversity"] else "AR"}')
    print(f'{"Coverage":<20} {ar["coverage"]:.4f}{"":<14} {gnn["coverage"]:.4f}{"":<14} {"GNN" if gnn["coverage"] > ar["coverage"] else "AR"}')
    print(f'{"Latency (ms)":<20} {ar["latency_ms"]:.2f}{"":<13} {gnn["latency_ms"]:.2f}{"":<13} {"GNN" if gnn["latency_ms"] < ar["latency_ms"] else "AR"}')
    print(f'\nOverall Winner: {d["winner"]}')
except Exception as e:
    print(f'Error: {e}')
