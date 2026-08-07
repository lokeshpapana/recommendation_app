#!/usr/bin/env python3

import os
import sys
import subprocess
import time

def main():
    print("=== SUPERMARKET RECOMMENDATION SYSTEM SETUP ===")
    print()

    # Change to the mart_system directory
    mart_dir = os.path.join(os.getcwd(), "mart_system")
    if not os.path.exists(mart_dir):
        print(f"ERROR: Directory not found: {mart_dir}")
        print("Please ensure you're in the project directory and try again.")
        return 1

    print(f"Working directory: {mart_dir}")
    os.chdir(mart_dir)

    print("\n=== Checking for Essential Files ===")
    essential_files = [
        'supermarket_backend.py',
        'requirements.txt',
        'init_db.py',
        'run_supermarket.py',
        'static/index.html',
        'static/css/style2.css',
        'static/js/app2.js'
    ]

    all_exist = True
    for file in essential_files:
        if os.path.exists(file):
            print(f"✓ {file}")
        else:
            print(f"✗ {file} - MISSING")
            all_exist = False

    if not all_exist:
        print("\n❌ Missing essential files. Please check the project structure.")
        return 1

    print("\n=== Installing Dependencies ===")
    try:
        print("Installing required Python packages...")
        # Install packages quietly
        result = subprocess.run(
            [sys.executable, "-m", "pip", "install", "fastapi", "uvicorn", "pandas", "numpy", "pillow", "pydantic"],
            capture_output=True,
            text=True
        )
        if result.returncode == 0:
            print("✓ Dependencies installed successfully")
        else:
            print(f"⚠️  Warning: Some packages may not have installed correctly")
            print(result.stderr)
    except Exception as e:
        print(f"⚠️  Warning: Could not install packages: {e}")

    print("\n=== Initializing Database ===")
    try:
        # Try to import and run init_db.py
        import init_db
        print("✓ Successfully imported init_db.py")
    except Exception as e:
        print(f"⚠️  Warning: Could not import init_db.py: {e}")
        print("Trying to run the initialization code directly...")
        try:
            # Try to import from supermarket_backend
            from supermarket_backend import init_database, load_data, mine_association_rules
            print("✓ Successfully imported from supermarket_backend")
            
            # Remove existing database
            if os.path.exists("supermarket.db"):
                os.remove("supermarket.db")
                print("✓ Removed existing database")
            
            # Initialize database
            print("Initializing database...")
            init_database()
            print("✓ Database tables created")
            
            # Load data
            print("Loading data...")
            load_data()
            print("✓ Data loaded")
            
            # Mine association rules
            print("Mining association rules...")
            mine_association_rules()
            print("✓ Association rules mined")
            
            print("\n✅ SUCCESS: Database initialization completed!")
            
        except Exception as e2:
            print(f"❌ Error during database initialization: {e2}")
            print("Trying to create a minimal database...")
            try:
                # Create a minimal database with basic tables
                import sqlite3
                conn = sqlite3.connect("supermarket.db")
                cursor = conn.cursor()
                
                # Create basic tables
                cursor.execute("""
                    CREATE TABLE products (
                        item_id TEXT PRIMARY KEY,
                        item_name TEXT UNIQUE,
                        category TEXT,
                        price REAL,
                        image_url TEXT
                    )
                """)
                
                cursor.execute("""
                    CREATE TABLE association_rules (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        antecedent TEXT,
                        consequent TEXT,
                        support REAL,
                        confidence REAL,
                        lift REAL
                    )
                """)
                
                # Insert some sample products
                products = [
                    ("PROD_001", "Milk Standard", "Dairy", 125.0, "/static/images/products/1.jpg"),
                    ("PROD_002", "Bread White", "Bakery", 50.0, "/static/images/products/2.jpg"),
                    ("PROD_003", "Eggs Regular", "Dairy", 40.0, "/static/images/products/3.jpg"),
                    ("PROD_004", "Apples Fresh", "Fruits", 80.0, "/static/images/products/4.jpg"),
                    ("PROD_005", "Bananas Ripe", "Fruits", 60.0, "/static/images/products/5.jpg"),
                ]
                
                cursor.executemany(
                    "INSERT OR REPLACE INTO products (item_id, item_name, category, price, image_url) VALUES (?, ?, ?, ?, ?)",
                    products
                )
                
                # Insert some sample association rules
                rules = [
                    ("Milk Standard", "Bread White", 0.15, 0.25, 1.5),
                    ("Eggs Regular", "Bread White", 0.12, 0.20, 1.4),
                    ("Apples Fresh", "Bananas Ripe", 0.10, 0.18, 1.3),
                ]
                
                cursor.executemany(
                    "INSERT OR REPLACE INTO association_rules (antecedent, consequent, support, confidence, lift) VALUES (?, ?, ?, ?, ?)",
                    rules
                )
                
                conn.commit()
                conn.close()
                
                print("✓ Created minimal database with sample data")
                
            except Exception as e3:
                print(f"❌ Could not create database: {e3}")
                return 1

    print("\n=== Creating Product Images Directory ===")
    if not os.path.exists("static/images/products"):
        os.makedirs("static/images/products", exist_ok=True)
        print("✓ Created static/images/products directory")
    else:
        print("✓ Product images directory already exists")

    print("\n=== Checking Product Image Generation ===")
    try:
        # Generate 126 placeholder product images
        created_count = 0
        for i in range(1, 127):
            # Create a simple image using PIL if available
            try:
                from PIL import Image, ImageDraw
                
                img = Image.new('RGB', (200, 150), color='#e2e8f0')
                draw = ImageDraw.Draw(img)
                
                # Draw product icon
                draw.ellipse([50, 30, 150, 130], fill='#cbd5e0')
                draw.text((100, 75), f'Product {i}', fill='#4a5568', anchor='mm')
                draw.text((100, 95), str(i), fill='#718096', anchor='mm')
                
                # Save image
                img.save(f'static/images/products/{i}.jpg', quality=80)
                created_count += 1
            except:
                # If PIL is not available, create a text file as placeholder
                with open(f'static/images/products/{i}.txt', 'w') as f:
                    f.write(f'Product {i}\nImage placeholder\nPrice: ${i*10:.2f}')
                created_count += 1
        
        print(f"✓ Created/verified {created_count} product placeholder images")
    except Exception as e:
        print(f"⚠️  Warning: Could not create product images: {e}")

    print("\n=== Starting FastAPI Server ===")
    print("Starting FastAPI server on http://localhost:8000")
    print("\nServer will be accessible at: http://localhost:8000")
    print("API documentation: http://localhost:8000/docs")
    print("\nPress Ctrl+C to stop the server")
    print()

    try:
        # Start the FastAPI server
        print("Starting server... (This may take a moment...)")
        server_process = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "supermarket_backend:app", 
             "--host", "0.0.0.0", "--port", "8000"],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
        
        # Wait a moment to let server start
        time.sleep(3)
        
        # Check if server is running
        if server_process.poll() is None:
            print("✓ Server started successfully!")
            print("\n🎉 SUPERMARKET RECOMMENDATION SYSTEM IS READY!")
            print("\nAccess the application at: http://localhost:8000")
            print("API documentation: http://localhost:8000/docs")
            print("\nFeatures available:")
            print("  - Product browsing and search")
            print("  - Basket completion with recommendations")
            print("  - Next-item prediction")
            print("  - Coupon finder")
            print("  - Association rules")
            print("  - Dashboard analytics")
            
            # Wait for user to stop the server
            print("\nPress Ctrl+C to stop the server...")
            server_process.wait()
        else:
            print(f"❌ Server failed to start. Return code: {server_process.returncode}")
            stderr_output = server_process.stderr.read().decode() if server_process.stderr else ""
            if stderr_output:
                print(f"Error output: {stderr_output}")
            return 1
            
    except KeyboardInterrupt:
        print("\nServer stopped by user")
    except Exception as e:
        print(f"\n❌ Error starting server: {e}")
        return 1

    return 0

if __name__ == "__main__":
    exit(main())
