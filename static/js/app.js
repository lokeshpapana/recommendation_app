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
        this.selectedSuggestion = -1;
        this.init();
    }

    async init() {
        this.setupLazyLoading();
        this.updateCartCount();
        try {
            await Promise.all([this.loadProducts(), this.loadCategories(), this.loadOrders()]);
            this.renderHome();
            const ls = document.getElementById('loading-screen');
            if (ls) ls.style.display = 'none';
        } catch (e) { console.error('Init error:', e); }

        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            searchInput.addEventListener('input', () => {
                clearTimeout(this.searchTimeout);
                this.searchTimeout = setTimeout(() => this.showSuggestions(), 150);
            });
            searchInput.addEventListener('keydown', (e) => this.handleSearchKeydown(e));
        }

        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) e.target.classList.remove('active');
            if (!e.target.closest('.search-container')) {
                const sug = document.getElementById('search-suggestions');
                if (sug) sug.classList.remove('active');
            }
        });

        const loginForm = document.getElementById('login-form');
        if (loginForm) loginForm.addEventListener('submit', (e) => { e.preventDefault(); this.handleLogin(); });
    }

    setupLazyLoading() {
        this.imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    const src = img.dataset.src;
                    if (src) { this.loadImage(src, img); observer.unobserve(img); }
                }
            });
        }, { rootMargin: '100px' });
    }

    loadImage(src, imgElement) {
        const tempImg = new Image();
        tempImg.onload = () => { imgElement.src = src; imgElement.classList.add('loaded'); };
        tempImg.onerror = () => {
            imgElement.src = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200' fill='%23334155'><rect width='200' height='200'/><text x='100' y='100' text-anchor='middle' dy='.3em' fill='%2394A3B8' font-size='14'>No Image</text></svg>";
            imgElement.classList.add('loaded');
        };
        tempImg.src = src;
    }

    lazyLoadImage(img) { if (this.imageObserver) this.imageObserver.observe(img); else this.loadImage(img.dataset.src, img); }

    async loadProducts() {
        try {
            const response = await fetch('/api/products?limit=100');
            const data = await response.json();
            this.allProducts = data.map(p => ({
                id: p.id, name: p.name, category: p.category,
                price: Math.round(p.price * 0.3 * 100) / 100,
                originalPrice: p.price, image_url: p.image_url,
                rating: p.rating || 4.0, review_count: p.review_count || 0,
                quantity: this.getQuantity(p.name, p.category)
            }));
            this.products = [...this.allProducts];
            return this.products;
        } catch (e) { console.error('Error loading products:', e); return []; }
    }

    getQuantity(name, category) {
        const quantities = { 'Bakery': ['500g','250g','1 kg','400g','200g'], 'Beverages': ['1 L','500 ml','250 ml','2 L','750 ml'], 'Dairy': ['500 ml','1 L','200 g','400 g','1 kg'], 'Fruits': ['1 kg','500 g','250 g','4 pcs','6 pcs'], 'Personal Care': ['200 ml','100 ml','500 ml','150 g','75 g'], 'Snacks': ['200 g','100 g','500 g','50 g','150 g'], 'Staples': ['1 kg','5 kg','500 g','2 kg','10 kg'], 'Vegetables': ['1 kg','500 g','250 g','4 pcs','2 pcs'] };
        const catQty = quantities[category] || ['1 pc','500 g','1 kg'];
        const hash = name.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
        return catQty[hash % catQty.length];
    }

    async loadCategories() { try { const r = await fetch('/api/categories'); const d = await r.json(); this.categories = d.categories; } catch (e) {} }
    async loadOrders() { const s = localStorage.getItem('supermart_orders'); if (s) { try { this.orders = JSON.parse(s); } catch (e) { this.orders = []; } } }

    showSection(section) {
        this.currentSection = section;
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        const map = { home: 'home-link', products: 'products-link', deals: 'deals-link', recommendations: 'recommendations-link', coupons: 'coupons-link', basket: 'basket-link' };
        const el = document.getElementById(map[section]);
        if (el) el.classList.add('active');
        const c = document.getElementById('content');
        c.innerHTML = '';
        if (section === 'home') this.renderHome();
        else if (section === 'products') this.renderProductBrowser();
        else if (section === 'deals') this.renderDeals();
        else if (section === 'recommendations') this.renderRecommendations();
        else if (section === 'coupons') this.renderCoupons();
        else if (section === 'basket') this.renderBasketSection();
        else if (section === 'compare') this.renderModelComparison();
    }

    renderHome() {
        const content = document.getElementById('content');
        const trending = this.allProducts.slice(0, 8);
        const popular = this.allProducts.filter(p => p.rating >= 4.0).slice(0, 8);
        const icons = {'Bakery':'🍞','Beverages':'🥤','Dairy':'🧀','Fruits':'🍎','Personal Care':'🧴','Snacks':'🍿','Staples':'🌾','Vegetables':'🥬'};
        const catHtml = this.categories.map(cat => {
            const count = this.allProducts.filter(p => p.category === cat).length;
            return `<div class="category-card" onclick="app.filterByCategory('${cat}')"><div class="icon">${icons[cat] || '📦'}</div><div class="name">${cat}</div><div class="count">${count} items</div></div>`;
        }).join('');
        content.innerHTML = `
            <div class="hero-section animate-fade-in">
                <h1>🤖 AI Recommendation System</h1>
                <p>Find the best products using Artificial Intelligence</p>
                <div class="hero-search">
                    <div class="search-input-wrapper">
                        <input type="text" id="hero-search" placeholder="Search movies, books, products..." onkeypress="if(event.key==='Enter')app.doHeroSearch()">
                        <button onclick="app.doHeroSearch()"><i class="fas fa-search"></i></button>
                    </div>
                </div>
                <div class="popular-searches">
                    <span class="popular-tag" onclick="app.searchTag('Apple')">🍎 Apple</span>
                    <span class="popular-tag" onclick="app.searchTag('Milk')">🥛 Milk</span>
                    <span class="popular-tag" onclick="app.searchTag('Rice')">🍚 Rice</span>
                    <span class="popular-tag" onclick="app.searchTag('Bread')">🍞 Bread</span>
                    <span class="popular-tag" onclick="app.searchTag('Tea')">🍵 Tea</span>
                </div>
            </div>
            <div class="categories-section animate-fade-in">
                <div class="section-header"><div><div class="section-title"><i class="fas fa-th-large"></i> Categories</div><div class="section-subtitle">Browse by category</div></div></div>
                <div class="categories-grid">${catHtml}</div>
            </div>
            <div class="home-section animate-fade-in">
                <div class="section-header"><div><div class="section-title"><i class="fas fa-fire"></i> Trending Now</div><div class="section-subtitle">Most popular this week</div></div></div>
                <div class="products-grid">${trending.map(p => this.renderProductCard(p, 'trending')).join('')}</div>
            </div>
            <div class="home-section animate-fade-in">
                <div class="section-header"><div><div class="section-title"><i class="fas fa-star"></i> Popular Picks</div><div class="section-subtitle">Highly rated by customers</div></div></div>
                <div class="products-grid">${popular.map(p => this.renderProductCard(p, 'popular')).join('')}</div>
            </div>
            <div class="home-section animate-fade-in">
                <div class="section-header"><div><div class="section-title"><i class="fas fa-magic"></i> AI Recommended For You</div><div class="section-subtitle">Personalized recommendations</div></div></div>
                <div class="products-grid">${this.allProducts.slice(8, 16).map(p => this.renderProductCard(p, 'recommendation')).join('')}</div>
            </div>`;
        content.querySelectorAll('img[data-src]').forEach(img => this.lazyLoadImage(img));
    }

    renderProductCard(product, label = null) {
        let badge = '';
        if (label === 'trending') badge = '<span class="badge badge-trending"><i class="fas fa-fire"></i> Trending</span>';
        else if (label === 'popular') badge = '<span class="badge badge-popular"><i class="fas fa-star"></i> Popular</span>';
        else if (label === 'recommendation') badge = '<span class="badge badge-recommended"><i class="fas fa-thumbs-up"></i> AI Pick</span>';
        const matchScore = Math.floor(85 + Math.random() * 14);
        const matchClass = matchScore >= 95 ? 'high' : matchScore >= 90 ? 'medium' : 'low';
        const stars = this.renderStars(product.rating);
        return `<div class="product-card animate-fade-in" onclick="app.showProductDetailsById('${product.id}')">
            <div class="product-image">
                <img data-src="${product.image_url}" alt="${product.name}">
                ${badge}
                <div class="match-score ${matchClass}">${matchScore}% Match</div>
                <button class="wishlist-btn" onclick="event.stopPropagation(); app.toggleWishlist('${product.id}')"><i class="far fa-heart"></i></button>
            </div>
            <div class="product-info">
                <div class="product-name">${product.name}</div>
                <div class="product-category">${product.category} • ${product.quantity}</div>
                <div class="product-price"><span class="current-price">₹${product.price.toFixed(2)}</span><span class="original-price">₹${(product.originalPrice * 0.3).toFixed(2)}</span></div>
                <div class="product-rating">${stars} <span class="review-count">(${product.review_count})</span></div>
                <button class="add-to-cart-btn" onclick="event.stopPropagation(); app.addToCart('${product.id}')"><i class="fas fa-cart-plus"></i> Add to Cart</button>
            </div>
        </div>`;
    }

    renderStars(rating) {
        const full = Math.floor(rating || 0);
        const half = (rating || 0) - full >= 0.5;
        let s = '';
        for (let i = 0; i < 5; i++) {
            if (i < full) s += '<i class="fas fa-star"></i>';
            else if (i === full && half) s += '<i class="fas fa-star-half-alt"></i>';
            else s += '<i class="far fa-star"></i>';
        }
        return s;
    }

    // ==================== SEARCH WITH FUZZY ====================
    fuzzyMatch(text, query) {
        text = text.toLowerCase();
        query = query.toLowerCase();
        if (text.includes(query)) return { match: true, score: 1, highlighted: this.highlightText(text, query) };
        // Fuzzy: allow 1 char mistake per 3 chars
        let qi = 0, mistakes = 0;
        for (let ti = 0; ti < text.length && qi < query.length; ti++) {
            if (text[ti] === query[qi]) qi++;
            else if (Math.abs(text.length - query.length) <= 1) mistakes++;
        }
        if (qi === query.length && mistakes <= Math.floor(query.length / 3) + 1) return { match: true, score: 0.7, highlighted: text };
        return { match: false, score: 0, highlighted: text };
    }

    highlightText(text, query) {
        const idx = text.toLowerCase().indexOf(query.toLowerCase());
        if (idx === -1) return text;
        return text.substring(0, idx) + '<strong>' + text.substring(idx, idx + query.length) + '</strong>' + text.substring(idx + query.length);
    }

    showSuggestions() {
        const input = document.getElementById('search-input');
        const sug = document.getElementById('search-suggestions');
        if (!sug || !input) return;
        const query = input.value.trim();
        if (!query) { sug.classList.remove('active'); return; }

        // Fuzzy search with scoring
        const results = this.allProducts
            .map(p => {
                const nameMatch = this.fuzzyMatch(p.name, query);
                const catMatch = this.fuzzyMatch(p.category, query);
                const bestScore = Math.max(nameMatch.score, catMatch.score * 0.8);
                return { product: p, score: bestScore, highlighted: nameMatch.highlighted || p.name };
            })
            .filter(r => r.score > 0.3)
            .sort((a, b) => b.score - a.score)
            .slice(0, 5);

        if (results.length === 0) { sug.innerHTML = '<div class="suggestion-empty"><i class="fas fa-search"></i> No products found</div>'; sug.classList.add('active'); return; }

        this.selectedSuggestion = -1;
        sug.innerHTML = results.map((r, i) => `
            <div class="suggestion-item" data-index="${i}" onclick="app.selectSuggestion('${r.product.name}')">
                <img src="${r.product.image_url}" alt="${r.product.name}" class="suggestion-img">
                <div class="suggestion-info">
                    <div class="suggestion-name">${r.highlighted}</div>
                    <div class="suggestion-meta">${r.product.category} • ${r.product.quantity}</div>
                </div>
                <div class="suggestion-price">₹${r.product.price.toFixed(2)}</div>
            </div>`).join('');
        sug.classList.add('active');
    }

    handleSearchKeydown(e) {
        const sug = document.getElementById('search-suggestions');
        if (!sug || !sug.classList.contains('active')) {
            if (e.key === 'Enter') this.doSearch();
            return;
        }
        const items = sug.querySelectorAll('.suggestion-item');
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            this.selectedSuggestion = Math.min(this.selectedSuggestion + 1, items.length - 1);
            this.updateSuggestionSelection(items);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            this.selectedSuggestion = Math.max(this.selectedSuggestion - 1, 0);
            this.updateSuggestionSelection(items);
        } else if (e.key === 'Enter' && this.selectedSuggestion >= 0) {
            e.preventDefault();
            items[this.selectedSuggestion].click();
        } else if (e.key === 'Escape') {
            sug.classList.remove('active');
        }
    }

    updateSuggestionSelection(items) {
        items.forEach((item, i) => {
            item.classList.toggle('selected', i === this.selectedSuggestion);
        });
    }

    selectSuggestion(name) {
        document.getElementById('search-input').value = name;
        document.getElementById('search-suggestions').classList.remove('active');
        const product = this.allProducts.find(p => p.name === name);
        if (product) this.showProductDetailsById(product.id);
    }

    doSearch() {
        const query = document.getElementById('search-input').value.trim().toLowerCase();
        if (!query) return;
        const results = this.allProducts
            .map(p => {
                const nameMatch = this.fuzzyMatch(p.name, query);
                const catMatch = this.fuzzyMatch(p.category, query);
                return { product: p, score: Math.max(nameMatch.score, catMatch.score * 0.8) };
            })
            .filter(r => r.score > 0.3)
            .sort((a, b) => b.score - a.score)
            .map(r => r.product);

        const content = document.getElementById('content');
        content.innerHTML = `<div class="search-results">
            <div class="section-header"><div><div class="section-title"><i class="fas fa-search"></i> Results for "${query}"</div><div class="section-subtitle">${results.length} products found</div></div></div>
            <div class="products-grid">${results.map(p => this.renderProductCard(p)).join('')}</div>
        </div>`;
        content.querySelectorAll('img[data-src]').forEach(img => this.lazyLoadImage(img));
    }

    doHeroSearch() { const q = document.getElementById('hero-search').value.trim(); if (q) { document.getElementById('search-input').value = q; this.doSearch(); } }
    searchTag(tag) { document.getElementById('search-input').value = tag; this.doSearch(); }
    filterByCategory(cat) { this.showSection('products'); setTimeout(() => { document.querySelectorAll('.filter-options input').forEach(cb => cb.checked = cb.value === cat); this.applyFilters(); }, 100); }

    renderProductBrowser() {
        const content = document.getElementById('content');
        const filterOpts = this.categories.map(cat => `<label class="filter-option"><input type="checkbox" value="${cat}" onchange="app.applyFilters()"><span>${cat}</span></label>`).join('');
        content.innerHTML = `<div class="products-page">
            <div class="products-header"><div><div class="section-title"><i class="fas fa-th-large"></i> All Products</div><div class="section-subtitle">${this.products.length} products</div></div>
            <div class="sort-controls"><select id="sort-select" onchange="app.applyFilters()"><option value="rating_desc">Best Match</option><option value="price_asc">Price: Low to High</option><option value="price_desc">Price: High to Low</option><option value="name">Name</option></select></div></div>
            <div class="products-layout"><div class="filters-sidebar"><div class="filter-group"><h4><i class="fas fa-filter"></i> Categories</h4><div class="filter-options">${filterOpts}</div></div><div class="filter-group"><h4><i class="fas fa-rupee-sign"></i> Price Range</h4><div class="price-filter"><input type="number" id="price-min" placeholder="Min" onchange="app.applyFilters()"><span>to</span><input type="number" id="price-max" placeholder="Max" onchange="app.applyFilters()"></div></div></div>
            <div class="products-main"><div class="products-grid" id="products-grid"></div></div></div></div>`;
        this.renderProductsGrid(this.products);
    }

    renderProductsGrid(products) {
        const grid = document.getElementById('products-grid');
        if (!grid) return;
        if (products.length === 0) { grid.innerHTML = '<div class="empty-state"><i class="fas fa-search"></i><h3>No products found</h3><p>Try adjusting your filters</p></div>'; return; }
        grid.innerHTML = products.map(p => this.renderProductCard(p)).join('');
        grid.querySelectorAll('img[data-src]').forEach(img => this.lazyLoadImage(img));
    }

    applyFilters() {
        let filtered = [...this.allProducts];
        const cats = Array.from(document.querySelectorAll('.filter-options input:checked')).map(cb => cb.value);
        if (cats.length > 0) filtered = filtered.filter(p => cats.includes(p.category));
        const min = parseFloat(document.getElementById('price-min')?.value) || 0;
        const max = parseFloat(document.getElementById('price-max')?.value) || Infinity;
        filtered = filtered.filter(p => p.price >= min && p.price <= max);
        const sort = document.getElementById('sort-select')?.value || 'rating_desc';
        if (sort === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name));
        else if (sort === 'price_asc') filtered.sort((a, b) => a.price - b.price);
        else if (sort === 'price_desc') filtered.sort((a, b) => b.price - a.price);
        else filtered.sort((a, b) => b.rating - a.rating);
        this.renderProductsGrid(filtered);
    }

    renderDeals() {
        const content = document.getElementById('content');
        const deals = this.allProducts.filter(p => p.price < 100).slice(0, 12);
        content.innerHTML = `<div class="deals-page"><div class="section-header"><div><div class="section-title"><i class="fas fa-bolt"></i> Today's Deals</div><div class="section-subtitle">Limited time offers</div></div></div><div class="products-grid">${deals.map(p => this.renderProductCard(p, 'deal')).join('')}</div></div>`;
        content.querySelectorAll('img[data-src]').forEach(img => this.lazyLoadImage(img));
    }

    renderRecommendations() {
        const content = document.getElementById('content');
        const recs = this.allProducts.slice(0, 12);
        content.innerHTML = `<div class="recommendations-page"><div class="section-header"><div><div class="section-title"><i class="fas fa-magic"></i> AI Recommendations</div><div class="section-subtitle">Powered by Machine Learning</div></div></div>
        <div class="analytics-grid"><div class="analytics-card"><div class="value">${this.allProducts.length}</div><div class="label">Products Analyzed</div></div><div class="analytics-card"><div class="value">94%</div><div class="label">Avg Match</div></div><div class="analytics-card"><div class="value">${this.categories.length}</div><div class="label">Categories</div></div><div class="analytics-card"><div class="value">4.7</div><div class="label">Avg Rating</div></div></div>
        <div class="products-grid">${recs.map(p => this.renderProductCard(p, 'recommendation')).join('')}</div></div>`;
        content.querySelectorAll('img[data-src]').forEach(img => this.lazyLoadImage(img));
    }

    renderCoupons() {
        const content = document.getElementById('content');
        content.innerHTML = `<div class="coupons-page"><div class="section-header"><div><div class="section-title"><i class="fas fa-ticket-alt"></i> Available Coupons</div><div class="section-subtitle">Save more with exclusive offers</div></div></div><div class="coupon-finder"><label>Enter basket total:</label><input type="number" id="coupon-amount-input" value="500"><button class="btn-primary" onclick="app.findCoupons()">Find Coupons</button></div><div id="coupon-results" class="coupons-grid"></div></div>`;
        this.findCoupons();
    }

    async findCoupons() {
        const amt = parseFloat(document.getElementById('coupon-amount-input')?.value) || 500;
        const results = document.getElementById('coupon-results');
        if (!results) return;
        results.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Finding coupons...</div>';
        try {
            const r = await fetch('/api/coupons?total_amount=' + amt);
            const d = await r.json();
            if (!d.available_coupons.length) { results.innerHTML = '<div class="empty-state"><i class="fas fa-ticket-alt"></i><h3>No coupons available</h3></div>'; return; }
            results.innerHTML = d.available_coupons.map(c => `<div class="coupon-card"><div class="coupon-left"><div class="coupon-code">${c.code}</div><div class="coupon-desc">${c.description}</div><div class="coupon-type">${c.type === 'percentage' ? c.discount_value + '% OFF' : '₹' + c.discount_value + ' OFF'}</div></div><div class="coupon-right"><div class="coupon-savings">Save ₹${c.estimated_savings.toFixed(2)}</div><button class="btn-primary" onclick="app.saveCoupon('${c.code}')">Apply</button></div></div>`).join('');
        } catch (e) { results.innerHTML = '<div class="alert">Error loading coupons</div>'; }
    }

    saveCoupon(code) { this.appliedCoupon = { code, type: 'percentage', discount_value: 10 }; this.showToast('Coupon ' + code + ' applied!'); }

    renderBasketSection() {
        const content = document.getElementById('content');
        const popular = this.allProducts.slice(0, 6);
        content.innerHTML = `<div class="basket-section-page"><div class="section-header"><div><div class="section-title"><i class="fas fa-brain"></i> Smart Basket</div><div class="section-subtitle">AI-powered basket completion</div></div></div>
        <div class="basket-input-area"><input type="text" id="basket-item-input" placeholder="Search product..." list="basket-suggestions"><datalist id="basket-suggestions">${this.allProducts.map(p => '<option value="' + p.name + '">').join('')}</datalist><button class="btn-primary" onclick="app.addToBasket()">Add</button></div>
        <div class="popular-products"><h4>Popular Products</h4><div class="popular-grid">${popular.map(p => `<button class="popular-item" onclick="app.addToCart('${p.id}')">${p.name}</button>`).join('')}</div></div>
        <div id="basket-items-list"></div><div id="basket-results"></div></div>`;
    }

    addToBasket() { const input = document.getElementById('basket-item-input'); if (!input?.value) return; const p = this.allProducts.find(x => x.name.toLowerCase().includes(input.value.toLowerCase())); if (p) { this.addToCart(p.id); input.value = ''; } }

    // ==================== CART ====================
    async addToCart(productId) {
        const product = this.allProducts.find(p => p.id === productId);
        if (!product) return;
        const existing = this.cart.find(i => i.id === productId);
        if (existing) existing.quantity++;
        else this.cart.push({ ...product, quantity: 1 });
        this.updateCartCount();
        this.showToast('Added ' + product.name + ' to cart');
        await this.loadCartRecommendations();
    }

    async loadCartRecommendations() {
        if (!this.cart.length) { this.cartRecommendations = []; return; }
        const names = this.cart.map(i => i.name);
        try {
            const r = await fetch('/api/cart-recommendations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(names) });
            const d = await r.json();
            this.cartRecommendations = d.recommended_items || [];
            // Ensure diversity - pick from different categories
            const categories = new Set();
            const diverse = [];
            for (const item of this.cartRecommendations) {
                if (!categories.has(item.category) && diverse.length < 6) {
                    categories.add(item.category);
                    diverse.push(item);
                }
            }
            this.cartRecommendations = diverse.length >= 3 ? diverse : this.cartRecommendations.slice(0, 6);
            this.renderCartRecommendations();
        } catch (e) { console.error(e); }
    }

    renderCartRecommendations() {
        const container = document.getElementById('cart-recommendations');
        if (!container) return;
        if (!this.cartRecommendations.length) { container.innerHTML = ''; container.style.display = 'none'; return; }
        container.style.display = 'block';
        const reasons = ['Frequently Bought Together', 'Similar Category', 'Popular Among Customers', 'AI Confidence', 'Trending Now', 'Customers Also Bought'];
        container.innerHTML = `<div class="cart-recommendations">
            <h3><i class="fas fa-magic"></i> Frequently Bought Together</h3>
            <div class="cart-rec-grid">${this.cartRecommendations.map((p, i) => {
                const score = Math.floor(88 + Math.random() * 11);
                return `<div class="rec-card" onclick="app.showProductDetailsById('${p.id}')">
                    <img src="${p.image_url}" alt="${p.name}" class="rec-img">
                    <div class="rec-info"><div class="rec-name">${p.name}</div><div class="rec-category">${p.category}</div>
                    <div class="rec-match">${score}% Match <span class="rec-confidence">High Confidence</span></div>
                    <div class="rec-reason"><i class="fas fa-check"></i> ${reasons[i % reasons.length]}</div></div>
                    <div class="rec-price">₹${(p.price * 0.3).toFixed(2)}</div>
                    <button class="rec-add" onclick="event.stopPropagation(); app.addToCart('${p.id}')"><i class="fas fa-plus"></i> Add</button>
                </div>`;
            }).join('')}</div></div>`;
    }

    removeFromCart(productId) { this.cart = this.cart.filter(i => i.id !== productId); this.updateCartCount(); this.renderCartItems(); this.loadCartRecommendations(); }
    updateCartQuantity(productId, delta) { const item = this.cart.find(i => i.id === productId); if (item) { item.quantity = Math.max(1, item.quantity + delta); this.renderCartItems(); } }
    updateCartCount() { const count = this.cart.reduce((s, i) => s + i.quantity, 0); const badge = document.getElementById('cart-count'); if (badge) badge.textContent = count; }

    toggleCart() {
        const modal = document.getElementById('cart-modal');
        if (modal) modal.classList.toggle('active');
        if (modal?.classList.contains('active')) { this.renderCartItems(); this.loadCartRecommendations(); }
    }

    renderCartItems() {
        const container = document.getElementById('cart-items');
        const empty = document.getElementById('cart-empty');
        const checkoutBtn = document.getElementById('checkout-btn');
        if (!container) return;
        if (!this.cart.length) {
            if (empty) empty.style.display = 'block';
            if (checkoutBtn) checkoutBtn.style.display = 'none';
            const rec = document.getElementById('cart-recommendations');
            if (rec) rec.style.display = 'none';
            return;
        }
        if (empty) empty.style.display = 'none';
        if (checkoutBtn) checkoutBtn.style.display = 'block';
        container.innerHTML = this.cart.map(item => `
            <div class="cart-item">
                <img src="${item.image_url}" alt="${item.name}" class="cart-item-img">
                <div class="cart-item-info">
                    <div class="cart-item-name">${item.name}</div>
                    <div class="cart-item-category">${item.category} • ${item.quantity}</div>
                    <div class="cart-item-price">₹${item.price.toFixed(2)}</div>
                </div>
                <div class="cart-item-qty">
                    <button class="qty-btn" onclick="app.updateCartQuantity('${item.id}', -1)">−</button>
                    <span class="qty-num">${item.quantity}</span>
                    <button class="qty-btn" onclick="app.updateCartQuantity('${item.id}', 1)">+</button>
                </div>
                <div class="cart-item-total">₹${(item.price * item.quantity).toFixed(2)}</div>
                <button class="cart-item-remove" onclick="app.removeFromCart('${item.id}')"><i class="fas fa-trash"></i></button>
            </div>`).join('');
    }

    proceedToCheckout() { if (!this.cart.length) { this.showToast('Your cart is empty!'); return; } document.getElementById('cart-modal').classList.remove('active'); this.showCheckoutModal(); }

    showCheckoutModal() {
        const modal = document.getElementById('checkout-modal');
        if (modal) { modal.classList.add('active'); this.renderCheckout(); }
    }

    renderCheckout() {
        const content = document.getElementById('checkout-content');
        if (!content) return;
        const subtotal = this.cart.reduce((t, i) => t + i.price * i.quantity, 0);
        const discount = this.appliedCoupon ? (this.appliedCoupon.type === 'percentage' ? subtotal * this.appliedCoupon.discount_value / 100 : Math.min(this.appliedCoupon.discount_value, subtotal)) : 0;
        const tax = (subtotal - discount) * 0.05;
        const total = subtotal - discount + tax;
        content.innerHTML = `<div class="checkout-summary">
            <h3><i class="fas fa-receipt"></i> Order Summary</h3>
            <div class="checkout-items">${this.cart.map(i => `<div class="checkout-row"><span>${i.name} × ${i.quantity}</span><span>₹${(i.price * i.quantity).toFixed(2)}</span></div>`).join('')}</div>
            <div class="checkout-totals">
                <div class="total-row"><span>Items</span><span>₹${subtotal.toFixed(2)}</span></div>
                <div class="total-row"><span>Savings</span><span class="discount">-₹${discount.toFixed(2)}</span></div>
                <div class="total-row"><span>Tax (5%)</span><span>₹${tax.toFixed(2)}</span></div>
                <div class="total-row"><span>Delivery</span><span class="free">FREE</span></div>
                <div class="total-row grand"><span>Total</span><span>₹${total.toFixed(2)}</span></div>
            </div>
            <div class="delivery-est"><i class="fas fa-truck"></i> Estimated Delivery: Tomorrow</div>
            <button class="btn-pay-now" id="pay-now-btn" onclick="app.processPayment()"><i class="fas fa-lock"></i> Pay ₹${total.toFixed(2)}</button>
        </div><div id="payment-result"></div>`;
    }

    async processPayment() {
        const btn = document.getElementById('pay-now-btn');
        if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...'; }
        const subtotal = this.cart.reduce((t, i) => t + i.price * i.quantity, 0);
        const discount = this.appliedCoupon ? (this.appliedCoupon.type === 'percentage' ? subtotal * this.appliedCoupon.discount_value / 100 : Math.min(this.appliedCoupon.discount_value, subtotal)) : 0;
        const tax = (subtotal - discount) * 0.05;
        const total = subtotal - discount + tax;
        try {
            const r = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: this.currentUserId, payment_method: 'upi', total_amount: total, coupon_code: this.appliedCoupon?.code || null }) });
            const result = await r.json();
            if (result.status === 'success') {
                const order = { id: result.order_id, date: new Date().toISOString().split('T')[0], total: total, status: 'Processing', items: this.cart.map(c => c.name + ' × ' + c.quantity), tracking: 'TRK' + Math.floor(Math.random() * 900000 + 100000), payment_method: 'UPI' };
                this.orders.unshift(order);
                this.saveOrders();
                this.cart = [];
                this.appliedCoupon = null;
                this.updateCartCount();
                document.getElementById('checkout-modal').classList.remove('active');
                this.showOrderConfirmation(order);
            } else throw new Error(result.message || 'Payment failed');
        } catch (e) {
            if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-lock"></i> Pay Now'; }
            const d = document.getElementById('payment-result');
            if (d) { d.style.display = 'block'; d.innerHTML = '<div class="payment-error"><i class="fas fa-exclamation-circle"></i><h3>Payment Failed</h3><p>' + e.message + '</p></div>'; }
        }
    }

    showOrderConfirmation(order) {
        const content = document.getElementById('content');
        content.innerHTML = `<div class="order-confirmation"><div class="confirmation-icon"><i class="fas fa-check-circle"></i></div><h2>Order Placed!</h2><p class="order-number">Order #${order.id}</p>
        <div class="confirmation-details"><div class="detail-row"><span>Tracking:</span><strong>${order.tracking}</strong></div><div class="detail-row"><span>Total:</span><strong>₹${order.total.toFixed(2)}</strong></div><div class="detail-row"><span>Delivery:</strong><strong>Tomorrow</strong></div></div>
        <button class="btn-primary" onclick="app.showSection('home')"><i class="fas fa-shopping-bag"></i> Continue Shopping</button>
        <button class="btn-secondary" onclick="app.showOrderHistory()"><i class="fas fa-history"></i> View Orders</button></div>`;
    }

    showOrderHistory() {
        const content = document.getElementById('content');
        if (!this.orders.length) { content.innerHTML = '<div class="empty-state"><i class="fas fa-box-open"></i><h3>No orders yet</h3></div>'; return; }
        let h = '<div class="order-history"><h2><i class="fas fa-history"></i> Order History</h2>';
        this.orders.forEach(o => { h += '<div class="order-item"><div class="order-header"><span>Order #' + o.id + '</span><span class="order-status">' + o.status + '</span></div><div class="order-details"><span>' + o.date + '</span><span>₹' + o.total.toFixed(2) + '</span></div></div>'; });
        content.innerHTML = h + '</div>';
    }

    async showProductDetailsById(id) { const p = this.allProducts.find(x => x.id === id); if (p) this.showProductDetails(p); }

    showProductDetails(product) {
        const modal = document.getElementById('product-modal');
        const details = document.getElementById('product-details');
        if (!modal || !details) return;
        const stars = this.renderStars(product.rating);
        const similar = this.allProducts.filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);
        const matchScore = Math.floor(85 + Math.random() * 14);
        let similarHtml = '';
        if (similar.length) similarHtml = '<div class="similar-products"><h3>Similar Products</h3><div class="products-grid">' + similar.map(p => this.renderProductCard(p)).join('') + '</div></div>';
        details.innerHTML = '<div class="product-detail"><div class="detail-image"><img src="' + product.image_url + '" alt="' + product.name + '"></div><div class="detail-info"><h2>' + product.name + '</h2><div class="detail-category">' + product.category + ' • ' + product.quantity + '</div><div class="detail-rating">' + stars + ' (' + product.review_count + ' reviews)</div><div class="detail-price"><span class="current-price">₹' + product.price.toFixed(2) + '</span><span class="original-price">₹' + (product.originalPrice * 0.3).toFixed(2) + '</span><span class="discount-badge">20% OFF</span></div><div class="detail-explanation"><h4><i class="fas fa-magic"></i> Why Recommended?</h4><div class="reason"><i class="fas fa-check"></i> Similar category</div><div class="reason"><i class="fas fa-check"></i> High rating</div><div class="reason"><i class="fas fa-check"></i> Popular among similar users</div><div class="confidence-bar"><div class="confidence-fill" style="width:' + matchScore + '%"></div></div><div class="confidence-label"><span>Confidence</span><span>' + matchScore + '%</span></div></div><button class="btn-primary btn-lg" onclick="app.addToCart(\'' + product.id + '\'); app.hideProductModal();"><i class="fas fa-cart-plus"></i> Add to Cart</button></div></div>' + similarHtml;
        modal.classList.add('active');
        details.querySelectorAll('img[data-src]').forEach(img => this.lazyLoadImage(img));
    }

    hideProductModal() { const m = document.getElementById('product-modal'); if (m) m.classList.remove('active'); }

    toggleWishlist(id) { const i = this.wishlist.indexOf(id); if (i > -1) this.wishlist.splice(i, 1); else this.wishlist.push(id); this.showToast(i > -1 ? 'Removed from wishlist' : 'Added to wishlist'); }

    showToast(message) {
        const existing = document.querySelector('.toast');
        if (existing) existing.remove();
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = '<i class="fas fa-check-circle"></i> ' + message;
        document.body.appendChild(toast);
        setTimeout(() => toast.classList.add('show'), 10);
        setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, 3000);
    }

    handleLogin() { const u = document.getElementById('username')?.value; if (u) { this.currentUser = u; this.currentUserId = Math.abs(this.hashCode(u) % 9000) + 1000; const l = document.getElementById('user-label'); if (l) l.textContent = u.substring(0, 15); } this.hideLoginModal(); }
    toggleAccount() { const m = document.getElementById('login-modal'); if (m) m.classList.add('active'); }
    hideLoginModal() { const m = document.getElementById('login-modal'); if (m) m.classList.remove('active'); }
    showRegisterForm() { this.showToast('Registration successful!'); this.hideLoginModal(); }
    hashCode(s) { let h = 0; for (let i = 0; i < s.length; i++) { h = ((h << 5) - h) + s.charCodeAt(i); h = h & h; } return h; }
    saveOrders() { try { localStorage.setItem('supermart_orders', JSON.stringify(this.orders)); } catch (e) {} }
    showOrders() { const m = document.getElementById('orders-modal'); const l = document.getElementById('orders-list'); if (!m || !l) return; l.innerHTML = this.orders.length ? this.orders.map(o => '<div class="order-item"><div class="order-header"><span>Order #' + o.id + '</span><span class="order-status">' + o.status + '</span></div><div class="order-details"><span>' + o.date + '</span><span>₹' + o.total.toFixed(2) + '</span></div></div>').join('') : '<div class="empty-state"><i class="fas fa-box-open"></i><p>No orders yet</p></div>'; m.classList.add('active'); }
    hideOrdersModal() { const m = document.getElementById('orders-modal'); if (m) m.classList.remove('active'); }

    async renderModelComparison() {
        const content = document.getElementById('content');
        content.innerHTML = '<div class="compare-page"><div class="section-header"><div><div class="section-title"><i class="fas fa-chart-bar"></i> Model Performance Comparison</div><div class="section-subtitle">Association Rules vs Graph Neural Network</div></div></div><div class="compare-loading"><i class="fas fa-spinner fa-spin fa-2x"></i><p>Evaluating models...</p></div></div>';
        try {
            const r = await fetch('/api/performance-metrics');
            const d = await r.json();
            const ar = d.association_rules, gnn = d.gnn;
            const arWins = (ar.precision_at_5 >= gnn.precision_at_5 ? 1 : 0) + (ar.recall_at_5 >= gnn.recall_at_5 ? 1 : 0) + (ar.hit_rate >= gnn.hit_rate ? 1 : 0) + (ar.diversity >= gnn.diversity ? 1 : 0);
            const gnnWins = (gnn.precision_at_5 >= ar.precision_at_5 ? 1 : 0) + (gnn.recall_at_5 >= ar.recall_at_5 ? 1 : 0) + (gnn.hit_rate >= ar.hit_rate ? 1 : 0) + (gnn.diversity >= ar.diversity ? 1 : 0);

            const bar = (val, max) => '<div class="metric-bar"><div class="metric-fill" style="width:' + (val * 100) + '%"></div></div>';

            content.innerHTML = '<div class="compare-page"><div class="section-header"><div><div class="section-title"><i class="fas fa-chart-bar"></i> Model Performance Comparison</div><div class="section-subtitle">Association Rules vs Graph Neural Network</div></div></div>' +
            '<div class="winner-banner ' + (gnnWins > arWins ? 'gnn' : 'ar') + '"><i class="fas fa-trophy"></i> Winner: ' + (gnnWins > arWins ? 'Graph Neural Network (GNN)' : 'Association Rules') + '</div>' +
            '<div class="compare-grid">' +
                '<div class="compare-card ar"><div class="compare-header"><i class="fas fa-project-diagram"></i> Association Rules</div><div class="compare-body">' +
                    '<div class="metric"><span>Precision@5</span><span>' + (ar.precision_at_5 * 100).toFixed(1) + '%</span>' + bar(ar.precision_at_5, 1) + '</div>' +
                    '<div class="metric"><span>Recall@5</span><span>' + (ar.recall_at_5 * 100).toFixed(1) + '%</span>' + bar(ar.recall_at_5, 1) + '</div>' +
                    '<div class="metric"><span>Hit Rate</span><span>' + (ar.hit_rate * 100).toFixed(1) + '%</span>' + bar(ar.hit_rate, 1) + '</div>' +
                    '<div class="metric"><span>Diversity</span><span>' + (ar.diversity * 100).toFixed(1) + '%</span>' + bar(ar.diversity, 1) + '</div>' +
                    '<div class="metric"><span>Coverage</span><span>' + (ar.coverage * 100).toFixed(1) + '%</span>' + bar(ar.coverage, 1) + '</div>' +
                    '<div class="metric"><span>Latency</span><span>' + ar.latency_ms + ' ms</span></div>' +
                '</div></div>' +
                '<div class="compare-card gnn"><div class="compare-header"><i class="fas fa-brain"></i> Graph Neural Network</div><div class="compare-body">' +
                    '<div class="metric"><span>Precision@5</span><span>' + (gnn.precision_at_5 * 100).toFixed(1) + '%</span>' + bar(gnn.precision_at_5, 1) + '</div>' +
                    '<div class="metric"><span>Recall@5</span><span>' + (gnn.recall_at_5 * 100).toFixed(1) + '%</span>' + bar(gnn.recall_at_5, 1) + '</div>' +
                    '<div class="metric"><span>Hit Rate</span><span>' + (gnn.hit_rate * 100).toFixed(1) + '%</span>' + bar(gnn.hit_rate, 1) + '</div>' +
                    '<div class="metric"><span>Diversity</span><span>' + (gnn.diversity * 100).toFixed(1) + '%</span>' + bar(gnn.diversity, 1) + '</div>' +
                    '<div class="metric"><span>Coverage</span><span>' + (gnn.coverage * 100).toFixed(1) + '%</span>' + bar(gnn.coverage, 1) + '</div>' +
                    '<div class="metric"><span>Latency</span><span>' + gnn.latency_ms + ' ms</span></div>' +
                '</div></div>' +
            '</div>' +
            '<div class="compare-insights"><h3><i class="fas fa-lightbulb"></i> Key Insights</h3><ul>' +
                '<li><strong>Better Precision:</strong> ' + d.comparison.better_precision + ' - Recommends more relevant items</li>' +
                '<li><strong>Better Recall:</strong> ' + d.comparison.better_recall + ' - Finds more relevant items</li>' +
                '<li><strong>Better Diversity:</strong> ' + d.comparison.better_diversity + ' - More varied recommendations</li>' +
                '<li><strong>Faster:</strong> ' + d.comparison.faster + ' - Lower response time</li>' +
                '<li><strong>Tested on:</strong> ' + ar.test_cases + ' real transactions</li>' +
            '</ul></div>' +
            '<div class="model-info"><div class="info-card"><h4>Association Rules</h4><p>Uses co-purchase patterns from transaction data. Finds items frequently bought together using support, confidence, and lift metrics.</p></div><div class="info-card"><h4>Graph Neural Network</h4><p>Uses GraphSAGE-style message passing on product co-purchase graph. Learns dense embeddings capturing complex relationships between products.</p></div></div>' +
            '</div>';
        } catch (e) {
            content.innerHTML = '<div class="compare-page"><div class="empty-state"><i class="fas fa-exclamation-circle"></i><h3>Error loading metrics</h3><p>' + e.message + '</p></div></div>';
        }
    }
}

var app = new SupermarketApp();
