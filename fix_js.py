with open('static/js/app.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Fix showOrderHistory
old = """        content.innerHTML = '
            <div class="order-history">
                <h2><i class="fas fa-history"></i> Order History</h2>
                ' + this.orders.map(order => '
                    <div class="order-history-item">
                        <div class="order-history-header">
                            <span class="order-id">Order #' + order.id + '</span>
                            <span class="order-status-' + order.status.toLowerCase() + '">' + order.status + '</span>
                        </div>
                        <div class="order-history-details">
                            <span><i class="fas fa-calendar"></i> ' + order.date + '</span>
                            <span><i class="fas fa-truck"></i> ' + order.tracking + '</span>
                            <span><i class="fas fa-rupee-sign"></i> ' + order.total.toFixed(2) + '</span>
                        </div>
                        <div class="order-history-items">' + order.items.join(', ') + '</div>
                    </div>
                ').join('') + '
            </div>
        ';"""

new = """        let html = '<div class="order-history"><h2><i class="fas fa-history"></i> Order History</h2>';
        this.orders.forEach(order => {
            html += '<div class="order-history-item"><div class="order-history-header"><span class="order-id">Order #' + order.id + '</span><span class="order-status-' + order.status.toLowerCase() + '">' + order.status + '</span></div><div class="order-history-details"><span><i class="fas fa-calendar"></i> ' + order.date + '</span><span><i class="fas fa-truck"></i> ' + order.tracking + '</span><span><i class="fas fa-rupee-sign"></i> ' + order.total.toFixed(2) + '</span></div><div class="order-history-items">' + order.items.join(', ') + '</div></div>';
        });
        html += '</div>';
        content.innerHTML = html;"""

content = content.replace(old, new)

with open('static/js/app.js', 'w', encoding='utf-8') as f:
    f.write(content)

print('Fixed showOrderHistory')
