"""
Startup script for the Supermarket Recommendation System
"""
import subprocess
import sys
import os
import time

BACKEND_SCRIPT = os.path.join(os.path.dirname(__file__), "supermarket_backend.py")

def main():
    print("=" * 60)
    print("Supermarket Recommendation System")
    print("=" * 60)
    print()
    print("Starting FastAPI backend server...")
    print("Server will be available at: http://localhost:8001")
    print()
    print("Endpoints:")
    print("  - /api/products         - List all products")
    print("  - /api/categories       - List product categories")
    print("  - /api/association-rules - Get association rules")
    print("  - /api/basket-completion - Complete a basket")
    print("  - /api/next-item        - Predict next item")
    print("  - /api/recommendations/{user_id} - Get user recommendations")
    print("  - /api/coupons          - Find available coupons")
    print("  - /api/dashboard/stats  - Dashboard statistics")
    print("  - /health              - Health check")
    print()
    
    subprocess.run([sys.executable, "-m", "uvicorn", 
                    "supermarket_backend:app",
                    "--host", "0.0.0.0",
                    "--port", "8001",
                    "--reload"])

if __name__ == "__main__":
    main()
