#!/usr/bin/env python3
import sqlite3
import urllib.request
import urllib.error

print("=== Checking Database ===")

# Check database
if __name__ == "__main__":
    conn = sqlite3.connect('supermarket.db')
    cursor = conn.cursor()
    
    # Check tables
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
    tables = cursor.fetchall()
    print('Tables in database:')
    for table in tables:
        print(f'  - {table[0]}')
    
    # Check counts
    for table_name in ['products', 'transactions', 'users', 'coupons', 'transaction_items', 'user_item_interactions', 'association_rules']:
        try:
            cursor.execute(f"SELECT COUNT(*) FROM {table_name}")
            count = cursor.fetchone()[0]
            print(f'  {table_name}: {count}')
        except Exception as e:
            print(f'  {table_name}: Error - {e}')
    
    conn.close()
    
    print("\n=== Testing API ===")
    
    # Test the API endpoints
    endpoints = [
        'http://localhost:8002/health',
        'http://localhost:8002/api/categories',
        'http://localhost:8002/api/products?limit=5'
    ]
    
    print('Testing API endpoints...')
    for endpoint in endpoints:
        try:
            response = urllib.request.urlopen(endpoint, timeout=5)
            data = response.read().decode()
            print('Success:', endpoint[:50])
            print('Data preview:', data[:200])
            print()
        except urllib.error.URLError as e:
            print('Failed:', endpoint, '-', str(e))
            print()
