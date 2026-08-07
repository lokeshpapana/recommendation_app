class SupermarketApp {
    constructor() {
        this.currentSection = 'home';
        this.categories = [];
        this.products = [];
        this.allProducts = [];
        this.cart = [];
        this.wishlist = [];
        this.currentUser = 'guest';
        this.currentProduct = null;
        this.appliedCoupon = null;
        this.searchTimeout = null;
        this.imageObserver = null;
        this.orders = [];
        this.currentUserId = 1;
        this.cartRecommendations = [];
        this.init();
    }

    async init() {
        this.setupLazyLoading();
        this.updateCartCount();
        this.updateWishlistCount();

        try {
            await Promise.all([this.loadProducts(), this.loadCategories(), this.loadOrders()]);
            this.renderHome();
            const ls = document.getElementById("loading-screen");
            if (ls) ls.style.display = "none";
        } catch (e) {
            console.error('Init error:', e);
        }

        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            searchInput.addEventListener('input', () => {
                clearTimeout(this.searchTimeout);
                this.searchTimeout = setTimeout(() => this.doSearch(), 300);
            });
        }

        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                e.target.style.display = 'none';
            }
        });

        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleLogin();
            });
        }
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
        const loader = document.createElement('div');
        loader.className = 'image-loader';
        loader.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        if (placeholder) placeholder.appendChild(loader);

        const tempImg = new Image();
        tempImg.onload = () => {
            imgElement.src = src;
            imgElement.classList.add('loaded');
            if (loader) loader.remove();
        };
        tempImg.onerror = () => {
            imgElement.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect fill="%23f0f0f0" width="100" height="100"/><text fill="%23999" x="50" y="50" text-anchor="middle" dy=".3em">No Image</text></svg>';
            imgElement.classList.add('loaded');
            if (loader) loader.remove();
        };
        tempImg.src = src;
    }

    lazyLoadImage(img) {
        if (this.imageObserver) {
            this.imageObserver.observe(img);
        } else {
            this.loadImage(img.dataset.src, img);
        }
    }

    async loadProducts() {
        try {
            const response = await fetch('/api/products?limit=100');
            const data = await response.json();
            this.allProducts = data.map(p => ({
                id: p.id,
                name: p.name,
                category: p.category,
                price: Math.round(p.price * 0.3 * 100) / 100,
                originalPrice: p.price,
                image_url: p.image_url,
                rating: p.rating || 4.0,
                review_count: p.review_count || 0,
                quantity: this.getQuantity(p.name, p.category)
            }));
            this.products = [...this.allProducts];
            return this.products;
        } catch (e) {
            console.error('Error loading products:', e);
            return [];
        }
    }

    getQuantity(name, category) {
        const quantities = {
            'Bakery': ['500g', '250g', '1 kg', '400g', '200g'],
            'Beverages': ['1 L', '500 ml', '250 ml', '2 L', '750 ml'],
            'Dairy': ['500 ml', '1 L', '200 g', '400 g', '1 kg'],
            'Fruits': ['1 kg', '500 g', '250 g', '4 pcs', '6 pcs'],
            'Personal Care': ['200 ml', '100 ml', '500 ml', '150 g', '75 g'],
            'Snacks': ['200 g', '100 g', '500 g', '50 g', '150 g'],
            'Staples': ['1 kg', '5 kg', '500 g', '2 kg', '10 kg'],
            'Vegetables': ['1 kg', '500 g', '250 g', '4 pcs', '2 pcs']
        };
        const catQty = quantities[category] || ['1 pc', '500 g', '1 kg'];
        const hash = name.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
        return catQty[hash % catQty.length];
    }

    async loadCategories() {
        try {
            const response = await fetch('/api/categories');
            const data = await response.json();
            this.categories = data.categories;
        } catch (e) {
            console.error('Error loading categories:', e);
        }
    }

    async loadOrders() {
        const saved = localStorage.getItem('supermart_orders');
        if (saved) {
            try { this.orders = JSON.parse(saved); } catch (e) { this.orders = []; }
        }
    }

    showSection(section) {
        this.currentSection = section;
        document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));

        const navMap = {
            home: 'home-link',
            products: 'products-link',
            deals: 'deals-link',
            recommendations: 'recommendations-link',
            coupons: 'coupons-link',
            basket: 'basket-link'
        };

        const activeLink = document.getElementById(navMap[section]);
        if (activeLink) activeLink.classList.add('active');

        const content = document.getElementById('content');
        content.innerHTML = '';

        switch (section) {
            case 'home': this.renderHome(); break;
            case 'products': this.renderProductBrowser(); break;
            case 'deals': this.renderDeals(); break;
            case 'recommendations': this.renderRecommendations(); break;
            case 'coupons': this.renderCoupons(); break;
            case 'basket': this.renderBasketSection(); break;
        }
    }

    renderHome() {
        const content = document.getElementById('content');
        const trending = this.allProducts.slice(0, 8);
        const popular = this.allProducts.filter(p => p.rating >= 4.0).slice(0, 8);

        content.innerHTML = `
            <div class="hero-section">
                <div class="hero-content">
                    <h1>Welcome to Supermart</h1>
                    <p>Everything you need, delivered fast</p>
                    <div class="hero-search">
                        <input type="text" id="hero-search" placeholder="Search products..." autocomplete="off">
                        <button onclick="app.doHeroSearch()"><i class="fas fa-search"></i></button>
                    </div>
                </div>
            </div>
            <div class="home-section">
                <div class="section-label"><i class="fas fa-fire"></i> Trending Now</div>
                <div class="products-grid">${trending.map(p => this.renderProductCard(p, 'trending')).join('')}</div>
            </div>
            <div class="home-section">
                <div class="section-label"><i class="fas fa-star"></i> Popular Picks</div>
                <div class="products-grid">${popular.map(p => this.renderProductCard(p, 'popular')).join('')}</div>
            </div>
            <div class="home-section">
                <div class="section-label"><i class="fas fa-lightbulb"></i> Recommended For You</div>
                <div class="products-grid">${this.allProducts.slice(8, 16).map(p => this.renderProductCard(p, 'recommendation')).join('')}</div>
            </div>
        `;

        content.querySelectorAll('img[data-src]').forEach(img => this.lazyLoadImage(img));
    }

    renderProductCard(product, label = null) {
        let badge = '';
        if (label === 'trending') badge = '<span class="badge-trending"><i class="fas fa-fire"></i> Trending</span>';
        else if (label === 'popular') badge = '<span class="badge-popular"><i class="fas fa-star"></i> Popular</span>';
        else if (label === 'recommendation') badge = '<span class="badge-recommended"><i class="fas fa-thumbs-up"></i> Recommended</span>';

        const stars = this.renderStars(product.rating);

        return `
            <div class="product-card" onclick="app.showProductDetailsById('${product.id}')">
                <div class="product-image">
                    <img data-src="${product.image_url}" alt="${product.name}">
                    ${badge}
                </div>
                <div class="product-info">
                    <div class="product-name">${product.name}</div>
                    <div class="product-category">${product.category}</div>
                    <div class="product-quantity"><i class="fas fa-weight-hanging"></i> ${product.quantity}</div>
                    <div class="product-price">
                        <span class="current-price">₹${product.price.toFixed(2)}</span>
                        <span class="original-price">₹${(product.originalPrice * 0.3).toFixed(2)}</span>
                    </div>
                    <div class="product-rating">${stars} <span class="review-count">(${product.review_count})</span></div>
                    <button class="btn-primary add-to-cart-btn" onclick="event.stopPropagation(); app.addToCart('${product.id}')">
                        <i class="fas fa-cart-plus"></i> Add to Cart
                    </button>
                </div>
            </div>
        `;
    }

    renderStars(rating) {
        const full = Math.floor(rating || 0);
        const half = (rating || 0) - full >= 0.5;
        let stars = '';
        for (let i = 0; i < 5; i++) {
            if (i < full) stars += '<i class="fas fa-star"></i>';
            else if (i === full && half) stars += '<i class="fas fa-star-half-alt"></i>';
            else stars += '<i class="far fa-star"></i>';
        }
        return stars;
    }

    renderProductBrowser() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="products-page">
                <div class="products-header">
                    <h2>All Products</h2>
                    <div class="products-toolbar">
                        <div class="sort-controls">
                            <label>Sort by:</label>
                            <select id="sort-select" onchange="app.applyFilters()">
                                <option value="name">Name</option>
                                <option value="price_asc">Price: Low to High</option>
                                <option value="price_desc">Price: High to Low</option>
                                <option value="rating_desc" selected>Avg. Customer Review</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="products-layout">
                    <div class="filters-sidebar" id="filters-sidebar">
                        <h3>Categories</h3>
                        <div class="filter-options">
                            <label class="filter-option">
                                <input type="checkbox" value="all" id="cat-all" onchange="app.applyFilters()">
                                <span>All Categories</span>
                            </label>
                            ${this.categories.map(cat => `
                                <label class="filter-option">
                                    <input type="checkbox" value="${cat}" onchange="app.applyFilters()">
                                    <span>${cat}</span>
                                </label>
                            `).join('')}
                        </div>
                        <h3>Price Range</h3>
                        <div class="price-filter">
                            <input type="number" id="price-min" placeholder="Min" onchange="app.applyFilters()">
                            <span>to</span>
                            <input type="number" id="price-max" placeholder="Max" onchange="app.applyFilters()">
                        </div>
                    </div>
                    <div class="products-main">
                        <div class="products-count" id="products-count"></div>
                        <div class="products-grid" id="products-grid"></div>
                    </div>
                </div>
            </div>
        `;
        this.renderProductsGrid(this.products);
    }

    renderProductsGrid(products) {
        const grid = document.getElementById('products-grid');
        const count = document.getElementById('products-count');
        if (!grid) return;

        if (count) count.textContent = `${products.length} products`;

        grid.innerHTML = products.map(p => this.renderProductCard(p)).join('');
        grid.querySelectorAll('img[data-src]').forEach(img => this.lazyLoadImage(img));
    }

    applyFilters() {
        let filtered = [...this.allProducts];
        const selectedCats = Array.from(document.querySelectorAll('.filter-options input:checked')).map(cb => cb.value);

        if (!selectedCats.includes('all') && selectedCats.length > 0) {
            filtered = filtered.filter(p => selectedCats.includes(p.category));
        }

        const priceMin = parseFloat(document.getElementById('price-min')?.value) || 0;
        const priceMax = parseFloat(document.getElementById('price-max')?.value) || Infinity;
        filtered = filtered.filter(p => p.price >= priceMin && p.price <= priceMax);

        const sortBy = document.getElementById('sort-select')?.value || 'rating_desc';
        switch (sortBy) {
            case 'name': filtered.sort((a, b) => a.name.localeCompare(b.name)); break;
            case 'price_asc': filtered.sort((a, b) => a.price - b.price); break;
            case 'price_desc': filtered.sort((a, b) => b.price - a.price); break;
            case 'rating_desc': filtered.sort((a, b) => b.rating - a.rating); break;
        }

        this.filteredProducts = filtered;
        this.renderProductsGrid(filtered);
    }

    renderDeals() {
        const content = document.getElementById('content');
        const deals = this.allProducts.filter(p => p.price < 100).slice(0, 12);

        content.innerHTML = `
            <div class="deals-page">
                <h2>Today's Deals</h2>
                <div class="products-grid">
                    ${deals.map(p => this.renderProductCard(p, 'deal')).join('')}
                </div>
            </div>
        `;
        content.querySelectorAll('img[data-src]').forEach(img => this.lazyLoadImage(img));
    }

    renderRecommendations() {
        const content = document.getElementById('content');
        const recs = this.allProducts.slice(0, 12);

        content.innerHTML = `
            <div class="recommendations-page">
                <h2>Recommended For You</h2>
                <p class="section-subtitle">Based on your browsing history and purchase patterns</p>
                <div class="products-grid">
                    ${recs.map(p => this.renderProductCard(p, 'recommendation')).join('')}
                </div>
            </div>
        `;
        content.querySelectorAll('img[data-src]').forEach(img => this.lazyLoadImage(img));
    }

    renderCoupons() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="coupons-page">
                <h2>Available Coupons</h2>
                <div class="coupon-finder">
                    <label>Enter your basket total:</label>
                    <input type="number" id="coupon-amount-input" placeholder="Enter amount" value="500" step="0.01">
                    <button class="btn-primary" onclick="app.findCoupons()">Find My Coupons</button>
                </div>
                <div id="coupon-results" class="coupons-grid"></div>
            </div>
        `;
        this.findCoupons();
    }

    async findCoupons() {
        const amount = parseFloat(document.getElementById('coupon-amount-input')?.value) || 500;
        const results = document.getElementById('coupon-results');
        if (!results) return;

        results.innerHTML = '<div class="loading">Finding best coupons for you...</div>';

        try {
            const response = await fetch(`/api/coupons?total_amount=${amount}`);
            const data = await response.json();

            if (data.available_coupons.length === 0) {
                results.innerHTML = '<div class="alert alert-info">No coupons available for this amount. Try a higher basket total.</div>';
                return;
            }

            results.innerHTML = data.available_coupons.map(coupon => `
                <div class="coupon-card-interactive">
                    <div class="coupon-left">
                        <div class="coupon-code-badge">${coupon.code}</div>
                        <div class="coupon-description">${coupon.description}</div>
                        <div class="coupon-type">${coupon.type === 'percentage' ? `${coupon.discount_value}% OFF` : coupon.type === 'fixed' ? `₹${coupon.discount_value} OFF` : 'Special Offer'}</div>
                    </div>
                    <div class="coupon-right">
                        <div class="coupon-savings">Save ₹${coupon.estimated_savings.toFixed(2)}</div>
                        <button class="btn-primary" onclick="app.saveCoupon('${coupon.code}')">Apply Coupon</button>
                    </div>
                </div>
            `).join('');
        } catch (e) {
            results.innerHTML = '<div class="alert alert-error">Error loading coupons.</div>';
        }
    }

    saveCoupon(code) {
        this.appliedCoupon = { code, type: 'percentage', discount_value: 10 };
        alert(`Coupon ${code} applied! You'll save 10% on your order.`);
    }

    renderBasketSection() {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="basket-section-page">
                <h2>Basket Completion</h2>
                <p>Add items to your basket and get AI-powered recommendations for what else you might need.</p>
                <div class="basket-input-area">
                    <input type="text" id="basket-item-input" placeholder="Type item name..." list="basket-suggestions">
                    <datalist id="basket-suggestions">${this.allProducts.map(p => `<option value="${p.name}">`).join('')}</datalist>
                    <button class="btn-primary" onclick="app.addToBasket()">Add to Basket</button>
                </div>
                <div id="basket-items-list" class="basket-items-list"></div>
                <div id="basket-results"></div>
            </div>
        `;
    }

    addToBasket() {
        const input = document.getElementById('basket-item-input');
        if (!input || !input.value) return;
        const itemName = input.value;
        const product = this.allProducts.find(p => p.name.toLowerCase().includes(itemName.toLowerCase()));
        if (product) {
            this.addToCart(product.id);
            input.value = '';
        }
    }

    /* ==================== CART ==================== */
    async addToCart(productId) {
        const product = this.allProducts.find(p => p.id === productId);
        if (!product) return;

        const existing = this.cart.find(item => item.id === productId);
        if (existing) {
            existing.quantity++;
        } else {
            this.cart.push({ ...product, quantity: 1 });
        }

        this.updateCartCount();
        this.showCartModal();
        await this.loadCartRecommendations();
    }

    async loadCartRecommendations() {
        if (this.cart.length === 0) {
            this.cartRecommendations = [];
            return;
        }

        const itemNames = this.cart.map(item => item.name);
        try {
            const response = await fetch('/api/cart-recommendations', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(itemNames)
            });
            const data = await response.json();
            this.cartRecommendations = data.recommended_items || [];
            this.renderCartRecommendations();
        } catch (e) {
            console.error('Error loading cart recommendations:', e);
        }
    }

    renderCartRecommendations() {
        const container = document.getElementById('cart-recommendations');
        if (!container) return;

        if (this.cartRecommendations.length === 0) {
            container.innerHTML = '';
            container.style.display = 'none';
            return;
        }

        container.style.display = 'block';
        container.innerHTML = `
            <div class="cart-recommendations">
                <h3><i class="fas fa-magic"></i> Frequently Bought Together (AI Recommended)</h3>
                <div class="cart-rec-grid">
                    ${this.cartRecommendations.map(p => `
                        <div class="product-card" onclick="app.showProductDetailsById('${p.id}')">
                            <div class="product-image">
                                <img data-src="${p.image_url}" alt="${p.name}">
                            </div>
                            <div class="product-info">
                                <div class="product-name">${p.name}</div>
                                <div class="product-quantity"><i class="fas fa-weight-hanging"></i> ${this.getQuantity(p.name, p.category)}</div>
                                <div class="product-price"><span class="current-price">₹${(p.price * 0.3).toFixed(2)}</span></div>
                                <button class="btn-primary add-to-cart-btn" onclick="event.stopPropagation(); app.addToCart('${p.id}')">
                                    <i class="fas fa-plus"></i> Add
                                </button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
        container.querySelectorAll('img[data-src]').forEach(img => this.lazyLoadImage(img));
    }

    removeFromCart(productId) {
        this.cart = this.cart.filter(item => item.id !== productId);
        this.updateCartCount();
        this.renderCartItems();
        this.loadCartRecommendations();
    }

    updateCartQuantity(productId, delta) {
        const item = this.cart.find(i => i.id === productId);
        if (item) {
            item.quantity = Math.max(1, item.quantity + delta);
            this.renderCartItems();
        }
    }

    updateCartCount() {
        const count = this.cart.reduce((sum, item) => sum + item.quantity, 0);
        const badge = document.getElementById('cart-count');
        if (badge) badge.textContent = count;
    }

    toggleCart() {
        const modal = document.getElementById('cart-modal');
        if (modal) {
            if (modal.style.display === 'block') {
                modal.style.display = 'none';
            } else {
                this.showCartModal();
            }
        }
    }

    showCartModal() {
        const modal = document.getElementById('cart-modal');
        if (modal) {
            modal.style.display = 'block';
            this.renderCartItems();
            this.loadCartRecommendations();
        }
    }

    hideCartModal() {
        const modal = document.getElementById('cart-modal');
        if (modal) modal.style.display = 'none';
    }

    renderCartItems() {
        const container = document.getElementById('cart-items');
        const empty = document.getElementById('cart-empty');
        const totalSection = document.getElementById('cart-total');
        const checkoutBtn = document.getElementById('checkout-btn');
        const couponSection = document.getElementById('coupon-section');

        if (!container) return;

        if (this.cart.length === 0) {
            if (empty) empty.style.display = 'block';
            if (totalSection) totalSection.style.display = 'none';
            if (checkoutBtn) checkoutBtn.style.display = 'none';
            if (couponSection) couponSection.style.display = 'none';
            const rec = document.getElementById('cart-recommendations');
            if (rec) rec.style.display = 'none';
            return;
        }

        if (empty) empty.style.display = 'none';
        if (totalSection) totalSection.style.display = 'block';
        if (checkoutBtn) checkoutBtn.style.display = 'block';
        if (couponSection) couponSection.style.display = 'block';

        const subtotal = this.cart.reduce((total, item) => total + item.price * item.quantity, 0);
        let discountAmount = 0;
        if (this.appliedCoupon) {
            if (this.appliedCoupon.type === 'percentage') {
                discountAmount = subtotal * this.appliedCoupon.discount_value / 100;
            } else if (this.appliedCoupon.type === 'fixed') {
                discountAmount = Math.min(this.appliedCoupon.discount_value, subtotal);
            }
        }

        const taxable = subtotal - discountAmount;
        const tax = taxable * 0.05;
        const grandTotal = subtotal - discountAmount + tax;

        if (document.getElementById('cart-subtotal')) document.getElementById('cart-subtotal').textContent = `₹${subtotal.toFixed(2)}`;
        if (document.getElementById('cart-discount')) document.getElementById('cart-discount').textContent = `-₹${discountAmount.toFixed(2)}`;
        if (document.getElementById('cart-tax')) document.getElementById('cart-tax').textContent = `₹${tax.toFixed(2)}`;
        if (document.getElementById('cart-grand-total')) document.getElementById('cart-grand-total').textContent = `₹${grandTotal.toFixed(2)}`;

        container.innerHTML = this.cart.map(item => `
            <div class="cart-item" data-id="${item.id}">
                <div class="item-image"><img data-src="${item.image_url}" alt="${item.name}"></div>
                <div class="item-info">
                    <h4>${item.name}</h4>
                    <p class="item-price">₹${item.price.toFixed(2)} <small>(${item.quantity})</small></p>
                </div>
                <div class="item-quantity">
                    <button onclick="app.updateCartQuantity('${item.id}', -1)">-</button>
                    <span>${item.quantity}</span>
                    <button onclick="app.updateCartQuantity('${item.id}', 1)">+</button>
                </div>
                <div class="item-total">₹${(item.price * item.quantity).toFixed(2)}</div>
                <button class="remove-btn" onclick="app.removeFromCart('${item.id}')"><i class="fas fa-times"></i></button>
            </div>
        `).join('');

        container.querySelectorAll('img[data-src]').forEach(img => this.lazyLoadImage(img));
    }

    proceedToCheckout() {
        if (this.cart.length === 0) {
            alert('Your cart is empty!');
            return;
        }
        this.hideCartModal();
        this.showCheckoutModal();
    }

    showCheckoutModal() {
        const modal = document.getElementById('checkout-modal');
        if (modal) {
            modal.style.display = 'block';
            this.renderCheckout();
        }
    }

    hideCheckoutModal() {
        const modal = document.getElementById('checkout-modal');
        if (modal) modal.style.display = 'none';
    }

    renderCheckout() {
        const content = document.getElementById('checkout-content');
        if (!content) return;

        const subtotal = this.cart.reduce((total, item) => total + item.price * item.quantity, 0);
        let discountAmount = 0;
        if (this.appliedCoupon) {
            if (this.appliedCoupon.type === 'percentage') {
                discountAmount = subtotal * this.appliedCoupon.discount_value / 100;
            } else if (this.appliedCoupon.type === 'fixed') {
                discountAmount = Math.min(this.appliedCoupon.discount_value, subtotal);
            }
        }
        const tax = (subtotal - discountAmount) * 0.05;
        const grandTotal = subtotal - discountAmount + tax;

        content.innerHTML = `
            <div class="checkout-simple">
                <div class="checkout-summary">
                    <h3><i class="fas fa-receipt"></i> Order Summary</h3>
                    <div class="checkout-items">
                        ${this.cart.map(item => `
                            <div class="checkout-item-row">
                                <span>${item.name} x${item.quantity}</span>
                                <span>₹${(item.price * item.quantity).toFixed(2)}</span>
                            </div>
                        `).join('')}
                    </div>
                    <div class="checkout-totals">
                        <div class="total-row"><span>Subtotal:</span><span>₹${subtotal.toFixed(2)}</span></div>
                        <div class="total-row"><span>Discount:</span><span class="discount">-₹${discountAmount.toFixed(2)}</span></div>
                        <div class="total-row"><span>Tax (5%):</span><span>₹${tax.toFixed(2)}</span></div>
                        <div class="total-row grand"><span>Total:</span><span>₹${grandTotal.toFixed(2)}</span></div>
                    </div>
                    <button class="btn-pay-now" id="pay-now-btn" onclick="app.processPayment()">
                        <i class="fas fa-lock"></i> Pay ₹${grandTotal.toFixed(2)} & Place Order
                    </button>
                </div>
            </div>
            <div id="payment-result" style="display: none;"></div>
        `;
    }

    async processPayment() {
        const payBtn = document.getElementById('pay-now-btn');
        if (payBtn) {
            payBtn.disabled = true;
            payBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
        }

        const subtotal = this.cart.reduce((total, item) => total + item.price * item.quantity, 0);
        const discount = this.appliedCoupon ? (this.appliedCoupon.type === 'percentage' ? subtotal * this.appliedCoupon.discount_value / 100 : Math.min(this.appliedCoupon.discount_value, subtotal)) : 0;
        const tax = (subtotal - discount) * 0.05;
        const grandTotal = subtotal - discount + tax;

        try {
            const response = await fetch('/api/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: this.currentUserId,
                    payment_method: 'upi',
                    total_amount: grandTotal,
                    coupon_code: this.appliedCoupon?.code || null
                })
            });
            const result = await response.json();

            if (result.status === 'success') {
                const orderId = result.order_id;
                const trackingNumber = 'TRK' + Math.floor(Math.random() * 900000) + 100000;

                const order = {
                    id: orderId,
                    date: new Date().toISOString().split('T')[0],
                    total: grandTotal,
                    status: 'Processing',
                    items: this.cart.map(c => c.name + ' x' + c.quantity),
                    tracking: trackingNumber,
                    payment_method: 'UPI'
                };
                this.orders.unshift(order);
                this.saveOrders();

                this.cart = [];
                this.appliedCoupon = null;
                this.updateCartCount();
                this.hideCheckoutModal();

                this.showOrderConfirmation(order, trackingNumber);
            } else {
                throw new Error(result.message || 'Payment failed');
            }
        } catch (e) {
            if (payBtn) {
                payBtn.disabled = false;
                payBtn.innerHTML = '<i class="fas fa-lock"></i> Pay Now';
            }
            const resultDiv = document.getElementById('payment-result');
            if (resultDiv) {
                resultDiv.style.display = 'block';
                resultDiv.innerHTML = `<div class="payment-error"><i class="fas fa-exclamation-circle"></i><h3>Payment Failed</h3><p>${e.message}</p></div>`;
            }
        }
    }

    showOrderConfirmation(order, trackingNumber) {
        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="order-confirmation">
                <div class="confirmation-icon"><i class="fas fa-check-circle"></i></div>
                <h2>Order Placed Successfully!</h2>
                <p class="order-number">Order #${order.id}</p>
                <div class="confirmation-details">
                    <div class="detail-row"><span>Tracking Number:</span><strong>${trackingNumber}</strong></div>
                    <div class="detail-row"><span>Total Paid:</span><strong>₹${order.total.toFixed(2)}</strong></div>
                    <div class="detail-row"><span>Payment Method:</span><strong>UPI</strong></div>
                    <div class="detail-row"><span>Estimated Delivery:</strong><strong>2-3 business days</strong></div>
                </div>
                <div class="confirmation-items">
                    <h4>Items Ordered:</h4>
                    <ul>${order.items.map(i => `<li>${i}</li>`).join('')}</ul>
                </div>
                <button class="btn-primary" onclick="app.showSection('home')"><i class="fas fa-shopping-bag"></i> Continue Shopping</button>
                <button class="btn-secondary" onclick="app.showOrderHistory()"><i class="fas fa-history"></i> View Order History</button>
            </div>
        `;
    }

    showOrderHistory() {
        const content = document.getElementById('content');
        if (this.orders.length === 0) {
            content.innerHTML = '<div class="empty-state"><i class="fas fa-box-open"></i><h3>No orders yet</h3><p>Start shopping to see your order history here.</p></div>';
            return;
        }

        content.innerHTML = `
            <div class="order-history">
                <h2><i class="fas fa-history"></i> Order History</h2>
                ${this.orders.map(order => `
                    <div class="order-history-item">
                        <div class="order-history-header">
                            <span class="order-id">Order #${order.id}</span>
                            <span class="order-status-${order.status.toLowerCase()}">${order.status}</span>
                        </div>
                        <div class="order-history-details">
                            <span><i class="fas fa-calendar"></i> ${order.date}</span>
                            <span><i class="fas fa-truck"></i> ${order.tracking}</span>
                            <span><i class="fas fa-rupee-sign"></i> ${order.total.toFixed(2)}</span>
                        </div>
                        <div class="order-history-items">${order.items.join(', ')}</div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    /* ==================== PRODUCT DETAILS ==================== */
    async showProductDetailsById(productId) {
        const product = this.allProducts.find(p => p.id === productId);
        if (!product) return;
        this.showProductDetails(product);
    }

    showProductDetails(product) {
        const modal = document.getElementById('product-modal');
        const details = document.getElementById('product-details');
        if (!modal || !details) return;

        const stars = this.renderStars(product.rating);
        const similar = this.allProducts.filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);

        details.innerHTML = `
            <div class="product-detail-container">
                <div class="product-detail-image">
                    <img src="${product.image_url}" alt="${product.name}" style="width:100%;max-height:350px;object-fit:contain;border-radius:8px;">
                </div>
                <div class="product-detail-info">
                    <h2>${product.name}</h2>
                    <div class="product-category">${product.category}</div>
                    <div class="product-rating">${stars} <span>(${product.review_count} reviews)</span></div>
                    <div class="product-detail-price">
                        <span class="current-price">₹${product.price.toFixed(2)}</span>
                        <span class="original-price">₹${(product.originalPrice * 0.3).toFixed(2)}</span>
                        <span class="discount-badge">20% OFF</span>
                    </div>
                    <div class="product-detail-quantity"><i class="fas fa-weight-hanging"></i> ${product.quantity}</div>
                    <p class="product-description">Premium quality ${product.category.toLowerCase()} product. Fresh and delivered to your doorstep.</p>
                    <button class="btn-primary btn-lg" onclick="app.addToCart('${product.id}'); app.hideProductModal();">
                        <i class="fas fa-cart-plus"></i> Add to Cart
                    </button>
                </div>
            </div>
            ${similar.length > 0 ? `
                <div class="similar-products">
                    <h3>Similar Products</h3>
                    <div class="products-grid">${similar.map(p => this.renderProductCard(p)).join('')}</div>
                </div>
            ` : ''}
        `;

        modal.style.display = 'block';
        details.querySelectorAll('img[data-src]').forEach(img => this.lazyLoadImage(img));
    }

    hideProductModal() {
        const modal = document.getElementById('product-modal');
        if (modal) modal.style.display = 'none';
    }

    /* ==================== SEARCH ==================== */
    doSearch() {
        const query = document.getElementById('search-input').value.trim().toLowerCase();
        if (!query) return;

        const matches = this.allProducts.filter(p =>
            p.name.toLowerCase().includes(query) || p.category.toLowerCase().includes(query)
        );

        const content = document.getElementById('content');
        content.innerHTML = `
            <div class="search-results">
                <h2>Search Results for "${query}"</h2>
                <p>${matches.length} products found</p>
                <div class="products-grid">${matches.map(p => this.renderProductCard(p)).join('')}</div>
            </div>
        `;
        content.querySelectorAll('img[data-src]').forEach(img => this.lazyLoadImage(img));
    }

    doHeroSearch() {
        const query = document.getElementById('hero-search').value.trim();
        if (query) {
            document.getElementById('search-input').value = query;
            this.doSearch();
        }
    }

    /* ==================== USER ==================== */
    handleLogin() {
        const username = document.getElementById('username').value;
        if (username) {
            this.currentUser = username;
            this.currentUserId = Math.abs(this.hashCode(username) % 9000) + 1000;
            const label = document.getElementById('user-label');
            if (label) label.textContent = username.substring(0, 15);
        }
        this.hideLoginModal();
    }

    toggleAccount() {
        const modal = document.getElementById('login-modal');
        if (modal) modal.style.display = 'block';
    }

    hideLoginModal() {
        const modal = document.getElementById('login-modal');
        if (modal) modal.style.display = 'none';
    }

    showRegisterForm() {
        alert('Registration successful! You are now signed in.');
        this.hideLoginModal();
    }

    hashCode(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash;
    }

    /* ==================== ORDERS ==================== */
    saveOrders() {
        try { localStorage.setItem('supermart_orders', JSON.stringify(this.orders)); } catch (e) {}
    }

    showOrders() {
        const modal = document.getElementById('orders-modal');
        const list = document.getElementById('orders-list');
        if (!modal || !list) return;

        if (this.orders.length === 0) {
            list.innerHTML = '<div class="empty-state"><i class="fas fa-box-open"></i><p>No orders yet</p></div>';
        } else {
            list.innerHTML = this.orders.map(order => `
                <div class="order-history-item">
                    <div class="order-history-header">
                        <span>Order #${order.id}</span>
                        <span class="order-status-${order.status.toLowerCase()}">${order.status}</span>
                    </div>
                    <div class="order-history-details">
                        <span>${order.date}</span>
                        <span>₹${order.total.toFixed(2)}</span>
                        <span>${order.tracking}</span>
                    </div>
                    <div class="order-history-items">${order.items.join(', ')}</div>
                </div>
            `).join('');
        }
        modal.style.display = 'block';
    }

    hideOrdersModal() {
        const modal = document.getElementById('orders-modal');
        if (modal) modal.style.display = 'none';
    }

    /* ==================== WISHLIST ==================== */
    toggleWishlistItem(productId) {
        const idx = this.wishlist.indexOf(productId);
        if (idx > -1) {
            this.wishlist.splice(idx, 1);
        } else {
            this.wishlist.push(productId);
        }
        this.updateWishlistCount();
    }

    updateWishlistCount() {
        const badge = document.getElementById('wishlist-count');
        if (badge) badge.textContent = this.wishlist.length;
    }
}

const app = new SupermarketApp();
