with open('static/js/app.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Fix all multi-line single-quoted strings
import re

# Find all occurrences of = '...' that span multiple lines and convert to double-quoted
def fix_multiline_string(match):
    start = match.start()
    # Get the variable part before the quote
    prefix = content[:start]
    last_eq = prefix.rfind('=')
    if last_eq == -1:
        return match.group(0)
    
    var_part = prefix[last_eq+1:].strip()
    # Get the string content
    str_content = match.group(0)[1:-1]  # Remove surrounding quotes
    
    # Convert to concatenation
    parts = str_content.split("' + ")
    result = var_part + " = "
    concat_parts = []
    for part in parts:
        if part.startswith("'"):
            part = part[1:]
        if part.endswith("'"):
            part = part[:-1]
        # Check if it contains variables
        if "'" in part:
            # This is a mixed string - needs careful handling
            subparts = part.split("'")
            for i, sp in enumerate(subparts):
                if i % 2 == 0:
                    # This is code
                    if sp.strip():
                        concat_parts.append(sp.strip())
                else:
                    # This is string literal
                    if sp:
                        concat_parts.append("'" + sp + "'")
        else:
            if part.strip():
                concat_parts.append(part.strip())
    
    return result

# Simpler approach: just rewrite the showProductDetails function entirely
old_func = """    showProductDetails(product) {
        const modal = document.getElementById('product-modal');
        const details = document.getElementById('product-details');
        if (!modal || !details) return;

        const stars = this.renderStars(product.rating);
        const similar = this.allProducts.filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);
        const matchScore = Math.floor(85 + Math.random() * 14);

        details.innerHTML = '
            <div class="product-detail-container">"""

# Find the function and replace it
idx = content.find(old_func[:50])
if idx >= 0:
    # Find the end of the function
    brace_count = 0
    func_start = content.rfind('\n    ', 0, idx) + 1
    in_func = False
    func_end = func_start
    for i in range(func_start, len(content)):
        if content[i] == '{':
            brace_count += 1
            in_func = True
        elif content[i] == '}':
            brace_count -= 1
            if in_func and brace_count == 0:
                func_end = i + 1
                break
    
    new_func = """    showProductDetails(product) {
        const modal = document.getElementById('product-modal');
        const details = document.getElementById('product-details');
        if (!modal || !details) return;

        const stars = this.renderStars(product.rating);
        const similar = this.allProducts.filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);
        const matchScore = Math.floor(85 + Math.random() * 14);

        let similarHtml = '';
        if (similar.length > 0) {
            similarHtml = '<div class="similar-products"><h3>Similar Products</h3><div class="products-grid">' + similar.map(p => this.renderProductCard(p)).join('') + '</div></div>';
        }
        details.innerHTML = '<div class="product-detail-container"><div class="product-detail-image"><img src="' + product.image_url + '" alt="' + product.name + '" style="width:100%;max-height:350px;object-fit:contain;border-radius:12px;"></div><div class="product-detail-info"><h2>' + product.name + '</h2><div class="product-category">' + product.category + '</div><div class="product-rating">' + stars + ' <span>(' + product.review_count + ' reviews)</span></div><div class="product-detail-price"><span class="current-price">\\u20B9' + product.price.toFixed(2) + '</span><span class="original-price">\\u20B9' + (product.originalPrice * 0.3).toFixed(2) + '</span><span class="discount-badge">20% OFF</span></div><div class="product-detail-quantity"><i class="fas fa-weight-hanging"></i> ' + product.quantity + '</div><div class="match-explanation"><h4><i class="fas fa-magic"></i> Why Recommended?</h4><div class="match-reason"><i class="fas fa-check"></i> Similar category</div><div class="match-reason"><i class="fas fa-check"></i> High rating</div><div class="match-reason"><i class="fas fa-check"></i> Popular among similar users</div><div class="confidence-bar"><div class="confidence-fill" style="width: ' + matchScore + '%"></div></div><div class="confidence-label"><span>Confidence</span><span>' + matchScore + '%</span></div></div><button class="btn-primary btn-lg" onclick="app.addToCart(\\'' + product.id + '\\'); app.hideProductModal();"><i class="fas fa-cart-plus"></i> Add to Cart</button></div></div>' + similarHtml;
    }"""
    
    content = content[:func_start] + new_func + content[func_end:]

with open('static/js/app.js', 'w', encoding='utf-8') as f:
    f.write(content)

print('Fixed showProductDetails')
