"""
GNN-based Recommendation Model
Uses GraphSAGE-style message passing on product co-purchase graph
"""

import numpy as np
from collections import defaultdict


class ProductGraph:
    """Build product co-purchase graph"""

    def __init__(self):
        self.adjacency = defaultdict(lambda: defaultdict(float))
        self.product_degrees = defaultdict(int)
        self.product_list = []
        self.product_to_idx = {}

    def build_from_transactions(self, transactions):
        """Build graph from transaction data"""
        # Count co-occurrences
        co_occurrence = defaultdict(lambda: defaultdict(float))

        for items in transactions:
            for i, item_a in enumerate(items):
                for item_b in items[i+1:]:
                    co_occurrence[item_a][item_b] += 1
                    co_occurrence[item_b][item_a] += 1

        # Normalize by degree (PPMI-like normalization)
        item_counts = defaultdict(int)
        for items in transactions:
            for item in items:
                item_counts[item] += 1

        total_transactions = len(transactions)

        for item_a in co_occurrence:
            for item_b in co_occurrence[item_a]:
                # PMI-based edge weight
                p_ab = co_occurrence[item_a][item_b] / total_transactions
                p_a = item_counts[item_a] / total_transactions
                p_b = item_counts[item_b] / total_transactions
                if p_a > 0 and p_b > 0:
                    pmi = np.log(p_ab / (p_a * p_b) + 1e-8)
                    self.adjacency[item_a][item_b] = max(0, pmi)
                    self.adjacency[item_b][item_a] = max(0, pmi)

        # Calculate degrees
        for item in self.adjacency:
            self.product_degrees[item] = sum(self.adjacency[item].values())

        self.product_list = list(self.adjacency.keys())
        self.product_to_idx = {p: i for i, p in enumerate(self.product_list)}

    def get_neighbors(self, product):
        """Get neighbors with weights"""
        return dict(self.adjacency.get(product, {}))

    def get_degree(self, product):
        return self.product_degrees.get(product, 0)


class SimpleGNN:
    """GraphSAGE-style GNN for product embeddings"""

    def __init__(self, embedding_dim=64, num_layers=2, learning_rate=0.01):
        self.embedding_dim = embedding_dim
        self.num_layers = num_layers
        self.learning_rate = learning_rate
        self.embeddings = {}
        self.graph = None
        self.trained = False

    def initialize_embeddings(self, product_list):
        """Random initialization"""
        for product in product_list:
            self.embeddings[product] = np.random.randn(self.embedding_dim) * 0.1

    def aggregate_neighbors(self, product):
        """Mean aggregation of neighbor embeddings"""
        neighbors = self.graph.get_neighbors(product)
        if not neighbors:
            return self.embeddings[product]

        weighted_sum = np.zeros(self.embedding_dim)
        weight_total = 0

        for neighbor, weight in neighbors.items():
            if neighbor in self.embeddings:
                weighted_sum += weight * self.embeddings[neighbor]
                weight_total += weight

        if weight_total > 0:
            return weighted_sum / weight_total
        return self.embeddings[product]

    def forward(self, product):
        """Multi-layer message passing"""
        h = self.embeddings[product]

        for layer in range(self.num_layers):
            # Aggregate neighbor messages
            h_neighbor = self.aggregate_neighbors(product)
            # Combine self and neighbor
            h = 0.5 * h + 0.5 * h_neighbor
            # Non-linearity
            h = np.tanh(h)

        return h

    def train(self, graph, num_epochs=50):
        """Train GNN using skip-gram style objective"""
        self.graph = graph
        self.initialize_embeddings(graph.product_list)

        for epoch in range(num_epochs):
            total_loss = 0
            np.random.shuffle(graph.product_list)

            for product in graph.product_list:
                # Positive samples (neighbors)
                neighbors = graph.get_neighbors(product)
                if not neighbors:
                    continue

                # Update embeddings
                h = self.forward(product)

                for neighbor, weight in neighbors.items():
                    if neighbor not in self.embeddings:
                        continue

                    # Positive pair
                    h_n = self.forward(neighbor)
                    score = np.dot(h, h_n)
                    loss = -np.log(self.sigmoid(score) + 1e-8)
                    total_loss += loss

                    # Gradient update
                    grad = self.sigmoid(score) - 1
                    self.embeddings[product] -= self.learning_rate * grad * h_n
                    self.embeddings[neighbor] -= self.learning_rate * grad * h

            if (epoch + 1) % 10 == 0:
                print(f"GNN Epoch {epoch+1}/{num_epochs}, Loss: {total_loss:.4f}")

        self.trained = True
        print("GNN training complete!")

    def get_embedding(self, product):
        """Get trained embedding for a product"""
        if product in self.embeddings and self.trained:
            return self.forward(product)
        return self.embeddings.get(product, np.zeros(self.embedding_dim))

    def get_similar_products(self, product, top_k=5):
        """Find most similar products using cosine similarity"""
        if product not in self.embeddings:
            return []

        target_emb = self.get_embedding(product)
        similarities = []

        for other_product in self.graph.product_list:
            if other_product == product:
                continue
            other_emb = self.get_embedding(other_product)
            sim = self.cosine_similarity(target_emb, other_emb)
            similarities.append((other_product, sim))

        similarities.sort(key=lambda x: x[1], reverse=True)
        return similarities[:top_k]

    def get_recommendations_for_basket(self, basket_items, top_k=6):
        """Get recommendations for a basket of items"""
        basket_embeddings = []
        for item in basket_items:
            if item in self.embeddings:
                basket_embeddings.append(self.get_embedding(item))

        if not basket_embeddings:
            return []

        # Average basket embedding
        basket_vec = np.mean(basket_embeddings, axis=0)

        # Find most similar products
        similarities = []
        for product in self.graph.product_list:
            if product in basket_items:
                continue
            prod_emb = self.get_embedding(product)
            sim = self.cosine_similarity(basket_vec, prod_emb)
            similarities.append((product, sim))

        similarities.sort(key=lambda x: x[1], reverse=True)
        return similarities[:top_k]

    @staticmethod
    def cosine_similarity(a, b):
        """Cosine similarity between two vectors"""
        norm_a = np.linalg.norm(a)
        norm_b = np.linalg.norm(b)
        if norm_a == 0 or norm_b == 0:
            return 0
        return np.dot(a, b) / (norm_a * norm_b)

    @staticmethod
    def sigmoid(x):
        return 1 / (1 + np.exp(-np.clip(x, -10, 10)))


