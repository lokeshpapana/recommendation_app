class SupermarketApp {
    constructor() {
        this.currentSection = 'home';
        this.products = [];
        this.categories = [];
        this.cart = [];
        this.wishlist = [];
        this.currentUser = null;
        this.currentProduct = null;
        this.searchTimeout = null;
        this.imageObserver = null;
        this.init();
    }

    async init() {
        this.setupLazyLoading();
        this.bindEvents();
        await Promise.all([this.loadProducts(), this.loadCategories()]);
        this.showSection('home');
        this.updateCartCount();
        this.updateWishlistCount();
    }

    setupLazyLoading() {
        this.imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    const src = img.dataset.src;
                    if (src) {
                        this.loadImage(src, img);
                        observer.unobserve(img);
                    }
                }
            });
        }, { rootMargin: '50px' });
    }

    loadImage(src, imgElement) {
        const placeholder = imgElement.closest('.product-image');
        if (!src) {
            placeholder.innerHTML = '<div style="text-align:center; padding:20px;"><span style="font-size:2rem;">🛒</span><br>Product Image</div>';
            imgElement.classList.add('loaded');
            return;
        }

        const img = new Image();
        img.onload = () => {
            imgElement.src = src;
            imgElement.classList.add('loaded');
        };
        img.onerror = () => {
            placeholder.innerHTML = '<div style="text-align:center; padding:20px;"><span style="font-size:2rem;">📦</span><br>Image Unavailable</div>';
            imgElement.classList.add('loaded');
        };
        img.src = src;
    }

    lazyLoadImage(imgElement) {
        this.imageObserver.observe(imgElement);
    }

    bindEvents() {
        document.getElementById('btn-dashboard').addEventListener('click', () => this.showSection('dashboard'));
        document.getElementById('btn-products').addEventListener('click', () => this.showSection('products'));
        document.getElementById('btn-basket').addEventListener('click', () => this.showSection('basket'));
        document.getElementById('btn-nextitem').addEventListener('click', () => this.showSection('nextitem'));
        document.getElementById('btn-coupons').addEventListener('click', () => this.showSection('coupons'));
        document.getElementById('btn-rules').addEventListener('click', () => this.showSection('rules'));
    }

    showSection(section) {
        this.currentSection = section;
        
        const buttons = document.querySelectorAll('.nav-btn');
        buttons.forEach(btn => btn.classList.remove('active'));
        
        const sectionMap = {
            dashboard: 'btn-dashboard',
            products: 'btn-products',
            basket: 'btn-basket',
            nextitem: 'btn-nextitem',
            coupons: 'btn-coupons',
            rules: 'btn-rules'
        };
        document.getElementById(sectionMap[section]).classList.add('active');
        
        const content = document.getElementById('content');
        content.innerHTML = '';
        
        switch(section) {
            case 'dashboard': this.renderDashboard(); break;
            case 'products': this.renderProducts(); break;
            case 'basket': this.renderBasket(); break;
            case 'nextitem': this.renderNextItem(); break;
            case 'coupons': this.renderCoupons(); break;
            case 'rules': this.renderRules(); break;
        }
    }

    async loadProducts(category = null, limit = 100) {
        try {
            let url = `/api/products?limit=${limit}`;
            if (category) url += `&category=${encodeURIComponent(category)}`;
            const response = await fetch(url);
            const data = await response.json();
            this.products = data;
            return data;
        } catch (e) {
            console.error('Error loading products:', e);
            return [];
        }
    }

    async loadCategories() {
        try {
            const response = await fetch('/api/categories');
            const data = await response.json();
            this.categories = data.categories;
            return data.categories;
        } catch (e) {
            console.error('Error loading categories:', e);
            return [];
        }
    }

    renderDashboard() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="dashboard-container">
                <div class="dashboard-header">
                    <h2>Dashboard</h2>
                    <p>Welcome to your Supermarket Recommendation System</p>
                </div>
                
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-value">800</div>
                        <div class="stat-label">Total Users</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">126</div>
                        <div class="stat-label">Products</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">28,589</div>
                        <div class="stat-label">Transactions</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">100</div>
                        <div class="stat-label">Avg Basket Size</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">$127.50</div>
                        <div class="stat-label">Avg Basket Value</div>
                    </div>
                </div>
                
                <div class="dashboard-sections">
                    <div class="dashboard-section">
                        <h3>Top Products by Category</h3>
                        <div class="category-tabs">
                            ${this.categories.map(cat => `
                                <button class="category-tab" onclick="app.filterProductsByCategory('${cat}')">${cat}</button>
                            `).join('')}
                        </div>
                        <div id="products-by-category" class="products-grid"></div>
                    </div>
                    
                    <div class="dashboard-section">
                        <h3>Recent Association Rules</h3>
                        <div class="rules-container">
                            <table class="rules-table">
                                <thead>
                                    <tr>
                                        <th>Antecedent</th>
                                        <th>→</th>
                                        <th>Consequent</th>
                                        <th>Support</th>
                                        <th>Confidence</th>
                                        <th>Lift</th>
                                    </tr>
                                </thead>
                                <tbody id="rules-body">
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        this.renderDashboardRules();
        this.renderProductsByCategory();
    }

    renderDashboardRules() {
        fetch('/api/association-rules?min_confidence=0.2&limit=10')
            .then(response => response.json())
            .then(rules => {
                const tbody = document.getElementById('rules-body');
                if (rules.length === 0) {
                    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No rules found</td></tr>';
                    return;
                }
                
                tbody.innerHTML = rules.map(rule => `
                    <tr>
                        <td>${rule.antecedent.join(', ')}</td>
                        <td>→</td>
                        <td>${rule.consequent.join(', ')}</td>
                        <td>${rule.support.toFixed(4)}</td>
                        <td>${rule.confidence.toFixed(4)}</td>
                        <td>${rule.lift.toFixed(2)}</td>
                    </tr>
                `).join('');
            })
            .catch(e => {
                console.error('Error loading rules:', e);
                document.getElementById('rules-body').innerHTML = 
                    '<tr><td colspan="6" style="text-align: center; color: #e74c3c;">Error loading rules</td></tr>';
            });
    }

    renderProductsByCategory() {
        const productsByCategory = {};
        this.categories.forEach(cat => {
            const products = this.products.filter(p => p.category === cat).slice(0, 6);
            productsByCategory[cat] = products;
        });
        
        const container = document.getElementById('products-by-category');
        container.innerHTML = '';
        
        this.categories.forEach(cat => {
            const products = productsByCategory[cat];
            if (products.length === 0) return;
            
            const section = document.createElement('div');
            section.className = 'category-section';
            section.innerHTML = `
                <h4>${cat}</h4>
                <div class="products-grid">
                    ${products.map(p => `
                        <div class="product-card" onclick="app.showProductDetails(${p.id})">
                            <div class="product-image">
                                <img data-src="${p.image_url}" alt="${p.name}" />
                            </div>
                            <div class="product-info">
                                <div class="product-name">${p.name}</div>
                                <div class="product-category">${p.category}</div>
                                <div class="product-price">$${p.price.toFixed(2)}</div>
                                <div class="product-rating">
                                    <span class="rating-stars">★★★★☆</span>
                                    <span class="review-count">(42)</span>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
            container.appendChild(section);
            
            const imgs = section.querySelectorAll('img[data-src]');
            imgs.forEach(img => this.lazyLoadImage(img));
        });
    }

    renderProducts() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="products-container">
                <div class="filters-sidebar">
                    <h3>Filters</h3>
                    <div class="filter-group">
                        <h4>Categories</h4>
                        <div class="filter-options">
                            ${this.categories.map(cat => `
                                <label class="filter-option">
                                    <input type="checkbox" value="${cat}" onchange="app.filterProducts()">
                                    <span>${cat}</span>
                                </label>
                            `).join('')}
                        </div>
                    </div>
                    <div class="filter-group">
                        <h4>Price Range</h4>
                        <div class="price-inputs">
                            <input type="number" id="min-price" placeholder="Min" min="0" step="1">
                            <span>to</span>
                            <input type="number" id="max-price" placeholder="Max" min="0" step="1">
                        </div>
                    </div>
                </div>
                <div class="products-main">
                    <div class="products-header">
                        <h3>All Products</h3>
                        <div class="product-count">Showing: <span id="product-count">0</span> products</div>
                    </div>
                    <div id="products-grid" class="products-grid"></div>
                    <div class="pagination" id="pagination">
                    </div>
                </div>
            </div>
        `;
        
        this.renderProductsGrid();
    }

    filterProducts() {
        const selectedCategories = Array.from(document.querySelectorAll('.filter-option input:checked')).map(cb => cb.value);
        const minPrice = document.getElementById('min-price') ? parseFloat(document.getElementById('min-price').value) || 0 : 0;
        const maxPrice = document.getElementById('max-price') ? parseFloat(document.getElementById('max-price').value) || 999999 : 999999;
        
        let filtered = this.products.filter(p => {
            const matchesCategory = selectedCategories.length === 0 || selectedCategories.includes(p.category);
            const matchesPrice = p.price >= minPrice && p.price <= maxPrice;
            return matchesCategory && matchesPrice;
        });
        
        this.renderFilteredProducts(filtered);
    }

    renderFilteredProducts(products) {
        const grid = document.getElementById('products-grid');
        const count = document.getElementById('product-count');
        const pagination = document.getElementById('pagination');
        
        count.textContent = products.length;
        
        const itemsPerPage = 24;
        const totalPages = Math.ceil(products.length / itemsPerPage);
        
        pagination.innerHTML = '';
        for (let i = 1; i <= totalPages; i++) {
            const btn = document.createElement('button');
            btn.className = 'page-btn';
            btn.textContent = i;
            btn.onclick = () => this.renderPage(products, i, itemsPerPage);
            pagination.appendChild(btn);
        }
        
        this.renderPage(products, 1, itemsPerPage);
    }

    renderPage(products, page, itemsPerPage) {
        const grid = document.getElementById('products-grid');
        const start = (page - 1) * itemsPerPage;
        const end = Math.min(start + itemsPerPage, products.length);
        
        const pageProducts = products.slice(start, end);
        
        grid.innerHTML = pageProducts.map(p => `
            <div class="product-card" onclick="app.showProductDetails(${p.id})">
                <div class="product-image">
                    <img data-src="${p.image_url}" alt="${p.name}" />
                </div>
                <div class="product-info">
                    <div class="product-name">${p.name}</div>
                    <div class="product-category">${p.category}</div>
                    <div class="product-price">$${p.price.toFixed(2)}</div>
                    <div class="product-rating">
                        <span class="rating-stars">★★★★☆</span>
                        <span class="review-count">(42)</span>
                    </div>
                    <button class="btn-primary add-to-cart-btn" onclick="event.stopPropagation(); app.addToCart(${p.id})">
                        Add to Cart
                    </button>
                </div>
            </div>
        `).join('');
        
        const imgs = grid.querySelectorAll('img[data-src]');
        imgs.forEach(img => this.lazyLoadImage(img));
    }

    async loadDashboard() {
        try {
            const response = await fetch('/api/dashboard/stats');
            const data = await response.json();
            this.dashboardData = data;
            this.renderDashboard();
        } catch (e) {
            console.error('Error loading dashboard:', e);
        }
    }

    showProductDetails(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;
        
        this.currentProduct = product;
        
        const modal = document.getElementById('product-modal');
        const details = document.getElementById('product-details');
        
        details.innerHTML = `
            <div class="product-detail-container">
                <div class="product-detail-images">
                    <div class="main-image">
                        <img data-src="${product.image_url}" alt="${product.name}" />
                    </div>
                    <div class="thumbnail-gallery">
                        <div class="thumbnail" onclick="app.changeMainImage('${product.image_url}', this)">
                            <img data-src="${product.image_url}" alt="${product.name}" />
                        </div>
                    </div>
                </div>
                <div class="product-detail-info">
                    <h2>${product.name}</h2>
                    <div class="product-meta">
                        <span class="category">Category: ${product.category}</span>
                        <div class="rating">
                            <span class="rating-stars">★★★★☆</span>
                            <span class="review-count">(42 reviews)</span>
                        </div>
                    </div>
                    <div class="price-section">
                        <span class="price">$${product.price.toFixed(2)}</span>
                        <span class="stock">In Stock</span>
                    </div>
                    <div class="description">
                        <h3>Product Description</h3>
                        <p>This is a high-quality product from our premium collection. It offers excellent value and performance for your daily needs.</p>
                    </div>
                    <div class="actions">
                        <button class="btn-primary" onclick="app.addToCart(${product.id})">
                            <i class="fas fa-shopping-cart"></i> Add to Cart
                        </button>
                        <button class="btn-secondary" onclick="app.toggleWishlistItem(${product.id})">
                            <i class="fas fa-heart"></i> Wishlist
                        </button>
                    </div>
                    <div class="product-features">
                        <h3>Features</h3>
                        <ul>
                            <li>High quality materials</li>
                            <li>Durable construction</li>
                            <li>Easy to use</li>
                            <li>Great customer support</li>
                        </ul>
                    </div>
                </div>
            </div>
        `;
        
        modal.style.display = 'block';
        
        const img = details.querySelector('.main-image img');
        this.lazyLoadImage(img);
        
        const thumbnails = details.querySelectorAll('.thumbnail img');
        thumbnails.forEach(img => this.lazyLoadImage(img));
    }

    hideProductModal() {
        document.getElementById('product-modal').style.display = 'none';
    }

    addToCart(productId) {
        const product = this.products.find(p => p.id === productId);
        if (product) {
            const existingItem = this.cart.find(item => item.id === productId);
            if (existingItem) {
                existingItem.quantity++;
            } else {
                this.cart.push({
                    id: product.id,
                    name: product.name,
                    price: product.price,
                    image_url: product.image_url,
                    quantity: 1
                });
            }
            this.updateCartCount();
            this.renderCartItems();
        }
    }

    removeFromCart(productId) {
        this.cart = this.cart.filter(item => item.id !== productId);
        this.updateCartCount();
        this.renderCartItems();
    }

    updateCartCount() {
        const count = this.cart.reduce((total, item) => total + item.quantity, 0);
        document.getElementById('cart-count').textContent = count;
    }

    updateWishlistCount() {
        document.getElementById('wishlist-count').textContent = this.wishlist.length;
    }

    toggleWishlistItem(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;
        
        const index = this.wishlist.findIndex(item => item.id === productId);
        if (index === -1) {
            this.wishlist.push({...product, quantity: 1});
        } else {
            this.wishlist.splice(index, 1);
        }
        
        this.updateWishlistCount();
        this.renderWishlistItems();
    }

    renderCartItems() {
        const container = document.getElementById('cart-items');
        const empty = document.getElementById('cart-empty');
        const total = document.getElementById('cart-total');
        
        if (this.cart.length === 0) {
            empty.style.display = 'block';
            total.style.display = 'none';
            return;
        }
        
        empty.style.display = 'none';
        total.style.display = 'block';
        
        let html = '';
        let totalPrice = 0;
        
        this.cart.forEach(item => {
            const itemTotal = item.price * item.quantity;
            totalPrice += itemTotal;
            
            html += `
                <div class="cart-item">
                    <div class="item-image">
                        <img data-src="${item.image_url}" alt="${item.name}" />
                    </div>
                    <div class="item-info">
                        <h4>${item.name}</h4>
                        <p class="item-price">$${item.price.toFixed(2)}</p>
                    </div>
                    <div class="item-quantity">
                        <button onclick="app.updateCartQuantity(${item.id}, -1)">-</button>
                        <span>${item.quantity}</span>
                        <button onclick="app.updateCartQuantity(${item.id}, 1)">+</button>
                    </div>
                    <div class="item-total">
                        $${itemTotal.toFixed(2)}
                    </div>
                    <button class="remove-btn" onclick="app.removeFromCart(${item.id})">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
        });
        
        container.innerHTML = html;
        
        const totalItems = document.getElementById('total-items');
        const totalPriceElem = document.getElementById('total-price');
        totalItems.textContent = this.cart.reduce((total, item) => total + item.quantity, 0);
        totalPriceElem.textContent = `$${totalPrice.toFixed(2)}`;
        
        const imgs = container.querySelectorAll('img[data-src]');
        imgs.forEach(img => this.lazyLoadImage(img));
    }

    updateCartQuantity(productId, change) {
        const item = this.cart.find(item => item.id === productId);
        if (item) {
            item.quantity += change;
            if (item.quantity <= 0) {
                this.removeFromCart(productId);
            } else {
                this.updateCartCount();
                this.renderCartItems();
            }
        }
    }

    renderWishlistItems() {
        const container = document.getElementById('wishlist-items');
        const empty = document.getElementById('wishlist-empty');
        
        if (this.wishlist.length === 0) {
            empty.style.display = 'block';
            return;
        }
        
        empty.style.display = 'none';
        
        let html = '';
        
        this.wishlist.forEach(item => {
            html += `
                <div class="wishlist-item">
                    <div class="item-image">
                        <img data-src="${item.image_url}" alt="${item.name}" />
                    </div>
                    <div class="item-info">
                        <h4>${item.name}</h4>
                        <p class="item-price">$${item.price.toFixed(2)}</p>
                    </div>
                    <button class="btn-primary" onclick="app.addToCart(${item.id})">
                        Add to Cart
                    </button>
                    <button class="remove-btn" onclick="app.toggleWishlistItem(${item.id})">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
        });
        
        container.innerHTML = html;
        
        const imgs = container.querySelectorAll('img[data-src]');
        imgs.forEach(img => this.lazyLoadImage(img));
    }

    async completeBasket() {
        const items = this.cart.map(item => item.name);
        
        try {
            const response = await fetch('/api/basket-completion', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(items)
            });
            const data = await response.json();
            
            let html = `
                <div class="basket-results">
                    <h3>Recommended Items</h3>
                    <div class="products-grid">
            `;
            
            data.recommended_items.forEach(item => {
                html += `
                    <div class="product-card" onclick="app.showProductDetails(${item.id})">
                        <div class="product-image">
                            <img data-src="${item.image_url}" alt="${item.name}" />
                        </div>
                        <div class="product-info">
                            <div class="product-name">${item.name}</div>
                            <div class="product-category">${item.category}</div>
                            <div class="product-price">$${item.price.toFixed(2)}</div>
                            <button class="btn-primary" onclick="event.stopPropagation(); app.addToCart(${item.id})">
                                Add to Cart
                            </button>
                        </div>
                    </div>
                `;
            });
            
            html += '</div>';
            
            if (data.rules_used.length > 0) {
                html += `
                    <h3>Rules Applied</h3>
                    <div class="rules-list">
                `;
                data.rules_used.forEach(rule => {
                    html += `<div class="rule-item"><span class="rule-consequent">${rule.antecedent}</span> → <span class="rule-consequent">${rule.consequent}</span> <span class="rule-confidence">(Confidence: ${(rule.confidence * 100).toFixed(1)}%, Lift: ${rule.lift.toFixed(2)})</span></div>`;
                });
                html += '</div>';
            }
            
            html += '</div>';
            
            document.getElementById('basket-results').innerHTML = html;
            
            const imgs = document.querySelectorAll('#basket-results img[data-src]');
            imgs.forEach(img => this.lazyLoadImage(img));
        } catch (e) {
            console.error('Error completing basket:', e);
            document.getElementById('basket-results').innerHTML = 
                '<div class="alert alert-error">Error loading recommendations.</div>';
        }
    }

    async predictItem() {
        const userId = document.getElementById('user-id-input') ? document.getElementById('user-id-input').value.trim() : null;
        const itemInput = document.getElementById('current-item-input') ? document.getElementById('current-item-input').value.trim() : '';
        
        const items = itemInput ? [itemInput] : [];
        
        try {
            let url = '/api/next-item';
            const params = new URLSearchParams();
            if (userId) params.append('user_id', userId);
            if (items.length) params.append('items', items.join(','));
            
            if (params.toString()) url += '?' + params.toString();
            
            const response = await fetch(url);
            const data = await response.json();
            
            let html = `
                <div class="predictions-container">
                    <h3>Predicted Next Items</h3>
                    <p style="margin-bottom: 1rem; color: #718096;">Model Type: ${data.model_type}</p>
                    <div class="products-grid">
            `;
            
            data.predicted_next_items.forEach(item => {
                html += `
                    <div class="product-card" onclick="app.showProductDetails(${item.id})">
                        <div class="product-image">
                            <img data-src="${item.image_url}" alt="${item.name}" />
                        </div>
                        <div class="product-info">
                            <div class="product-name">${item.name}</div>
                            <div class="product-category">${item.category}</div>
                            <div class="product-price">$${item.price.toFixed(2)}</div>
                            <button class="btn-primary" onclick="event.stopPropagation(); app.addToCart(${item.id})">
                                Add to Cart
                            </button>
                        </div>
                    </div>
                `;
            });
            
            html += '</div></div>';
            
            document.getElementById('next-item-results').innerHTML = html;
            
            const imgs = document.querySelectorAll('#next-item-results img[data-src]');
            imgs.forEach(img => this.lazyLoadImage(img));
        } catch (e) {
            console.error('Error predicting next item:', e);
            document.getElementById('next-item-results').innerHTML = 
                '<div class="alert alert-error">Error loading predictions.</div>';
        }
    }

    async findCoupons() {
        const userId = document.getElementById('coupon-user-id') ? document.getElementById('coupon-user-id').value.trim() : null;
        const amount = document.getElementById('coupon-amount') ? parseFloat(document.getElementById('coupon-amount').value) || 0 : 0;
        
        try {
            let url = `/api/coupons?total_amount=${amount}`;
            if (userId) url += `&user_id=${encodeURIComponent(userId)}`;
            
            const response = await fetch(url);
            const data = await response.json();
            
            let html = `
                <div class="coupons-container">
                    <h3>Available Coupons</h3>
                    <p style="margin-bottom: 1rem; color: #718096;">
                        Basket Total: $${amount.toFixed(2)} | User: ${data.user_id}
                    </p>
            `;
            
            if (data.available_coupons.length === 0) {
                html += '<div class="alert alert-error">No coupons available for this basket amount.</div>';
            } else {
                data.available_coupons.forEach(coupon => {
                    html += `
                        <div class="coupon-card">
                            <div class="coupon-code">${coupon.code}</div>
                            <div class="coupon-desc">${coupon.description}</div>
                            <div class="coupon-savings">Estimated Savings: $${coupon.estimated_savings.toFixed(2)}</div>
                            <button class="btn-primary" onclick="app.applyCoupon('${coupon.code}')">Apply Coupon</button>
                        </div>
                    `;
                });
            }
            
            html += '</div>';
            
            document.getElementById('coupon-results').innerHTML = html;
        } catch (e) {
            console.error('Error finding coupons:', e);
            document.getElementById('coupon-results').innerHTML = 
                '<div class="alert alert-error">Error loading coupons.</div>';
        }
    }

    applyCoupon(code) {
        alert(`Coupon ${code} applied! This would be implemented in a real system.`);
    }

    async loadRules() {
        const filter = document.getElementById('rule-filter');
        const filterValue = filter ? filter.value.trim() : '';
        
        try {
            let url = '/api/association-rules?min_confidence=0.1&limit=100';
            if (filterValue) url += `&antecedent=${encodeURIComponent(filterValue)}`;
            
            const response = await fetch(url);
            const data = await response.json();
            
            let html = `
                <table class="rules-table">
                    <thead>
                        <tr>
                            <th>Antecedent</th>
                            <th>→</th>
                            <th>Consequent</th>
                            <th>Support</th>
                            <th>Confidence</th>
                            <th>Lift</th>
                        </tr>
                    </thead>
                    <tbody>
            `;
            
            data.forEach(rule => {
                html += `
                    <tr>
                        <td>${rule.antecedent.join(', ')}</td>
                        <td>→</td>
                        <td>${rule.consequent.join(', ')}</td>
                        <td>${rule.support.toFixed(4)}</td>
                        <td>${rule.confidence.toFixed(4)}</td>
                        <td>${rule.lift.toFixed(2)}</td>
                    </tr>
                `;
            });
            
            html += '</tbody></table>';
            
            document.getElementById('rules-table').innerHTML = html;
        } catch (e) {
            console.error('Error loading rules:', e);
            document.getElementById('rules-table').innerHTML = 
                '<div class="alert alert-error">Error loading rules.</div>';
        }
    }

    showSection(section) {
        this.currentSection = section;
        
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => link.classList.remove('active'));
        
        const sectionMap = {
            home: 'home-link',
            products: 'products-link',
            deals: 'deals-link',
            recommendations: 'recommendations-link',
            basket: 'basket-link',
            coupons: 'coupons-link'
        };
        
        const activeLink = document.getElementById(sectionMap[section]);
        if (activeLink) activeLink.classList.add('active');
        
        const content = document.getElementById('content');
        content.innerHTML = '';
        
        switch(section) {
            case 'home': this.renderHome(); break;
            case 'products': this.renderProducts(); break;
            case 'deals': this.renderDeals(); break;
            case 'recommendations': this.renderRecommendationsPage(); break;
            case 'basket': this.renderBasketSection(); break;
            case 'coupons': this.renderCoupons(); break;
        }
    }

    renderHome() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="home-container">
                <div class="hero-section">
                    <h1>Welcome to Supermarket Store</h1>
                    <p>Your one-stop destination for quality products at great prices</p>
                    <button class="btn-primary" onclick="app.showSection('products')">Shop Now</button>
                </div>
                
                <div class="categories-section">
                    <h2>Shop by Category</h2>
                    <div class="categories-grid">
                        ${this.categories.map(cat => `
                            <div class="category-card" onclick="app.showProductsByCategory('${cat}')">
                                <div class="category-icon">
                                    <i class="fas fa-${this.getCategoryIcon(cat)}"></i>
                                </div>
                                <h3>${cat}</h3>
                            </div>
                        `).join('')}
                    </div>
                </div>
                
                <div class="featured-section">
                    <h2>Featured Products</h2>
                    <div class="featured-products">
                        ${this.products.slice(0, 8).map(p => `
                            <div class="featured-product-card" onclick="app.showProductDetails(${p.id})">
                                <div class="product-image">
                                    <img data-src="${p.image_url}" alt="${p.name}" />
                                </div>
                                <div class="product-info">
                                    <h4>${p.name}</h4>
                                    <p class="price">$${p.price.toFixed(2)}</p>
                                    <div class="rating">
                                        <span class="rating-stars">★★★★☆</span>
                                    </div>
                                    <button class="btn-primary" onclick="event.stopPropagation(); app.addToCart(${p.id})">Add to Cart</button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                
                <div class="recommendations-section">
                    <h2>Recommended for You</h2>
                    <div class="recommendations-tabs">
                        <button class="tab-btn active" onclick="app.loadRecommendations('baskets')">Based on Basket</button>
                        <button class="tab-btn" onclick="app.loadRecommendations('user')">Your Recommendations</button>
                    </div>
                    <div id="recommendations-container" class="recommendations-grid">
                    </div>
                </div>
            </div>
        `;
        
        const imgs = content.querySelectorAll('img[data-src]');
        imgs.forEach(img => this.lazyLoadImage(img));
        
        this.loadRecommendations('baskets');
    }

    loadRecommendations(type) {
        const container = document.getElementById('recommendations-container');
        container.innerHTML = '<div class="loading">Loading recommendations...</div>';
        
        if (type === 'baskets') {
            this.getCommonlyBoughtTogether()
                .then(recommendations => {
                    this.renderRecommendations(recommendations);
                })
                .catch(e => {
                    console.error('Error loading basket recommendations:', e);
                    container.innerHTML = '<div class="alert alert-error">Error loading recommendations.</div>';
                });
        } else if (type === 'user' && this.currentUser) {
            this.getUserRecommendations(this.currentUser)
                .then(recommendations => {
                    this.renderRecommendations(recommendations);
                })
                .catch(e => {
                    console.error('Error loading user recommendations:', e);
                    container.innerHTML = '<div class="alert alert-error">Error loading recommendations.</div>';
                });
        } else if (type === 'user') {
            container.innerHTML = '<div class="alert alert-info">Please log in to see personalized recommendations.</div>';
        }
    }

    getCommonlyBoughtTogether() {
        return new Promise((resolve, reject) => {
            fetch('/api/association-rules?min_confidence=0.15&limit=10')
                .then(response => response.json())
                .then(rules => {
                    const recommendations = [];
                    const seen = new Set();
                    
                    rules.forEach(rule => {
                        const item = rule.consequent[0];
                        if (!seen.has(item)) {
                            seen.add(item);
                            const product = this.products.find(p => p.name === item);
                            if (product) {
                                recommendations.push(product);
                            }
                        }
                    });
                    
                    resolve(recommendations.slice(0, 6));
                })
                .catch(reject);
        });
    }

    getUserRecommendations(userId) {
        return new Promise((resolve, reject) => {
            fetch(`/api/recommendations/${userId}?limit=6`)
                .then(response => response.json())
                .then(recommendations => {
                    resolve(recommendations);
                })
                .catch(reject);
        });
    }

    renderRecommendations(products) {
        const container = document.getElementById('recommendations-container');
        if (!products || products.length === 0) {
            container.innerHTML = '<div class="no-recommendations">No recommendations available.</div>';
            return;
        }
        
        container.innerHTML = products.map(p => `
            <div class="recommendation-card" onclick="app.showProductDetails(${p.id})">
                <div class="product-image">
                    <img data-src="${p.image_url}" alt="${p.name}" />
                </div>
                <div class="product-info">
                    <h4>${p.name}</h4>
                    <p class="category">${p.category}</p>
                    <p class="price">$${p.price.toFixed(2)}</p>
                    <div class="recommendation-reason">
                        <i class="fas fa-lightbulb"></i>
                        <span>Recommended for you</span>
                    </div>
                </div>
            </div>
        `).join('');
        
        const imgs = container.querySelectorAll('img[data-src]');
        imgs.forEach(img => this.lazyLoadImage(img));
    }

    showProductsByCategory(category) {
        this.showSection('products');
        setTimeout(() => {
            const checkboxes = document.querySelectorAll('.filter-option input');
            checkboxes.forEach(cb => {
                cb.checked = cb.value === category;
            });
            this.filterProducts();
        }, 100);
    }

    getCategoryIcon(category) {
        const icons = {
            'Staples': 'bread-slice',
            'Personal Care': 'star-of-david',
            'Vegetables': 'leaf',
            'Dairy': 'cheese',
            'Snacks': 'cookie-bite',
            'Beverages': 'coffee',
            'Fruits': 'apple-alt',
            'Bakery': 'bread-slice'
        };
        return icons[category] || 'tag';
    }

    changeMainImage(src, thumbnail) {
        const mainImage = document.querySelector('.main-image img');
        if (mainImage) {
            mainImage.src = src;
            mainImage.classList.add('loaded');
        }
        
        document.querySelectorAll('.thumbnail').forEach(t => t.classList.remove('active'));
        thumbnail.classList.add('active');
    }

    showLoginModal() {
        document.getElementById('login-modal').style.display = 'block';
    }

    hideLoginModal() {
        document.getElementById('login-modal').style.display = 'none';
    }

    toggleCart() {
        const modal = document.getElementById('cart-modal');
        modal.style.display = modal.style.display === 'block' ? 'none' : 'block';
    }

    toggleWishlist() {
        const modal = document.getElementById('wishlist-modal');
        modal.style.display = modal.style.display === 'block' ? 'none' : 'block';
    }

    showRegisterForm() {
        alert('Registration form would be shown here.');
    }

    bindEvents() {
        const bindNav = (id, section) => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('click', () => this.showSection(section));
        };
        bindNav('btn-dashboard', 'dashboard');
        bindNav('btn-products', 'products');
        bindNav('btn-basket', 'basket');
        bindNav('btn-nextitem', 'nextitem');
        bindNav('btn-coupons', 'coupons');
        bindNav('btn-rules', 'rules');
        
        const bindNavLink = (id, section) => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('click', (e) => { e.preventDefault(); this.showSection(section); });
        };
        bindNavLink('home-link', 'home');
        bindNavLink('products-link', 'products');
        bindNavLink('deals-link', 'deals');
        bindNavLink('recommendations-link', 'recommendations');
        bindNavLink('basket-link', 'basket');
        bindNavLink('coupons-link', 'coupons');
        
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.hideLoginModal();
                this.currentUser = document.getElementById('username').value;
                this.loadRecommendations('user');
            });
        }
        
        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.performSearch(e.target.value);
            });
        }
        
        const closeButtons = document.querySelectorAll('.close');
        closeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.modal').forEach(modal => {
                    modal.style.display = 'none';
                });
            });
        });
        
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                e.target.style.display = 'none';
            }
        });
    }

    performSearch(query) {
        if (this.searchTimeout) clearTimeout(this.searchTimeout);
        
        if (!query.trim()) {
            document.getElementById('search-suggestions').style.display = 'none';
            return;
        }
        
        this.searchTimeout = setTimeout(() => {
            const suggestions = this.products.filter(p => 
                p.name.toLowerCase().includes(query.toLowerCase()) ||
                p.category.toLowerCase().includes(query.toLowerCase())
            ).slice(0, 5);
            
            const container = document.getElementById('search-suggestions');
            if (suggestions.length > 0) {
                container.innerHTML = suggestions.map(p => `
                    <div class="suggestion-item" onclick="app.selectSearchSuggestion('${p.name}')">
                        <span class="suggestion-name">${p.name}</span>
                        <span class="suggestion-category">${p.category}</span>
                    </div>
                `).join('');
                container.style.display = 'block';
            } else {
                container.style.display = 'none';
            }
        }, 300);
    }

    selectSearchSuggestion(value) {
        document.getElementById('search-input').value = value;
        document.getElementById('search-suggestions').style.display = 'none';
        this.showProductsByCategory(this.products.find(p => p.name === value).category);
    }

    renderDeals() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="deals-container">
                <div class="deals-header">
                    <h2>Today's Deals</h2>
                    <p>Save big on your favorite products</p>
                </div>
                
                <div class="deals-grid">
                    ${this.products.filter(p => p.price < 100).slice(0, 12).map(p => `
                        <div class="deal-card">
                            <div class="deal-badge">Sale</div>
                            <div class="product-image">
                                <img data-src="${p.image_url}" alt="${p.name}" />
                            </div>
                            <div class="deal-info">
                                <h3>${p.name}</h3>
                                <div class="original-price">$${(p.price * 1.2).toFixed(2)}</div>
                                <div class="sale-price">$${p.price.toFixed(2)}</div>
                                <div class="discount">Save ${(p.price * 0.2).toFixed(2)}</div>
                                <button class="btn-primary" onclick="app.addToCart(${p.id})">Add to Cart</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
        
        const imgs = content.querySelectorAll('img[data-src]');
        imgs.forEach(img => this.lazyLoadImage(img));
    }

    renderRecommendationsPage() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="recommendations-container">
                <div class="recommendations-header">
                    <h2>Recommended for You</h2>
                    <p>Based on your shopping history and preferences</p>
                </div>
                
                <div class="recommendations-tabs">
                    <button class="tab-btn active" onclick="app.showRecommendationsTab('basket')">Basket Recommendations</button>
                    <button class="tab-btn" onclick="app.showRecommendationsTab('similar')">Similar Products</button>
                    <button class="tab-btn" onclick="app.showRecommendationsTab('trending')">Trending Now</button>
                </div>
                
                <div id="recommendations-content" class="recommendations-grid">
                    ${this.getPersonalizedRecommendations().map(p => `
                        <div class="recommendation-card" onclick="app.showProductDetails(${p.id})">
                            <div class="product-image">
                                <img data-src="${p.image_url}" alt="${p.name}" />
                            </div>
                            <div class="product-info">
                                <h4>${p.name}</h4>
                                <p class="category">${p.category}</p>
                                <p class="price">$${p.price.toFixed(2)}</p>
                                <div class="reason">
                                    <i class="fas fa-lightbulb"></i> Recommended based on your basket
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
        
        const imgs = content.querySelectorAll('img[data-src]');
        imgs.forEach(img => this.lazyLoadImage(img));
    }

    showRecommendationsTab(tab) {
        const content = document.getElementById('recommendations-content');
        content.innerHTML = '<div class="loading">Loading recommendations...</div>';
        
        setTimeout(() => {
            const recommendations = this.getRecommendationsByTab(tab);
            content.innerHTML = recommendations.map(p => `
                <div class="recommendation-card" onclick="app.showProductDetails(${p.id})">
                    <div class="product-image">
                        <img data-src="${p.image_url}" alt="${p.name}" />
                    </div>
                    <div class="product-info">
                        <h4>${p.name}</h4>
                        <p class="category">${p.category}</p>
                        <p class="price">$${p.price.toFixed(2)}</p>
                        <div class="reason">
                            <i class="fas fa-${this.getReasonIcon(tab)}"></i> ${this.getReasonText(tab)}
                        </div>
                    </div>
                </div>
            `).join('');
            
            const imgs = content.querySelectorAll('img[data-src]');
            imgs.forEach(img => this.lazyLoadImage(img));
        }, 500);
    }

    getPersonalizedRecommendations() {
        const seen = new Set(this.cart.map(item => item.id));
        return this.products.filter(p => !seen.has(p.id)).slice(0, 6);
    }

    getRecommendationsByTab(tab) {
        switch(tab) {
            case 'basket':
                return this.getCommonlyBoughtTogetherSync();
            case 'similar':
                return this.getSimilarProducts();
            case 'trending':
                return this.getTrendingProducts();
            default:
                return this.getPersonalizedRecommendations();
        }
    }

    getCommonlyBoughtTogetherSync() {
        return this.products.slice(0, 6);
    }

    getSimilarProducts() {
        return this.products.slice(6, 12);
    }

    getTrendingProducts() {
        return this.products.slice(12, 18);
    }

    getReasonIcon(tab) {
        const icons = {
            'basket': 'shopping-cart',
            'similar': 'clone',
            'trending': 'fire'
        };
        return icons[tab] || 'star';
    }

    getReasonText(tab) {
        const reasons = {
            'basket': 'Often bought with items in your basket',
            'similar': 'Similar to products you viewed',
            'trending': 'Trending in your area'
        };
        return reasons[tab] || 'Recommended for you';
    }

    renderBasketSection() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="basket-container">
                <div class="basket-header">
                    <h2>Basket Completion</h2>
                    <p>Get personalized recommendations to complete your shopping</p>
                </div>
                
                <div class="basket-content">
                    <div class="basket-items-section">
                        <h3>Your Basket</h3>
                        <div id="basket-items-list">
                            ${this.renderBasketItems()}
                        </div>
                        <button class="btn-primary" onclick="app.getBasketRecommendations()">Get Recommendations</button>
                    </div>
                    
                    <div class="recommendations-section">
                        <h3>Recommended Items</h3>
                        <div id="basket-recommendations">
                            <div class="empty-state">Add items to your basket to get recommendations</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        this.renderBasketItems();
    }

    renderBasketItems() {
        const container = document.getElementById('basket-items-list');
        
        if (this.cart.length === 0) {
            container.innerHTML = '<div class="empty-state">Your basket is empty.</div>';
            return;
        }
        
        let html = '';
        this.cart.forEach(item => {
            html += `
                <div class="basket-item">
                    <div class="item-image">
                        <img data-src="${item.image_url}" alt="${item.name}" />
                    </div>
                    <div class="item-info">
                        <h4>${item.name}</h4>
                        <p>$${item.price.toFixed(2)}</p>
                    </div>
                    <div class="item-quantity">
                        <button onclick="app.updateBasketItemQuantity(${item.id}, -1)">-</button>
                        <span>${item.quantity}</span>
                        <button onclick="app.updateBasketItemQuantity(${item.id}, 1)">+</button>
                    </div>
                    <button class="remove-btn" onclick="app.removeFromBasket(${item.id})">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
        });
        
        container.innerHTML = html;
        
        const imgs = container.querySelectorAll('img[data-src]');
        imgs.forEach(img => this.lazyLoadImage(img));
    }

    updateBasketItemQuantity(productId, change) {
        const item = this.cart.find(item => item.id === productId);
        if (item) {
            item.quantity += change;
            if (item.quantity <= 0) {
                this.removeFromBasket(productId);
            }
            this.renderBasketItems();
        }
    }

    removeFromBasket(productId) {
        this.cart = this.cart.filter(item => item.id !== productId);
        this.renderBasketItems();
        this.updateCartCount();
    }

    async getBasketRecommendations() {
        const items = this.cart.map(item => item.name);
        
        try {
            const response = await fetch('/api/basket-completion', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(items)
            });
            const data = await response.json();
            
            this.renderBasketRecommendations(data.recommended_items, data.rules_used);
        } catch (e) {
            console.error('Error getting basket recommendations:', e);
            document.getElementById('basket-recommendations').innerHTML =
                '<div class="alert alert-error">Error loading recommendations.</div>';
        }
    }

    renderBasketRecommendations(recommendedItems, rulesUsed) {
        const container = document.getElementById('basket-recommendations');
        
        if (recommendedItems.length === 0) {
            container.innerHTML = '<div class="empty-state">No recommendations available.</div>';
            return;
        }
        
        let html = `
            <div class="recommendations-grid">
        `;
        
        recommendedItems.forEach(item => {
            html += `
                <div class="recommendation-card" onclick="app.showProductDetails(${item.id})">
                    <div class="product-image">
                        <img data-src="${item.image_url}" alt="${item.name}" />
                    </div>
                    <div class="product-info">
                        <h4>${item.name}</h4>
                        <p class="category">${item.category}</p>
                        <p class="price">$${item.price.toFixed(2)}</p>
                        <button class="btn-primary" onclick="event.stopPropagation(); app.addToCart(${item.id})">
                            Add to Cart
                        </button>
                    </div>
                </div>
            `;
        });
        
        html += '</div>';
        
        if (rulesUsed && rulesUsed.length > 0) {
            html += `
                <div class="rules-section">
                    <h4>Rules Applied</h4>
                    <div class="rules-list">
                        ${rulesUsed.map(rule => `
                            <div class="rule-item">
                                <span class="rule-consequent">${rule.antecedent}</span> → 
                                <span class="rule-consequent">${rule.consequent}</span>
                                <span class="rule-confidence">
                                    (Confidence: ${(rule.confidence * 100).toFixed(1)}%, 
                                    Lift: ${rule.lift.toFixed(2)})
                                </span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }
        
        container.innerHTML = html;
        
        const imgs = container.querySelectorAll('img[data-src]');
        imgs.forEach(img => this.lazyLoadImage(img));
    }

    renderCoupons() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="coupons-container">
                <div class="coupons-header">
                    <h2>Available Coupons</h2>
                    <p>Find the best coupons for your purchases</p>
                </div>
                
                <div class="coupons-content">
                    <div class="coupon-search">
                        <input type="text" id="coupon-amount" placeholder="Enter basket amount ($)" value="100">
                        <button class="btn-primary" onclick="app.findCoupons()">Find Coupons</button>
                    </div>
                    
                    <div id="coupon-results" class="coupons-grid">
                        <div class="empty-state">Enter your basket amount to find available coupons</div>
                    </div>
                </div>
            </div>
        `;
    }

    renderRules() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="rules-container">
                <div class="rules-header">
                    <h2>Association Rules</h2>
                    <p>Discover product relationships and purchasing patterns</p>
                </div>
                
                <div class="rules-filters">
                    <input type="text" id="rule-filter" placeholder="Filter by antecedent...">
                    <button class="btn-primary" onclick="app.loadRules()">Search</button>
                </div>
                
                <div class="rules-content">
                    <table class="rules-table">
                        <thead>
                            <tr>
                                <th>Antecedent</th>
                                <th>→</th>
                                <th>Consequent</th>
                                <th>Support</th>
                                <th>Confidence</th>
                                <th>Lift</th>
                            </tr>
                        </thead>
                        <tbody id="rules-body">
                            <tr>
                                <td colspan="6" style="text-align: center;">Loading rules...</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        
        this.loadRules();
    }

    loadRules() {
        const filter = document.getElementById('rule-filter');
        const filterValue = filter ? filter.value.trim() : '';
        
        let url = '/api/association-rules?min_confidence=0.1&limit=100';
        if (filterValue) url += `&antecedent=${encodeURIComponent(filterValue)}`;
        
        fetch(url)
            .then(response => response.json())
            .then(rules => {
                const tbody = document.getElementById('rules-body');
                if (rules.length === 0) {
                    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No rules found</td></tr>';
                    return;
                }
                
                tbody.innerHTML = rules.map(rule => `
                    <tr>
                        <td>${rule.antecedent.join(', ')}</td>
                        <td>→</td>
                        <td>${rule.consequent.join(', ')}</td>
                        <td>${rule.support.toFixed(4)}</td>
                        <td>${rule.confidence.toFixed(4)}</td>
                        <td>${rule.lift.toFixed(2)}</td>
                    </tr>
                `).join('');
            })
            .catch(e => {
                console.error('Error loading rules:', e);
                document.getElementById('rules-body').innerHTML = 
                    '<tr><td colspan="6" style="text-align: center; color: #e74c3c;">Error loading rules</td></tr>';
            });
    }

    async loadProducts() {
        try {
            let url = '/api/products?limit=200';
            const response = await fetch(url);
            const data = await response.json();
            this.products = data;
            return data;
        } catch (e) {
            console.error('Error loading products:', e);
            return [];
        }
    }

    async loadCategories() {
        try {
            const response = await fetch('/api/categories');
            const data = await response.json();
            this.categories = data.categories;
            return data.categories;
        } catch (e) {
            console.error('Error loading categories:', e);
            return [];
        }
    }
}

const app = new SupermarketApp();
