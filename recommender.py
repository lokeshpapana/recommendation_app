import sqlite3
import numpy as np
from scipy.sparse import csr_matrix
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader
import pickle
import os
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'amazon_reviews.db')

class InteractionDataset(Dataset):
    def __init__(self, user_ids, item_ids, ratings):
        self.users = torch.LongTensor(user_ids)
        self.items = torch.LongTensor(item_ids)
        self.ratings = torch.FloatTensor(ratings)
    def __len__(self):
        return len(self.ratings)
    def __getitem__(self, idx):
        return self.users[idx], self.items[idx], self.ratings[idx]

class ANNRecommender(nn.Module):
    def __init__(self, n_users, n_items, embed_dim=64, hidden_dim=128):
        super().__init__()
        self.user_embed = nn.Embedding(n_users, embed_dim)
        self.item_embed = nn.Embedding(n_items, embed_dim)
        self.fc = nn.Sequential(
            nn.Linear(embed_dim * 2, hidden_dim),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(hidden_dim, 64),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(64, 1)
        )
        nn.init.xavier_uniform_(self.user_embed.weight)
        nn.init.xavier_uniform_(self.item_embed.weight)

    def forward(self, u, i):
        return self.fc(torch.cat([self.user_embed(u), self.item_embed(i)], dim=-1)).squeeze(-1)

    def predict_all_items(self, user_idx, n_items):
        with torch.no_grad():
            u = torch.LongTensor([user_idx]).repeat(n_items)
            i = torch.LongTensor(range(n_items))
            return self(u, i).cpu().numpy()

class RecommenderEngine:
    def __init__(self):
        self.conn = sqlite3.connect(DB_PATH, check_same_thread=False)
        self.conn.execute("PRAGMA foreign_keys = ON")
        self.model = None
        self.item_meta = {}
        self.n_items = 0
        self.n_users = 0
        self.user_item_matrix = None
        self._load_metadata()

    def _load_metadata(self):
        cur = self.conn.cursor()
        self.n_users = cur.execute("SELECT COUNT(*) FROM users").fetchone()[0]
        self.n_items = cur.execute("SELECT COUNT(*) FROM products").fetchone()[0]
        print(f"[Recommender] Users: {self.n_users}, Items: {self.n_items}")
        rows = cur.execute("SELECT product_id, title, price, brand, avg_rating FROM products WHERE price IS NOT NULL").fetchall()
        self.item_meta = {r[0]: {'title': r[1], 'price': r[2], 'brand': r[3], 'avg_rating': r[4]} for r in rows}

    def build_user_item_matrix(self):
        cur = self.conn.cursor()
        rows = cur.execute("""
            SELECT o.user_id, oi.product_id, oi.rating 
            FROM order_items oi
            JOIN orders o ON oi.order_id = o.order_id
            WHERE oi.rating IS NOT NULL
        """).fetchall()
        if not rows:
            return None
        users = [r[0] for r in rows]
        items = [r[1] for r in rows]
        ratings = [r[2] for r in rows]
        matrix = csr_matrix((ratings, (users, items)), shape=(self.n_users + 1, self.n_items + 1))
        self.user_item_matrix = matrix
        return matrix

    def train(self, epochs=10, batch_size=512, lr=0.001):
        print("[Recommender] Building user-item matrix...")
        matrix = self.build_user_item_matrix()
        if matrix is None:
            print("[Recommender] No data, using random init")
            self.model = ANNRecommender(self.n_users + 1, self.n_items + 1)
            return
        rows = matrix.nonzero()
        user_ids = rows[0].tolist()
        item_ids = rows[1].tolist()
        ratings = matrix[rows].A1.tolist()
        print(f"[Recommender] Training on {len(user_ids):,} interactions for {epochs} epochs...")
        dataset = InteractionDataset(user_ids, item_ids, ratings)
        loader = DataLoader(dataset, batch_size=batch_size, shuffle=True)
        self.model = ANNRecommender(self.n_users + 1, self.n_items + 1)
        optimizer = optim.Adam(self.model.parameters(), lr=lr, weight_decay=1e-5)
        criterion = nn.MSELoss()
        self.model.train()
        for epoch in range(epochs):
            total_loss = 0
            for u, i, r in loader:
                optimizer.zero_grad()
                pred = self.model(u, i)
                loss = criterion(pred, r)
                loss.backward()
                optimizer.step()
                total_loss += loss.item()
            if (epoch + 1) % max(1, epochs // 5) == 0:
                print(f"  Epoch {epoch+1}/{epochs}, Loss: {total_loss/len(loader):.4f}")
        print("[Recommender] Training complete")

    def recommend(self, user_id, n=10):
        if self.model is None:
            self.train()
        self.model.eval()
        # Precompute user embedding once, score all items
        with torch.no_grad():
            user_vec = self.model.user_embed.weight[user_id % (self.n_users + 1)]
            item_embs = self.model.item_embed.weight
            scores = (user_vec.unsqueeze(0) @ item_embs.T).squeeze(0).cpu().numpy()
        top_indices = np.argsort(scores)[::-1][:n]
        results = []
        for idx in top_indices:
            if idx in self.item_meta:
                meta = self.item_meta[idx]
                results.append({
                    'product_id': idx,
                    'title': meta['title'],
                    'price': meta['price'],
                    'brand': meta['brand'],
                    'avg_rating': meta['avg_rating'],
                    'score': float(scores[idx])
                })
        return results

    def update_user_interaction(self, user_id, product_id, rating):
        cur = self.conn.cursor()
        cur.execute("""
            INSERT INTO order_items (order_id, product_id, rating, review_title, review_text, helpful_votes, verified_purchase)
            VALUES (1, ?, ?, 'Quick Review', 'Updated interaction', 0, 1)
            ON CONFLICT DO UPDATE SET rating = excluded.rating
        """, (product_id, rating))
        self.conn.commit()
        print(f"[Recommender] Updated interaction: user={user_id}, product={product_id}, rating={rating}")

    def retrain_hot(self):
        print("[Recommender] Hot-retraining with updated interactions...")
        self.train(epochs=3, batch_size=256)
        print("[Recommender] Hot-retraining complete")

    def get_item_similarity(self, product_id, n=5):
        if self.model is None:
            self.train()
        cur = self.conn.cursor()
        all_rows = cur.execute("SELECT product_id FROM products").fetchall()
        all_ids = [r[0] for r in all_rows]
        target_idx = product_id
        with torch.no_grad():
            target_vec = self.model.item_embed.weight[target_idx].unsqueeze(0)
            all_vecs = self.model.item_embed.weight
            sims = torch.nn.functional.cosine_similarity(target_vec, all_vecs, dim=1).cpu().numpy()
        top_indices = np.argsort(sims)[::-1][1:n+1]
        results = []
        for idx in top_indices:
            if idx in self.item_meta:
                results.append({**self.item_meta[idx], 'similarity': float(sims[idx])})
        return results

    def get_user_history(self, user_id):
        cur = self.conn.cursor()
        rows = cur.execute("""
            SELECT p.product_id, p.title, p.price, p.brand, oi.rating, o.order_date
            FROM order_items oi
            JOIN products p ON oi.product_id = p.product_id
            JOIN orders o ON oi.order_id = o.order_id
            WHERE o.user_id = ?
            ORDER BY o.order_date DESC
            LIMIT 20
        """, (user_id,)).fetchall()
        return [{'product_id': r[0], 'title': r[1], 'price': r[2], 'brand': r[3], 'rating': r[4], 'date': r[5]} for r in rows]

    def close(self):
        self.conn.close()