class PerformanceMetrics:
    """Calculate recommendation performance metrics"""

    def __init__(self):
        self.results = {}

    def calculate_precision_at_k(self, recommended, relevant, k=5):
        """Precision@K: fraction of recommended items that are relevant"""
        if k > len(recommended):
            k = len(recommended)
        recommended_k = recommended[:k]
        hits = len(set(recommended_k) & set(relevant))
        return hits / k if k > 0 else 0

    def calculate_recall_at_k(self, recommended, relevant, k=5):
        """Recall@K: fraction of relevant items that are recommended"""
        if not relevant:
            return 0
        recommended_k = recommended[:k]
        hits = len(set(recommended_k) & set(relevant))
        return hits / len(relevant)

    def calculate_hit_rate(self, recommended, relevant):
        """Hit Rate: 1 if any recommended item is relevant"""
        return 1 if set(recommended) & set(relevant) else 0

    def calculate_diversity(self, recommended, all_categories):
        """Diversity: number of unique categories in recommendations"""
        cats = [all_categories.get(p, '') for p in recommended]
        return len(set(cats)) / len(recommended) if recommended else 0

    def calculate_coverage(self, all_recommended, total_products):
        """Coverage: fraction of total products ever recommended"""
        return len(set(all_recommended)) / total_products if total_products > 0 else 0

    def evaluate_model(self, test_transactions, recommend_fn, all_categories, k=5):
        """Full evaluation of a recommendation model"""
        precisions = []
        recalls = []
        hits = []
        diversities = []
        all_recommended = []

        for txn in test_transactions:
            if len(txn) < 2:
                continue

            # Split: first half as input, second half as ground truth
            split = len(txn) // 2
            input_items = txn[:split]
            relevant_items = txn[split:]

            # Get recommendations
            recommended_with_scores = recommend_fn(input_items, top_k=k)
            recommended = [r[0] for r in recommended_with_scores]

            precisions.append(self.calculate_precision_at_k(recommended, relevant_items, k))
            recalls.append(self.calculate_recall_at_k(recommended, relevant_items, k))
            hits.append(self.calculate_hit_rate(recommended, relevant_items))
            diversities.append(self.calculate_diversity(recommended, all_categories))
            all_recommended.extend(recommended)

        return {
            'precision_at_k': np.mean(precisions) if precisions else 0,
            'recall_at_k': np.mean(recalls) if recalls else 0,
            'hit_rate': np.mean(hits) if hits else 0,
            'diversity': np.mean(diversities) if diversities else 0,
            'coverage': self.calculate_coverage(all_recommended, len(all_categories)),
            'num_test_cases': len(precisions)
        }
