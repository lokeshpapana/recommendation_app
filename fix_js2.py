with open('static/js/app.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Fix showProductDetails - replace multi-line single-quote string with template literal
old = """        details.innerHTML = '
            <div class="product-detail-container">
                <div class="product-detail-image">
                    <img src="' + product.image_url + '" alt="' + product.name + '" style="width:100%;max-height:350px;object-fit:contain;border-radius:12px;">
                </div>
                <div class="product-detail-info">
                    <h2>' + product.name + '</h2>
                    <div class="product-category">' + product.category + '</div>
                    <div class="product-rating">' + stars + ' <span>(' + product.review_count + ' reviews)</span></div>
                    <div class="product-detail-price">
                        <span class="current-price">₹' + product.price.toFixed(2) + '</span>
                        <span class="original-price">₹' + (product.originalPrice * 0.3).toFixed(2) + '</span>
                        <span class="discount-badge">20% OFF</span>
                    </div>
                    <div class="product-detail-quantity"><i class="fas fa-weight-hanging"></i> ' + product.quantity + '</div>
                    <div class="match-explanation">
                        <h4><i class="fas fa-magic"></i> Why Recommended?</h4>
                        <div class="match-reason"><i class="fas fa-check"></i> Similar category</div>
                        <div class="match-reason"><i class="fas fa-check"></i> High rating</div>
                        <div class="match-reason"><i class="fas fa-check"></i> Popular among similar users</div>
                        <div class="confidence-bar"><div class="confidence-fill" style="width: ' + matchScore + '%"></div></div>
                        <div class="confidence-label"><span>Confidence</span><span>' + matchScore + '%</span></div>
                    </div>
                    <button class="btn-primary btn-lg" onclick="app.addToCart(\'' + product.id + '\'); app.hideProductModal();">
                        <i class="fas fa-cart-plus"></i> Add to Cart
                    </button>
                </div>
            </div>
            ' + (similar.length > 0 ? '
                <div class="similar-products">
                    <h3>Similar Products</h3>
                    <div class="products-grid">' + similar.map(p => this.renderProductCard(p)).join('') + '</div>
                </div>
            ' : '') + '
        ';'"""

new = """        let similarHtml = '';
        if (similar.length > 0) {
            similarHtml = '<div class="similar-products"><h3>Similar Products</h3><div class="products-grid">' + similar.map(p => this.renderProductCard(p)).join('') + '</div></div>';
        }
        details.innerHTML = '<div class="product-detail-container"><div class="product-detail-image"><img src="' + product.image_url + '" alt="' + product.name + '" style="width:100%;max-height:350px;object-fit:contain;border-radius:12px;"></div><div class="product-detail-info"><h2>' + product.name + '</h2><div class="product-category">' + product.category + '</div><div class="product-rating">' + stars + ' <span>(' + product.review_count + ' reviews)</span></div><div class="product-detail-price"><span class="current-price">₹' + product.price.toFixed(2) + '</span><span class="original-price">₹' + (product.originalPrice * 0.3).toFixed(2) + '</span><span class="discount-badge">20% OFF</span></div><div class="product-detail-quantity"><i class="fas fa-weight-hanging"></i> ' + product.quantity + '</div><div class="match-explanation"><h4><i class="fas fa-magic"></i> Why Recommended?</h4><div class="match-reason"><i class="fas fa-check"></i> Similar category</div><div class="match-reason"><i class="fas fa-check"></i> High rating</div><div class="match-reason"><i class="fas fa-check"></i> Popular among similar users</div><div class="confidence-bar"><div class="confidence-fill" style="width: ' + matchScore + '%"></div></div><div class="confidence-label"><span>Confidence</span><span>' + matchScore + '%</span></div></div><button class="btn-primary btn-lg" onclick="app.addToCart(\\'' + product.id + '\\'); app.hideProductModal();"><i class="fas fa-cart-plus"></i> Add to Cart</button></div></div>' + similarHtml;"""

content = content.replace(old, new)

with open('static/js/app.js', 'w', encoding='utf-8') as f:
    f.write(content)

print('Fixed showProductDetails')
