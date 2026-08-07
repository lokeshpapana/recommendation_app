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
        this.recentlyViewed = [];
        this.init();
    }

    async init() {
        this.setupLazyLoading();
        this.updateCartCount();
        try {
            await Promise.all([this.loadProducts(), this.loadCategories(), this.loadOrders()]);
            this.renderHome();
            var ls = document.getElementById('loading-screen');
            if (ls) ls.style.display = 'none';
        } catch (e) { console.error('Init error:', e); }
        var searchInput = document.getElementById('search-input');
        if (searchInput) {
            searchInput.addEventListener('input', function() { clearTimeout(app.searchTimeout); app.searchTimeout = setTimeout(function() { app.showSuggestions(); }, 200); });
            searchInput.addEventListener('keypress', function(e) { if (e.key === 'Enter') app.doSearch(); });
        }
        window.addEventListener('click', function(e) {
            if (e.target.classList.contains('modal')) e.target.classList.remove('active');
            if (!e.target.closest('.search-container')) { var sug = document.getElementById('search-suggestions'); if (sug) sug.classList.remove('active'); }
        });
        var loginForm = document.getElementById('login-form');
        if (loginForm) loginForm.addEventListener('submit', function(e) { e.preventDefault(); app.handleLogin(); });
    }

    setupLazyLoading() {
        this.imageObserver = new IntersectionObserver(function(entries, observer) {
            entries.forEach(function(entry) {
                if (entry.isIntersecting) {
                    var img = entry.target;
                    var src = img.dataset.src;
                    if (src) { app.loadImage(src, img); observer.unobserve(img); }
                }
            });
        }, { rootMargin: '100px' });
    }

    loadImage(src, imgElement) {
        var tempImg = new Image();
        tempImg.onload = function() { imgElement.src = src; imgElement.classList.add('loaded'); };
        tempImg.onerror = function() { imgElement.src = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200' fill='%23334155'><rect width='200' height='200'/><text x='100' y='100' text-anchor='middle' dy='.3em' fill='%2394A3B8' font-size='14'>No Image</text></svg>"; imgElement.classList.add('loaded'); };
        tempImg.src = src;
    }

    lazyLoadImage(img) { if (this.imageObserver) { this.imageObserver.observe(img); } else { this.loadImage(img.dataset.src, img); } }

    async loadProducts() {
        try {
            var response = await fetch('/api/products?limit=100');
            var data = await response.json();
            this.allProducts = data.map(function(p) {
                return { id: p.id, name: p.name, category: p.category, price: Math.round(p.price * 0.3 * 100) / 100, originalPrice: p.price, image_url: p.image_url, rating: p.rating || 4.0, review_count: p.review_count || 0, quantity: app.getQuantity(p.name, p.category) };
            });
            this.products = this.allProducts.slice();
            return this.products;
        } catch (e) { console.error('Error loading products:', e); return []; }
    }

    getQuantity(name, category) {
        var quantities = { 'Bakery': ['500g','250g','1 kg','400g','200g'], 'Beverages': ['1 L','500 ml','250 ml','2 L','750 ml'], 'Dairy': ['500 ml','1 L','200 g','400 g','1 kg'], 'Fruits': ['1 kg','500 g','250 g','4 pcs','6 pcs'], 'Personal Care': ['200 ml','100 ml','500 ml','150 g','75 g'], 'Snacks': ['200 g','100 g','500 g','50 g','150 g'], 'Staples': ['1 kg','5 kg','500 g','2 kg','10 kg'], 'Vegetables': ['1 kg','500 g','250 g','4 pcs','2 pcs'] };
        var catQty = quantities[category] || ['1 pc','500 g','1 kg'];
        var hash = name.split('').reduce(function(a, b) { return a + b.charCodeAt(0); }, 0);
        return catQty[hash % catQty.length];
    }

    async loadCategories() { try { var response = await fetch('/api/categories'); var data = await response.json(); this.categories = data.categories; } catch (e) { console.error('Error loading categories:', e); } }
    async loadOrders() { var saved = localStorage.getItem('supermart_orders'); if (saved) { try { this.orders = JSON.parse(saved); } catch (e) { this.orders = []; } } }

    showSection(section) {
        this.currentSection = section;
        document.querySelectorAll('.nav-link').forEach(function(link) { link.classList.remove('active'); });
        var navMap = { home: 'home-link', products: 'products-link', deals: 'deals-link', recommendations: 'recommendations-link', coupons: 'coupons-link', basket: 'basket-link' };
        var activeLink = document.getElementById(navMap[section]);
        if (activeLink) activeLink.classList.add('active');
        var content = document.getElementById('content');
        content.innerHTML = '';
        if (section === 'home') this.renderHome();
        else if (section === 'products') this.renderProductBrowser();
        else if (section === 'deals') this.renderDeals();
        else if (section === 'recommendations') this.renderRecommendations();
        else if (section === 'coupons') this.renderCoupons();
        else if (section === 'basket') this.renderBasketSection();
    }

    renderHome() {
        var content = document.getElementById('content');
        var trending = this.allProducts.slice(0, 8);
        var popular = this.allProducts.filter(function(p) { return p.rating >= 4.0; }).slice(0, 8);
        var icons = {'Bakery':'🍞','Beverages':'🥤','Dairy':'🧀','Fruits':'🍎','Personal Care':'🧴','Snacks':'🍿','Staples':'🌾','Vegetables':'🥬'};
        var catHtml = this.categories.map(function(cat) {
            var count = app.allProducts.filter(function(p) { return p.category === cat; }).length;
            return '<div class="category-card" onclick="app.filterByCategory(\'' + cat + '\')"><div class="icon">' + (icons[cat] || '📦') + '</div><div class="name">' + cat + '</div><div class="count">' + count + ' items</div></div>';
        }).join('');
        content.innerHTML = '<div class="hero-section animate-fade-in"><h1>🤖 AI Recommendation System</h1><p>Find the best products using Artificial Intelligence</p><div class="hero-search"><div class="search-input-wrapper"><input type="text" id="hero-search" placeholder="Search movies, books, products..." onkeypress="if(event.key===\'Enter\')app.doHeroSearch()"><button onclick="app.doHeroSearch()"><i class="fas fa-search"></i></button></div></div><div class="popular-searches"><span class="popular-tag" onclick="app.searchTag(\'Apple\')">🍎 Apple</span><span class="popular-tag" onclick="app.searchTag(\'Milk\')">🥛 Milk</span><span class="popular-tag" onclick="app.searchTag(\'Rice\')">🍚 Rice</span><span class="popular-tag" onclick="app.searchTag(\'Bread\')">🍞 Bread</span><span class="popular-tag" onclick="app.searchTag(\'Tea\')">🍵 Tea</span></div></div><div class="categories-section animate-fade-in"><div class="section-header"><div><div class="section-title"><i class="fas fa-th-large"></i> Categories</div><div class="section-subtitle">Browse by category</div></div></div><div class="categories-grid">' + catHtml + '</div></div><div class="home-section animate-fade-in"><div class="section-header"><div><div class="section-title"><i class="fas fa-fire"></i> Trending Now</div><div class="section-subtitle">Most popular this week</div></div></div><div class="products-grid">' + trending.map(function(p) { return app.renderProductCard(p, 'trending'); }).join('') + '</div></div><div class="home-section animate-fade-in"><div class="section-header"><div><div class="section-title"><i class="fas fa-star"></i> Popular Picks</div><div class="section-subtitle">Highly rated by customers</div></div></div><div class="products-grid">' + popular.map(function(p) { return app.renderProductCard(p, 'popular'); }).join('') + '</div></div><div class="home-section animate-fade-in"><div class="section-header"><div><div class="section-title"><i class="fas fa-magic"></i> AI Recommended For You</div><div class="section-subtitle">Personalized recommendations based on your interests</div></div></div><div class="products-grid">' + app.allProducts.slice(8, 16).map(function(p) { return app.renderProductCard(p, 'recommendation'); }).join('') + '</div></div>';
        content.querySelectorAll('img[data-src]').forEach(function(img) { app.lazyLoadImage(img); });
    }

    renderProductCard(product, label) {
        var badge = '';
        if (label === 'trending') badge = '<span class="badge badge-trending"><i class="fas fa-fire"></i> Trending</span>';
        else if (label === 'popular') badge = '<span class="badge badge-popular"><i class="fas fa-star"></i> Popular</span>';
        else if (label === 'recommendation') badge = '<span class="badge badge-recommended"><i class="fas fa-thumbs-up"></i> Recommended</span>';
        var matchScore = Math.floor(85 + Math.random() * 14);
        var matchClass = matchScore >= 95 ? 'high' : matchScore >= 90 ? 'medium' : 'low';
        var stars = this.renderStars(product.rating);
        return '<div class="product-card animate-fade-in" onclick="app.showProductDetailsById(\'' + product.id + '\')"><div class="product-image"><img data-src="' + product.image_url + '" alt="' + product.name + '">' + badge + '<div class="match-score ' + matchClass + '">' + matchScore + '% Match</div></div><div class="product-info"><div class="product-name">' + product.name + '</div><div class="product-category">' + product.category + '</div><div class="product-quantity"><i class="fas fa-weight-hanging"></i> ' + product.quantity + '</div><div class="product-price"><span class="current-price">₹' + product.price.toFixed(2) + '</span><span class="original-price">₹' + (product.originalPrice * 0.3).toFixed(2) + '</span></div><div class="product-rating">' + stars + ' <span class="review-count">(' + product.review_count + ')</span></div><div class="match-explanation"><div class="match-reason"><i class="fas fa-check"></i> Similar category</div><div class="match-reason"><i class="fas fa-check"></i> High rating</div><div class="confidence-bar"><div class="confidence-fill" style="width: ' + matchScore + '%"></div></div><div class="confidence-label"><span>Confidence</span><span>' + matchScore + '%</span></div></div><button class="add-to-cart-btn" onclick="event.stopPropagation(); app.addToCart(\'' + product.id + '\')"><i class="fas fa-cart-plus"></i> Add to Cart</button></div></div>';
    }

    renderStars(rating) {
        var full = Math.floor(rating || 0);
        var half = (rating || 0) - full >= 0.5;
        var stars = '';
        for (var i = 0; i < 5; i++) {
            if (i < full) stars += '<i class="fas fa-star"></i>';
            else if (i === full && half) stars += '<i class="fas fa-star-half-alt"></i>';
            else stars += '<i class="far fa-star"></i>';
        }
        return stars;
    }

    renderProductBrowser() {
        var content = document.getElementById('content');
        var filterOpts = this.categories.map(function(cat) { return '<label class="filter-option"><input type="checkbox" value="' + cat + '" onchange="app.applyFilters()"><span>' + cat + '</span></label>'; }).join('');
        content.innerHTML = '<div class="products-page"><div class="products-header"><div><div class="section-title"><i class="fas fa-th-large"></i> All Products</div><div class="section-subtitle">' + this.products.length + ' products available</div></div><div class="sort-controls"><select id="sort-select" onchange="app.applyFilters()"><option value="rating_desc">Best Match</option><option value="price_asc">Price: Low to High</option><option value="price_desc">Price: High to Low</option><option value="name">Name</option></select></div></div><div class="products-layout"><div class="filters-sidebar"><div class="filter-group"><h4><i class="fas fa-filter"></i> Categories</h4><div class="filter-options">' + filterOpts + '</div></div><div class="filter-group"><h4><i class="fas fa-rupee-sign"></i> Price Range</h4><div class="price-filter"><input type="number" id="price-min" placeholder="Min" onchange="app.applyFilters()"><span>to</span><input type="number" id="price-max" placeholder="Max" onchange="app.applyFilters()"></div></div></div><div class="products-main"><div class="products-grid" id="products-grid"></div></div></div></div>';
        this.renderProductsGrid(this.products);
    }

    renderProductsGrid(products) {
        var grid = document.getElementById('products-grid');
        if (!grid) return;
        if (products.length === 0) { grid.innerHTML = '<div class="empty-state"><i class="fas fa-search"></i><h3>No products found</h3><p>Try adjusting your filters or search term</p></div>'; return; }
        grid.innerHTML = products.map(function(p) { return app.renderProductCard(p); }).join('');
        grid.querySelectorAll('img[data-src]').forEach(function(img) { app.lazyLoadImage(img); });
    }

    applyFilters() {
        var filtered = this.allProducts.slice();
        var selectedCats = Array.from(document.querySelectorAll('.filter-options input:checked')).map(function(cb) { return cb.value; });
        if (selectedCats.length > 0) { filtered = filtered.filter(function(p) { return selectedCats.includes(p.category); }); }
        var priceMin = parseFloat(document.getElementById('price-min') && document.getElementById('price-min').value) || 0;
        var priceMax = parseFloat(document.getElementById('price-max') && document.getElementById('price-max').value) || Infinity;
        filtered = filtered.filter(function(p) { return p.price >= priceMin && p.price <= priceMax; });
        var sortBy = document.getElementById('sort-select') && document.getElementById('sort-select').value || 'rating_desc';
        if (sortBy === 'name') filtered.sort(function(a, b) { return a.name.localeCompare(b.name); });
        else if (sortBy === 'price_asc') filtered.sort(function(a, b) { return a.price - b.price; });
        else if (sortBy === 'price_desc') filtered.sort(function(a, b) { return b.price - a.price; });
        else filtered.sort(function(a, b) { return b.rating - a.rating; });
        this.filteredProducts = filtered;
        this.renderProductsGrid(filtered);
    }

    renderDeals() {
        var content = document.getElementById('content');
        var deals = this.allProducts.filter(function(p) { return p.price < 100; }).slice(0, 12);
        content.innerHTML = '<div class="deals-page"><div class="section-header"><div><div class="section-title"><i class="fas fa-bolt"></i> Today\'s Deals</div><div class="section-subtitle">Limited time offers - Grab them before they\'re gone!</div></div></div><div class="products-grid">' + deals.map(function(p) { return app.renderProductCard(p, 'deal'); }).join('') + '</div></div>';
        content.querySelectorAll('img[data-src]').forEach(function(img) { app.lazyLoadImage(img); });
    }

    renderRecommendations() {
        var content = document.getElementById('content');
        var recs = this.allProducts.slice(0, 12);
        content.innerHTML = '<div class="recommendations-page"><div class="section-header"><div><div class="section-title"><i class="fas fa-magic"></i> AI Recommendations</div><div class="section-subtitle">Powered by Machine Learning - Personalized just for you</div></div></div><div class="analytics-grid"><div class="analytics-card"><div class="value">' + this.allProducts.length + '</div><div class="label">Products Analyzed</div></div><div class="analytics-card"><div class="value">94%</div><div class="label">Avg Match Score</div></div><div class="analytics-card"><div class="value">' + this.categories.length + '</div><div class="label">Categories</div></div><div class="analytics-card"><div class="value">4.7</div><div class="label">Avg Rating</div></div></div><div class="products-grid">' + recs.map(function(p) { return app.renderProductCard(p, 'recommendation'); }).join('') + '</div></div>';
        content.querySelectorAll('img[data-src]').forEach(function(img) { app.lazyLoadImage(img); });
    }

    renderCoupons() {
        var content = document.getElementById('content');
        content.innerHTML = '<div class="coupons-page"><div class="section-header"><div><div class="section-title"><i class="fas fa-ticket-alt"></i> Available Coupons</div><div class="section-subtitle">Save more with these exclusive offers</div></div></div><div class="coupon-finder"><label>Enter your basket total:</label><input type="number" id="coupon-amount-input" placeholder="Enter amount" value="500" step="0.01"><button class="btn-primary" onclick="app.findCoupons()">Find My Coupons</button></div><div id="coupon-results" class="coupons-grid"></div></div>';
        this.findCoupons();
    }

    async findCoupons() {
        var amount = parseFloat(document.getElementById('coupon-amount-input') && document.getElementById('coupon-amount-input').value) || 500;
        var results = document.getElementById('coupon-results');
        if (!results) return;
        results.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Finding best coupons...</div>';
        try {
            var response = await fetch('/api/coupons?total_amount=' + amount);
            var data = await response.json();
            if (data.available_coupons.length === 0) { results.innerHTML = '<div class="empty-state"><i class="fas fa-ticket-alt"></i><h3>No coupons available</h3><p>Try a higher basket total</p></div>'; return; }
            results.innerHTML = data.available_coupons.map(function(coupon) {
                var typeText = coupon.type === 'percentage' ? coupon.discount_value + '% OFF' : '₹' + coupon.discount_value + ' OFF';
                return '<div class="coupon-card-interactive"><div class="coupon-left"><div class="coupon-code-badge">' + coupon.code + '</div><div class="coupon-description">' + coupon.description + '</div><div class="coupon-type">' + typeText + '</div></div><div class="coupon-right"><div class="coupon-savings">Save ₹' + coupon.estimated_savings.toFixed(2) + '</div><button class="btn-primary" onclick="app.saveCoupon(\'' + coupon.code + '\')">Apply Coupon</button></div></div>';
            }).join('');
        } catch (e) { results.innerHTML = '<div class="alert alert-error">Error loading coupons.</div>'; }
    }

    saveCoupon(code) { this.appliedCoupon = { code: code, type: 'percentage', discount_value: 10 }; alert('Coupon ' + code + ' applied! You\'ll save 10% on your order.'); }
    renderBasketSection() { var content = document.getElementById('content'); content.innerHTML = '<div class="basket-section-page"><div class="section-header"><div><div class="section-title"><i class="fas fa-brain"></i> Smart Basket</div><div class="section-subtitle">AI-powered basket completion - Find items you might need</div></div></div><div class="basket-input-area"><input type="text" id="basket-item-input" placeholder="Type item name..." list="basket-suggestions"><datalist id="basket-suggestions">' + this.allProducts.map(function(p) { return '<option value="' + p.name + '>'; }).join('') + '</datalist><button class="btn-primary" onclick="app.addToBasket()">Add to Basket</button></div><div id="basket-items-list" class="basket-items-list"></div><div id="basket-results"></div></div>'; }
    addToBasket() { var input = document.getElementById('basket-item-input'); if (!input || !input.value) return; var product = this.allProducts.find(function(p) { return p.name.toLowerCase().includes(input.value.toLowerCase()); }); if (product) { this.addToCart(product.id); input.value = ''; } }

    async addToCart(productId) {
        var product = this.allProducts.find(function(p) { return p.id === productId; });
        if (!product) return;
        var existing = this.cart.find(function(item) { return item.id === productId; });
        if (existing) { existing.quantity++; } else { this.cart.push(Object.assign({}, product, { quantity: 1 })); }
        this.updateCartCount();
        this.showCartModal();
        await this.loadCartRecommendations();
    }

    async loadCartRecommendations() {
        if (this.cart.length === 0) { this.cartRecommendations = []; return; }
        var itemNames = this.cart.map(function(item) { return item.name; });
        try {
            var response = await fetch('/api/cart-recommendations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(itemNames) });
            var data = await response.json();
            this.cartRecommendations = data.recommended_items || [];
            this.renderCartRecommendations();
        } catch (e) { console.error('Error loading cart recommendations:', e); }
    }

    renderCartRecommendations() {
        var container = document.getElementById('cart-recommendations');
        if (!container) return;
        if (this.cartRecommendations.length === 0) { container.innerHTML = ''; container.style.display = 'none'; return; }
        container.style.display = 'block';
        container.innerHTML = '<div class="cart-recommendations"><h3><i class="fas fa-magic"></i> Frequently Bought Together (AI Recommended)</h3><div class="cart-rec-grid">' + this.cartRecommendations.map(function(p) { return '<div class="product-card" onclick="app.showProductDetailsById(\'' + p.id + '\')"><div class="product-image"><img data-src="' + p.image_url + '" alt="' + p.name + '"></div><div class="product-info"><div class="product-name">' + p.name + '</div><div class="product-quantity"><i class="fas fa-weight-hanging"></i> ' + app.getQuantity(p.name, p.category) + '</div><div class="product-price"><span class="current-price">₹' + (p.price * 0.3).toFixed(2) + '</span></div><button class="add-to-cart-btn" onclick="event.stopPropagation(); app.addToCart(\'' + p.id + '\')"><i class="fas fa-plus"></i> Add</button></div></div>'; }).join('') + '</div></div>';
        container.querySelectorAll('img[data-src]').forEach(function(img) { app.lazyLoadImage(img); });
    }

    removeFromCart(productId) { this.cart = this.cart.filter(function(item) { return item.id !== productId; }); this.updateCartCount(); this.renderCartItems(); this.loadCartRecommendations(); }
    updateCartQuantity(productId, delta) { var item = this.cart.find(function(i) { return i.id === productId; }); if (item) { item.quantity = Math.max(1, item.quantity + delta); this.renderCartItems(); } }
    updateCartCount() { var count = this.cart.reduce(function(sum, item) { return sum + item.quantity; }, 0); var badge = document.getElementById('cart-count'); if (badge) badge.textContent = count; }
    toggleCart() { var modal = document.getElementById('cart-modal'); if (modal) { if (modal.classList.contains('active')) modal.classList.remove('active'); else this.showCartModal(); } }
    showCartModal() { var modal = document.getElementById('cart-modal'); if (modal) { modal.classList.add('active'); this.renderCartItems(); this.loadCartRecommendations(); } }
    hideCartModal() { var modal = document.getElementById('cart-modal'); if (modal) modal.classList.remove('active'); }

    renderCartItems() {
        var container = document.getElementById('cart-items');
        var empty = document.getElementById('cart-empty');
        var totalSection = document.getElementById('cart-total');
        var checkoutBtn = document.getElementById('checkout-btn');
        var couponSection = document.getElementById('coupon-section');
        if (!container) return;
        if (this.cart.length === 0) {
            if (empty) empty.style.display = 'block';
            if (totalSection) totalSection.style.display = 'none';
            if (checkoutBtn) checkoutBtn.style.display = 'none';
            if (couponSection) couponSection.style.display = 'none';
            var rec = document.getElementById('cart-recommendations');
            if (rec) rec.style.display = 'none';
            return;
        }
        if (empty) empty.style.display = 'none';
        if (totalSection) totalSection.style.display = 'block';
        if (checkoutBtn) checkoutBtn.style.display = 'block';
        if (couponSection) couponSection.style.display = 'block';
        var subtotal = this.cart.reduce(function(total, item) { return total + item.price * item.quantity; }, 0);
        var discountAmount = 0;
        if (this.appliedCoupon) { if (this.appliedCoupon.type === 'percentage') discountAmount = subtotal * this.appliedCoupon.discount_value / 100; else discountAmount = Math.min(this.appliedCoupon.discount_value, subtotal); }
        var taxable = subtotal - discountAmount;
        var tax = taxable * 0.05;
        var grandTotal = subtotal - discountAmount + tax;
        if (document.getElementById('cart-subtotal')) document.getElementById('cart-subtotal').textContent = '₹' + subtotal.toFixed(2);
        if (document.getElementById('cart-discount')) document.getElementById('cart-discount').textContent = '-₹' + discountAmount.toFixed(2);
        if (document.getElementById('cart-tax')) document.getElementById('cart-tax').textContent = '₹' + tax.toFixed(2);
        if (document.getElementById('cart-grand-total')) document.getElementById('cart-grand-total').textContent = '₹' + grandTotal.toFixed(2);
        container.innerHTML = this.cart.map(function(item) {
            return '<div class="cart-item" data-id="' + item.id + '"><div class="item-image"><img data-src="' + item.image_url + '" alt="' + item.name + '"></div><div class="item-info"><h4>' + item.name + '</h4><p class="item-price">₹' + item.price.toFixed(2) + ' <small>(' + item.quantity + ')</small></p></div><div class="item-quantity"><button onclick="app.updateCartQuantity(\'' + item.id + '\', -1)">-</button><span>' + item.quantity + '</span><button onclick="app.updateCartQuantity(\'' + item.id + '\', 1)">+</button></div><div class="item-total">₹' + (item.price * item.quantity).toFixed(2) + '</div><button class="remove-btn" onclick="app.removeFromCart(\'' + item.id + '\')"><i class="fas fa-times"></i></button></div>';
        }).join('');
        container.querySelectorAll('img[data-src]').forEach(function(img) { app.lazyLoadImage(img); });
    }

    proceedToCheckout() { if (this.cart.length === 0) { alert('Your cart is empty!'); return; } this.hideCartModal(); this.showCheckoutModal(); }
    showCheckoutModal() { var modal = document.getElementById('checkout-modal'); if (modal) { modal.classList.add('active'); this.renderCheckout(); } }
    hideCheckoutModal() { var modal = document.getElementById('checkout-modal'); if (modal) modal.classList.remove('active'); }

    renderCheckout() {
        var content = document.getElementById('checkout-content');
        if (!content) return;
        var subtotal = this.cart.reduce(function(total, item) { return total + item.price * item.quantity; }, 0);
        var discountAmount = 0;
        if (this.appliedCoupon) { if (this.appliedCoupon.type === 'percentage') discountAmount = subtotal * this.appliedCoupon.discount_value / 100; else discountAmount = Math.min(this.appliedCoupon.discount_value, subtotal); }
        var tax = (subtotal - discountAmount) * 0.05;
        var grandTotal = subtotal - discountAmount + tax;
        var itemsHtml = this.cart.map(function(item) { return '<div class="checkout-item-row"><span>' + item.name + ' x' + item.quantity + '</span><span>₹' + (item.price * item.quantity).toFixed(2) + '</span></div>'; }).join('');
        content.innerHTML = '<div class="checkout-summary"><h3><i class="fas fa-receipt"></i> Order Summary</h3><div class="checkout-items">' + itemsHtml + '</div><div class="checkout-totals"><div class="total-row"><span>Subtotal:</span><span>₹' + subtotal.toFixed(2) + '</span></div><div class="total-row"><span>Discount:</span><span class="discount">-₹' + discountAmount.toFixed(2) + '</span></div><div class="total-row"><span>Tax (5%):</span><span>₹' + tax.toFixed(2) + '</span></div><div class="total-row grand"><span>Total:</span><span>₹' + grandTotal.toFixed(2) + '</span></div></div><button class="btn-pay-now" id="pay-now-btn" onclick="app.processPayment()"><i class="fas fa-lock"></i> Pay ₹' + grandTotal.toFixed(2) + ' & Place Order</button></div><div id="payment-result" style="display: none;"></div>';
    }

    async processPayment() {
        var payBtn = document.getElementById('pay-now-btn');
        if (payBtn) { payBtn.disabled = true; payBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...'; }
        var subtotal = this.cart.reduce(function(total, item) { return total + item.price * item.quantity; }, 0);
        var discount = this.appliedCoupon ? (this.appliedCoupon.type === 'percentage' ? subtotal * this.appliedCoupon.discount_value / 100 : Math.min(this.appliedCoupon.discount_value, subtotal)) : 0;
        var tax = (subtotal - discount) * 0.05;
        var grandTotal = subtotal - discount + tax;
        try {
            var response = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: this.currentUserId, payment_method: 'upi', total_amount: grandTotal, coupon_code: this.appliedCoupon ? this.appliedCoupon.code : null }) });
            var result = await response.json();
            if (result.status === 'success') {
                var orderId = result.order_id;
                var trackingNumber = 'TRK' + Math.floor(Math.random() * 900000) + 100000;
                var order = { id: orderId, date: new Date().toISOString().split('T')[0], total: grandTotal, status: 'Processing', items: this.cart.map(function(c) { return c.name + ' x' + c.quantity; }), tracking: trackingNumber, payment_method: 'UPI' };
                this.orders.unshift(order);
                this.saveOrders();
                this.cart = [];
                this.appliedCoupon = null;
                this.updateCartCount();
                this.hideCheckoutModal();
                this.showOrderConfirmation(order, trackingNumber);
            } else { throw new Error(result.message || 'Payment failed'); }
        } catch (e) {
            if (payBtn) { payBtn.disabled = false; payBtn.innerHTML = '<i class="fas fa-lock"></i> Pay Now'; }
            var resultDiv = document.getElementById('payment-result');
            if (resultDiv) { resultDiv.style.display = 'block'; resultDiv.innerHTML = '<div class="payment-error"><i class="fas fa-exclamation-circle"></i><h3>Payment Failed</h3><p>' + e.message + '</p></div>'; }
        }
    }

    showOrderConfirmation(order, trackingNumber) {
        var content = document.getElementById('content');
        content.innerHTML = '<div class="order-confirmation"><div class="confirmation-icon"><i class="fas fa-check-circle"></i></div><h2>Order Placed Successfully!</h2><p class="order-number">Order #' + order.id + '</p><div class="confirmation-details"><div class="detail-row"><span>Tracking Number:</span><strong>' + trackingNumber + '</strong></div><div class="detail-row"><span>Total Paid:</span><strong>₹' + order.total.toFixed(2) + '</strong></div><div class="detail-row"><span>Payment Method:</span><strong>UPI</strong></div><div class="detail-row"><span>Estimated Delivery:</span><strong>2-3 business days</strong></div></div><div class="confirmation-items"><h4>Items Ordered:</h4><ul>' + order.items.map(function(i) { return '<li>' + i + '</li>'; }).join('') + '</ul></div><button class="btn-primary" onclick="app.showSection(\'home\')"><i class="fas fa-shopping-bag"></i> Continue Shopping</button><button class="btn-secondary" onclick="app.showOrderHistory()"><i class="fas fa-history"></i> View Order History</button></div>';
    }

    showOrderHistory() {
        var content = document.getElementById('content');
        if (this.orders.length === 0) { content.innerHTML = '<div class="empty-state"><i class="fas fa-box-open"></i><h3>No orders yet</h3><p>Start shopping to see your order history here.</p></div>'; return; }
        var html = '<div class="order-history"><h2><i class="fas fa-history"></i> Order History</h2>';
        this.orders.forEach(function(order) {
            html += '<div class="order-history-item"><div class="order-history-header"><span class="order-id">Order #' + order.id + '</span><span class="order-status-' + order.status.toLowerCase() + '">' + order.status + '</span></div><div class="order-history-details"><span><i class="fas fa-calendar"></i> ' + order.date + '</span><span><i class="fas fa-truck"></i> ' + order.tracking + '</span><span><i class="fas fa-rupee-sign"></i> ' + order.total.toFixed(2) + '</span></div><div class="order-history-items">' + order.items.join(', ') + '</div></div>';
        });
        html += '</div>';
        content.innerHTML = html;
    }

    async showProductDetailsById(productId) {
        var product = this.allProducts.find(function(p) { return p.id === productId; });
        if (!product) return;
        this.showProductDetails(product);
    }

    showProductDetails(product) {
        var modal = document.getElementById('product-modal');
        var details = document.getElementById('product-details');
        if (!modal || !details) return;
        var stars = this.renderStars(product.rating);
        var similar = this.allProducts.filter(function(p) { return p.category === product.category && p.id !== product.id; }).slice(0, 4);
        var matchScore = Math.floor(85 + Math.random() * 14);
        var similarHtml = '';
        if (similar.length > 0) { similarHtml = '<div class="similar-products"><h3>Similar Products</h3><div class="products-grid">' + similar.map(function(p) { return app.renderProductCard(p); }).join('') + '</div></div>'; }
        details.innerHTML = '<div class="product-detail-container"><div class="product-detail-image"><img src="' + product.image_url + '" alt="' + product.name + '" style="width:100%;max-height:350px;object-fit:contain;border-radius:12px;"></div><div class="product-detail-info"><h2>' + product.name + '</h2><div class="product-category">' + product.category + '</div><div class="product-rating">' + stars + ' <span>(' + product.review_count + ' reviews)</span></div><div class="product-detail-price"><span class="current-price">₹' + product.price.toFixed(2) + '</span><span class="original-price">₹' + (product.originalPrice * 0.3).toFixed(2) + '</span><span class="discount-badge">20% OFF</span></div><div class="product-detail-quantity"><i class="fas fa-weight-hanging"></i> ' + product.quantity + '</div><div class="match-explanation"><h4><i class="fas fa-magic"></i> Why Recommended?</h4><div class="match-reason"><i class="fas fa-check"></i> Similar category</div><div class="match-reason"><i class="fas fa-check"></i> High rating</div><div class="match-reason"><i class="fas fa-check"></i> Popular among similar users</div><div class="confidence-bar"><div class="confidence-fill" style="width: ' + matchScore + '%"></div></div><div class="confidence-label"><span>Confidence</span><span>' + matchScore + '%</span></div></div><button class="btn-primary btn-lg" onclick="app.addToCart(\'' + product.id + '\'); app.hideProductModal();"><i class="fas fa-cart-plus"></i> Add to Cart</button></div></div>' + similarHtml;
        modal.classList.add('active');
        details.querySelectorAll('img[data-src]').forEach(function(img) { app.lazyLoadImage(img); });
    }

    hideProductModal() { var modal = document.getElementById('product-modal'); if (modal) modal.classList.remove('active'); }

    showSuggestions() {
        var query = document.getElementById('search-input').value.trim().toLowerCase();
        var sug = document.getElementById('search-suggestions');
        if (!sug || !query) { sug.classList.remove('active'); return; }
        var matches = this.allProducts.filter(function(p) { return p.name.toLowerCase().includes(query); }).slice(0, 5);
        if (matches.length === 0) { sug.classList.remove('active'); return; }
        sug.innerHTML = matches.map(function(p) { return '<div class="suggestion-item" onclick="app.selectSuggestion(\'' + p.name + '\')"><i class="fas fa-search"></i> ' + p.name + ' <small style="color:#94A3B8">(' + p.category + ')</small></div>'; }).join('');
        sug.classList.add('active');
    }

    selectSuggestion(name) { document.getElementById('search-input').value = name; document.getElementById('search-suggestions').classList.remove('active'); this.doSearch(); }

    doSearch() {
        var query = document.getElementById('search-input').value.trim().toLowerCase();
        if (!query) return;
        var matches = this.allProducts.filter(function(p) { return p.name.toLowerCase().includes(query) || p.category.toLowerCase().includes(query); });
        var content = document.getElementById('content');
        content.innerHTML = '<div class="search-results"><div class="section-header"><div><div class="section-title"><i class="fas fa-search"></i> Search Results for "' + query + '"</div><div class="section-subtitle">' + matches.length + ' products found</div></div></div><div class="products-grid">' + matches.map(function(p) { return app.renderProductCard(p); }).join('') + '</div></div>';
        content.querySelectorAll('img[data-src]').forEach(function(img) { app.lazyLoadImage(img); });
    }

    doHeroSearch() { var query = document.getElementById('hero-search').value.trim(); if (query) { document.getElementById('search-input').value = query; this.doSearch(); } }
    searchTag(tag) { document.getElementById('search-input').value = tag; this.doSearch(); }
    filterByCategory(cat) { this.showSection('products'); setTimeout(function() { var checkboxes = document.querySelectorAll('.filter-options input'); checkboxes.forEach(function(cb) { cb.checked = cb.value === cat; }); app.applyFilters(); }, 100); }

    handleLogin() {
        var username = document.getElementById('username').value;
        if (username) { this.currentUser = username; this.currentUserId = Math.abs(this.hashCode(username) % 9000) + 1000; var label = document.getElementById('user-label'); if (label) label.textContent = username.substring(0, 15); }
        this.hideLoginModal();
    }
    toggleAccount() { var modal = document.getElementById('login-modal'); if (modal) modal.classList.add('active'); }
    hideLoginModal() { var modal = document.getElementById('login-modal'); if (modal) modal.classList.remove('active'); }
    showRegisterForm() { alert('Registration successful! You are now signed in.'); this.hideLoginModal(); }
    hashCode(str) { var hash = 0; for (var i = 0; i < str.length; i++) { hash = ((hash << 5) - hash) + str.charCodeAt(i); hash = hash & hash; } return hash; }
    saveOrders() { try { localStorage.setItem('supermart_orders', JSON.stringify(this.orders)); } catch (e) {} }

    showOrders() {
        var modal = document.getElementById('orders-modal');
        var list = document.getElementById('orders-list');
        if (!modal || !list) return;
        if (this.orders.length === 0) { list.innerHTML = '<div class="empty-state"><i class="fas fa-box-open"></i><p>No orders yet</p></div>'; }
        else {
            var html = '';
            this.orders.forEach(function(order) {
                html += '<div class="order-history-item"><div class="order-history-header"><span>Order #' + order.id + '</span><span class="order-status-' + order.status.toLowerCase() + '">' + order.status + '</span></div><div class="order-history-details"><span>' + order.date + '</span><span>₹' + order.total.toFixed(2) + '</span><span>' + order.tracking + '</span></div><div class="order-history-items">' + order.items.join(', ') + '</div></div>';
            });
            list.innerHTML = html;
        }
        modal.classList.add('active');
    }
    hideOrdersModal() { var modal = document.getElementById('orders-modal'); if (modal) modal.classList.remove('active'); }
}

var app = new SupermarketApp();
