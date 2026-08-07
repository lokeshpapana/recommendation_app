#!/usr/bin/env python3
"""
Simple script to initialize the supermarket recommendation system
"""

import os
import sqlite3
import pandas as pd
from collections import defaultdict

def main():
    print("=== Supermarket Recommendation System Initialization ===")
    
    # Check current directory
    print(f"Working directory: {os.getcwd()}")
    
    # List files
    print("\nFiles in current directory:")
    for f in os.listdir('.'):
        if f.endswith('.py'):
            print(f"  - {f}")
    
    # Check if supermarket_backend.py exists
    if not os.path.exists('supermarket_backend.py'):
        print("\n❌ supermarket_backend.py not found!")
        return 1
    
    print("\n✓ supermarket_backend.py exists")
    
    # Remove existing database
    if os.path.exists('supermarket.db'):
        print("\nRemoving existing database...")
        os.remove('supermarket.db')
    
    # Initialize the database using supermarket_backend
    try:
        print("\nInitializing database using supermarket_backend...")
        exec(open('supermarket_backend.py').read())
        print("✅ Database initialization completed!")
        
        # Verify database
        conn = sqlite3.connect('supermarket.db')
        cursor = conn.cursor()
        
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
        tables = cursor.fetchall()
        
        print("\nDatabase tables created:")
        total_rows = 0
        for table in tables:
            cursor.execute(f"SELECT COUNT(*) FROM {table[0]}")
            count = cursor.fetchone()[0]
            total_rows += count
            print(f"  - {table[0]}: {count} rows")
        
        print(f"\nTotal rows across all tables: {total_rows}")
        
        # Check if we have data
        if total_rows > 0:
            print("\n✅ Database is populated with data!")
        else:
            print("\n⚠️  Database is empty - initialization may have failed")
            return 1
        
        conn.close()
        
    except Exception as e:
        print(f"\n❌ Error during initialization: {e}")
        import traceback
        traceback.print_exc()
        return 1
    
    print("\n=== Starting FastAPI Server ===")
    print("Server will start on http://localhost:8002")
    print("\nYou can access the application by opening your web browser and going to:")
    print("  http://localhost:8002")
    print("\nAPI documentation: http://localhost:8002/docs")
    
    # Start the server
    print("\nStarting the server...")
    os.system('python3 -m uvicorn supermarket_backend:app --host 0.0.0.0 --port 8002 --no-reload')

if __name__ == "__main__":
    exit(main())
