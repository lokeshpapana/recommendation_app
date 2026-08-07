#!/usr/bin/env python3
"""Write the Amazon-like style.css for the Supermart frontend."""
import os

CSS = r"""/* ============================================================
   Supermart - Amazon-like E-commerce Theme
   ============================================================ */

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: 'Amazon Ember', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
    background-color: #f0f2f5;
    color: #131921;
    line-height: 1.5;
    overflow-x: hidden;
}

#app {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
}

/* ==================== HEADER ==================== */
.header {
    background: linear-gradient(135deg, #232f3e 0%, #1a2332 100%);
    color: white;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
    position: sticky;
    top: 0;
    z-index: 1000;
}

.header-top {
    display: flex;
    align-items: center;
    padding: 10px 20px;
    max-width: 1400px;
    margin: 0 auto;
}

.logo {
    display: flex;
    align-items: center;
    text-decoration: none;
    color: white;
    font-size: 26px;
    font-weight: 700;
    margin-right: 30px;
}

.logo i {
    font-size: 30px;
    margin-right: 10px;
    color: #ff9900;
}

.search-container {
    flex: 1;
    max-width: 620px;
    position: relative;
    margin: 0 30px;
}

.search-container input {
    width: 100%;
    padding: 10px 15px;
    border: none;
    border-radius: 4px 0 0 4px;
    font-size: 16px;
    outline: none;
}

.search-container button {
    position: absolute;
    right: 0;
    top: 0;
    background: #f0c14b;
    border: none;
    padding: 10px 15px;
    border-radius: 0 4px 4px 0;
    cursor: pointer;
    color: #131921;
    font-size: 18px;
}

.search-suggestions {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    background: white;
    border: 1px solid #ddd;
    border-top: none;
    max-height: 400px;
    overflow-y: auto;
    display: none;
    z-index: 1001;
    border-radius: 0 0 4px 4px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}

.search-suggestion {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 15px;
    cursor: pointer;
    border-bottom: 1px solid #f5f5f5;
}

.search-suggestion:hover {
    background: #f5f5f5;
}

.search-suggestion img {
    width: 40px;
    height: 40px;
    object-fit: cover;
    border-radius: 4px;
}

.suggestion-info {
    display: flex;
    flex-direction: column;
}

.suggestion-name {
    font-weight: 600;
    color: #007185;
    font-size: 14px;
}

.suggestion-category {
    font-size: 12px;
    color: #666;
}

.header-actions {
    display: flex;
    align-items: center;
    gap: 15px;
}

.action-btn {
    background: none;
    border: none;
    color: white;
    cursor: pointer;
    font-size: 14px;
    display: flex;
    flex-direction: column;
    align-items: center;
    position: relative;
    padding: 5px 5px 0 5px;
}

.action-btn i {
    font-size: 20px;
    margin-bottom: 3px;
}

.action-btn span {
    font-size: 12px;
}

.badge {
    background: #ff9900;
    color: white;
    border-radius: 50%;
    padding: 2px 7px;
    font-size: 12px;
    font-weight: bold;
    position: absolute;
    top: -5px;
    right: -8px;
    min-width: 18px;
    height: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
}

.nav {
    background: #232f3e;
    padding: 0;
    display: flex;
    justify-content: space-between;
    max-width: 1400px;
    margin: 0 auto;
    border-top: 1px solid #3a4553;
}

.nav-left,
.nav-right {
    display: flex;
}

.nav-link {
    background: none;
    border: none;
    color: white;
    padding: 12px 20px;
    font-size: 14px;
    cursor: pointer;
    position: relative;
    display: flex;
    align-items: center;
    gap: 6px;
    transition: background 0.2s;
}

.nav-link:hover {
    background: #37475a;
}

.nav-link.active {
    border-bottom: 3px solid #ff9900;
    color: #ff9900;
}

.nav-link.active:hover {
    background: #2c3e50;
}

/* ==================== MAIN CONTENT ==================== */
.main-content {
    flex: 1;
    padding: 20px;
    max-width: 1400px;
    margin: 0 auto;
    width: 100%;
}

/* ==================== HERO ==================== */
.hero-section {
    background: linear-gradient(135deg, #232f3e 0%, #1a2332 100%);
    color: white;
    padding: 60px 40px;
    border-radius: 8px;
    margin-bottom: 30px;
    text-align: center;
}

.hero-section h1 {
    font-size: 48px;
    margin-bottom: 15px;
    font-weight: 700;
}

.hero-section p {
    font-size: 20px;
    margin-bottom: 25px;
    color: #ddd;
}

.hero-search {
    max-width: 600px;
    margin: 0 auto;
    display: flex;
}

.hero-search input {
    flex: 1;
    padding: 14px 20px;
    border: none;
    border-radius: 4px 0 0 4px;
    font-size: 18px;
    outline: none;
}

.hero-search button {
    background: #ff9900;
    color: white;
    border: none;
    padding: 14px 25px;
    border-radius: 0 4px 4px 0;
    cursor: pointer;
    font-size: 18px;
}

.section-title {
    font-size: 28px;
    margin-bottom: 20px;
    color: #131921;
    border-bottom: 2px solid #ff9900;
    padding-bottom: 10px;
    display: inline-block;
}

/* ==================== CATEGORIES ==================== */
.categories-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 15px;
    margin-bottom: 40px;
}

.category-card {
    background: white;
    border: 1px solid #ddd;
    border-radius: 8px;
    padding: 25px 15px;
    text-align: center;
    cursor: pointer;
    transition: all 0.2s;
    box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}

.category-card:hover {
    transform: translateY(-5px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.12);
    border-color: #ff9900;
}

.category-icon {
    font-size: 36px;
    color: #ff9900;
    margin-bottom: 10px;
}

.category-card h3 {
    font-size: 15px;
    color: #131921;
}

/* ==================== PRODUCTS GRID ==================== */
.products-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 15px;
}

.featured-products {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 20px;
    margin-bottom: 40px;
}

.recommendations-grid,
.rec-content .products-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 15px;
}

.product-card {
    background: white;
    border: 1px solid #ddd;
    border-radius: 8px;
    overflow: hidden;
    cursor: pointer;
    transition: all 0.2s;
    position: relative;
}

.product-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 4px 16px rgba(0,0,0,0.12);
    border-color: #ff9900;
}

.product-image {
    width: 100%;
    height: 180px;
    margin-bottom: 15px;
    position: relative;
    overflow: hidden;
    border-radius: 8px 8px 0 0;
    background: #f0f2f5;
    display: flex;
    align-items: center;
    justify-content: center;
}

.product-image img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    opacity: 0;
    transition: opacity 0.3s;
}

.product-image img.loaded {
    opacity: 1;
}

.product-image .badge-sale,
.product-image .badge-recommended {
    position: absolute;
    top: 8px;
    left: 8px;
    background: #e74c3c;
    color: white;
    padding: 3px 8px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 700;
}

.badge-recommended {
    background: #25d36e;
    top: 8px;
    right: 8px;
    left: auto;
}

.product-info {
    padding: 12px 15px 15px;
}

.product-name {
    font-size: 15px;
    font-weight: 600;
    color: #007185;
    margin-bottom: 5px;
    line-height: 1.3;
    height: 38px;
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
}

.product-category {
    font-size: 12px;
    color: #666;
    margin-bottom: 5px;
}

.product-price {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 5px;
}

.current-price {
    font-size: 18px;
    font-weight: 700;
    color: #131921;
}

.original-price {
    font-size: 12px;
    color: #666;
    text-decoration: line-through;
}

.product-rating {
    display: flex;
    align-items: center;
    gap: 5px;
    margin-bottom: 10px;
}

.stars {
    color: #ffa41c;
    font-size: 13px;
}

.review-count {
    font-size: 12px;
    color: #666;
}

.add-to-cart-btn {
    width: 100%;
    background: #ff9900;
    color: white;
    border: none;
    padding: 8px;
    border-radius: 4px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s;
}

.add-to-cart-btn:hover {
    background: #e68a00;
}

.reason {
    font-size: 11px;
    color: #666;
    margin-top: 5px;
    display: flex;
    align-items: center;
    gap: 4px;
}

.reason i {
    color: #ff9900;
}

/* ==================== PRODUCTS PAGE ==================== */
.products-page {
    display: flex;
    gap: 20px;
}

.filters-sidebar {
    width: 250px;
    background: white;
    border: 1px solid #ddd;
    border-radius: 8px;
    padding: 20px;
    height: fit-content;
    position: sticky;
    top: 90px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}

.filters-sidebar h3 {
    font-size: 16px;
    margin-bottom: 15px;
    color: #131921;
    border-bottom: 1px solid #e0e0e0;
    padding-bottom: 8px;
}

.filter-option {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    margin-bottom: 8px;
    padding: 4px 0;
}

.filter-option input {
    width: 16px;
    height: 16px;
    cursor: pointer;
}

.price-inputs {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 15px;
}

.price-inputs input {
    width: 80px;
    padding: 6px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 13px;
}

.btn-secondary {
    background: #232f3e;
    color: white;
    border: none;
    padding: 8px 15px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    width: 100%;
}

.btn-secondary:hover {
    background: #1a2332;
}

.products-main {
    flex: 1;
}

.products-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 15px 20px;
    background: white;
    border: 1px solid #ddd;
    border-radius: 8px;
    margin-bottom: 15px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}

.products-toolbar h2 {
    font-size: 22px;
    color: #131921;
}

.sort-controls {
    display: flex;
    align-items: center;
    gap: 8px;
}

.sort-controls label {
    font-size: 13px;
    color: #666;
}

.sort-controls select {
    padding: 6px 10px;
    border: 1px solid #ddd;
    border-radius: 4px;
    background: white;
    font-size: 13px;
}

.product-count {
    font-size: 14px;
    color: #666;
    margin-bottom: 15px;
}

/* ==================== DEALS ==================== */
.deals-header {
    text-align: center;
    margin-bottom: 30px;
}

.deals-header h1 {
    font-size: 36px;
    color: #131921;
    margin-bottom: 8px;
}

.deals-header p {
    font-size: 16px;
    color: #666;
}

.deals-filters {
    display: flex;
    gap: 10px;
    margin-bottom: 25px;
    justify-content: center;
}

.deals-tab {
    background: white;
    border: 1px solid #ddd;
    border-radius: 4px;
    padding: 8px 16px;
    cursor: pointer;
    font-size: 14px;
    transition: all 0.2s;
}

.deals-tab:hover {
    background: #f5f5f5;
}

.deals-tab.active {
    background: #232f3e;
    color: white;
    border-color: #232f3e;
}

.deals-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    gap: 20px;
}

.deal-card {
    background: white;
    border: 2px solid #e74c3c;
    border-radius: 8px;
    overflow: hidden;
    position: relative;
    transition: all 0.3s;
    box-shadow: 0 2px 8px rgba(0,0,0,0.08);
}

.deal-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 6px 16px rgba(0,0,0,0.15);
}

.deal-badge {
    position: absolute;
    top: 8px;
    right: 8px;
    background: #e74c3c;
    color: white;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 700;
    z-index: 2;
}

.deal-info h3 {
    font-size: 16px;
    color: #131921;
    margin-bottom: 8px;
    height: 40px;
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
}

.deal-price-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
}

.deal-price {
    font-size: 24px;
    font-weight: 700;
    color: #e74c3c;
}

.deal-info .original-price {
    font-size: 14px;
}

.deals-preview {
    background: white;
    border-radius: 8px;
    padding: 20px;
    margin-bottom: 30px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}

.deals-marquee {
    color: #131921;
    font-size: 15px;
}

.deal-item {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    margin-right: 30px;
}

.discount-badge {
    background: #e74c3c;
    color: white;
    padding: 2px 10px;
    border-radius: 12px;
    font-size: 11px;
    font-weight: 700;
}

/* ==================== RECOMMENDATIONS ==================== */
.recommendations-page {
    background: white;
    border-radius: 8px;
    padding: 20px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}

.rec-tabs {
    display: flex;
    gap: 5px;
    margin-bottom: 25px;
    border-bottom: 1px solid #e0e0e0;
    flex-wrap: wrap;
}

.rec-tab {
    padding: 12px 20px;
    border: none;
    background: none;
    cursor: pointer;
    font-size: 16px;
    color: #666;
    border-bottom: 3px solid transparent;
    transition: all 0.2s;
}

.rec-tab:hover {
    background: #f5f5f5;
}

.rec-tab.active {
    color: #ff9900;
    border-bottom-color: #ff9900;
}

.rec-content {
    min-height: 300px;
}

.rec-content h2 {
    font-size: 24px;
    margin-bottom: 20px;
    color: #131921;
}

.model-type {
    font-size: 14px;
    color: #666;
    font-weight: normal;
}

/* ==================== COUPONS ==================== */
.coupons-page {
    background: white;
    border-radius: 8px;
    padding: 30px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}

.coupons-header h1 {
    font-size: 32px;
    color: #131921;
    margin-bottom: 8px;
}

.coupons-header p {
    color: #666;
    margin-bottom: 25px;
}

.coupon-search-bar {
    display: flex;
    gap: 10px;
    margin-bottom: 30px;
    max-width: 500px;
}

.coupon-search-bar input {
    flex: 1;
    padding: 12px 15px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 16px;
}

.coupons-grid {
    display: grid;
    gap: 15px;
}

.coupon-card-interactive {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: linear-gradient(135deg, #fef9e7 0%, #fefefe 100%);
    border: 1px solid #f0f0f0;
    border-left: 4px solid #ff9900;
    border-radius: 8px;
    padding: 15px 20px;
    transition: all 0.2s;
}

.coupon-card-interactive:hover {
    border-left-color: #e68a00;
    transform: translateY(-2px);
    box-shadow: 0 2px 8px rgba(0,0,0,0.08);
}

.coupon-content {
    flex: 1;
}

.coupon-code-badge {
    font-size: 18px;
    font-weight: 700;
    color: #e74c3c;
    margin-bottom: 4px;
}

.coupon-description {
    font-size: 13px;
    color: #666;
    margin-bottom: 6px;
}

.coupon-savings {
    font-weight: 600;
    color: #27ae60;
    font-size: 14px;
    display: flex;
    align-items: center;
    gap: 4px;
}

.coupon-type {
    display: inline-block;
    background: #ff9900;
    color: white;
    padding: 2px 8px;
    border-radius: 10px;
    font-size: 11px;
    font-weight: 700;
    margin-top: 4px;
    width: fit-content;
}

.coupon-card-interactive button {
    background: #232f3e;
    color: white;
    border: none;
    padding: 8px 16px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 13px;
    transition: background 0.2s;
}

.coupon-card-interactive button:hover {
    background: #1a2332;
}

/* ==================== BASKET COMPLETION ==================== */
.basket-section-page {
    background: white;
    border-radius: 8px;
    padding: 30px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}

.basket-section-page h2 {
    font-size: 28px;
    margin-bottom: 10px;
}

.basket-section-page p {
    color: #666;
    margin-bottom: 25px;
}

.basket-input-area {
    margin-bottom: 20px;
}

.basket-tags {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 20px;
}

.item-tag {
    display: inline-flex;
    align-items: center;
    background: #f0f2f5;
    color: #131921;
    padding: 6px 12px;
    border-radius: 16px;
    font-size: 13px;
}

.item-tag a {
    margin-left: 8px;
    color: #e74c3c;
    cursor: pointer;
}

.rules-section {
    background: #f8f9fa;
    border-radius: 8px;
    padding: 20px;
    margin-top: 25px;
}

.rules-section h3 {
    font-size: 18px;
    margin-bottom: 12px;
    color: #131921;
}

.rules-list {
    list-style: none;
}

.rule-item {
    padding: 10px;
    background: white;
    border-radius: 6px;
    margin-bottom: 8px;
    border-left: 3px solid #ff9900;
    font-size: 13px;
}

.rule-item strong {
    color: #ff9900;
}

.rule-meta {
    color: #666;
    margin-left: 10px;
    font-size: 12px;
}

/* ==================== CART MODAL ==================== */
.cart-modal-content {
    max-width: 600px;
    width: 95%;
    padding: 25px;
}

.cart-item {
    display: grid;
    grid-template-columns: 70px 1fr 120px 80px auto;
    gap: 12px;
    align-items: center;
    padding: 15px 0;
    border-bottom: 1px solid #eee;
}

.cart-item .item-image {
    width: 70px;
    height: 70px;
}

.cart-item .item-image img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 4px;
}

.item-quantity {
    display: flex;
    align-items: center;
    gap: 5px;
}

.item-quantity button {
    width: 28px;
    height: 28px;
    border: 1px solid #ddd;
    background: white;
    cursor: pointer;
    border-radius: 4px;
}

.item-quantity span {
    min-width: 24px;
    text-align: center;
    font-size: 14px;
}

.item-total {
    font-weight: 600;
}

.remove-btn {
    background: none;
    border: none;
    color: #e74c3c;
    cursor: pointer;
    font-size: 18px;
}

.cart-summary {
    background: #f8f9fa;
    border-radius: 8px;
    padding: 15px;
}

.summary-row {
    display: flex;
    justify-content: space-between;
    padding: 8px 0;
    border-bottom: 1px solid #eee;
    font-size: 15px;
}

.summary-row.total {
    font-weight: 700;
    font-size: 18px;
    color: #131921;
}

.discount-amount {
    color: #27ae60;
}

.coupon-section {
    margin-top: 15px;
    padding: 15px;
    background: #fefefe;
    border: 1px dashed #ddd;
    border-radius: 6px;
}

.coupon-input-row {
    display: flex;
    gap: 8px;
}

.coupon-input-row input {
    flex: 1;
    padding: 8px 12px;
    border: 1px solid #ddd;
    border-radius: 4px;
}

.btn-checkout {
    width: 100%;
    background: #ff9900;
    color: white;
    border: none;
    padding: 12px;
    border-radius: 4px;
    font-size: 16px;
    font-weight: 700;
    cursor: pointer;
    margin-top: 15px;
    transition: background 0.2s;
}

.btn-checkout:hover {
    background: #e68a00;
}

.empty-cart {
    text-align: center;
    padding: 40px;
    color: #666;
    font-size: 18px;
}

/* ==================== CHECKOUT ==================== */
.checkout-modal-content {
    max-width: 900px;
    width: 95%;
    padding: 30px;
}

.checkout-container {
    display: grid;
    grid-template-columns: 2fr 1fr;
    gap: 30px;
}

.checkout-section {
    background: #f8f9fa;
    border-radius: 8px;
    padding: 20px;
    margin-bottom: 15px;
}

.checkout-section h3 {
    font-size: 18px;
    margin-bottom: 15px;
    color: #131921;
    display: flex;
    align-items: center;
    gap: 8px;
}

.form-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-bottom: 12px;
}

.checkout-section input,
.checkout-section select {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 14px;
}

.payment-options {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.payment-option {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px;
    border: 1px solid #ddd;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.2s;
}

.payment-option:hover {
    border-color: #ff9900;
}

.payment-option input {
    width: 16px;
    height: 16px;
}

.card-inputs {
    margin-top: 15px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.card-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
}

#card-form input {
    padding: 10px 12px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 14px;
    font-family: monospace;
}

.order-summary {
    background: white;
    border: 1px solid #ddd;
    border-radius: 8px;
    padding: 20px;
    height: fit-content;
    position: sticky;
    top: 90px;
}

.order-summary h3 {
    font-size: 20px;
    margin-bottom: 15px;
    color: #131921;
}

.order-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
    font-size: 14px;
}

.item-qty {
    color: #666;
    font-weight: 600;
}

.summary-total {
    margin-top: 15px;
    padding-top: 15px;
    border-top: 2px solid #ddd;
}

.grand-total {
    font-size: 22px;
    font-weight: 700;
}

.btn-pay-now {
    width: 100%;
    background: linear-gradient(135deg, #e68a00 0%, #ff9900 100%);
    color: white;
    border: none;
    padding: 14px;
    border-radius: 6px;
    font-size: 18px;
    font-weight: 700;
    cursor: pointer;
    margin-top: 20px;
    transition: all 0.2s;
}

.btn-pay-now:hover {
    background: linear-gradient(135deg, #d47c00 0%, #e68a00 100%);
}

.btn-pay-now:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}

.payment-success,
.payment-error {
    text-align: center;
    padding: 30px;
    border-radius: 8px;
    margin-top: 20px;
}

.payment-success {
    background: #d4edda;
    border: 1px solid #c3e6cb;
    color: #155724;
}

.payment-error {
    background: #f8d7da;
    border: 1px solid #f5c6cb;
    color: #721c24;
}

.success-icon {
    font-size: 48px;
    color: #27ae60;
    margin-bottom: 15px;
}

.error-icon {
    font-size: 48px;
    color: #e74c3c;
    margin-bottom: 15px;
}

/* ==================== ORDERS ==================== */
.orders-list {
    max-height: 500px;
    overflow-y: auto;
}

.order-card {
    background: white;
    border: 1px solid #ddd;
    border-radius: 8px;
    padding: 15px;
    margin-bottom: 12px;
}

.order-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
}

.order-id {
    font-weight: 700;
    color: #007185;
}

.order-status {
    padding: 4px 10px;
    border-radius: 12px;
    font-size: 12px;
    font-weight: 600;
}

.order-status.processing { background: #fff3cd; color: #856404; }
.order-status.delivered { background: #d4edda; color: #155724; }

.order-details {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 13px;
}

.order-total {
    font-weight: 700;
}

.empty-orders {
    text-align: center;
    padding: 40px;
    color: #666;
}

.empty-orders i {
    font-size: 48px;
    margin-bottom: 15px;
}

/* ==================== PRODUCT MODAL ==================== */
.product-modal-content {
    max-width: 900px;
    padding: 30px;
}

.product-detail-container {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 40px;
}

.product-detail-images .main-image {
    width: 100%;
    margin-bottom: 20px;
}

.main-image img {
    width: 100%;
    border-radius: 8px;
    max-height: 400px;
    object-fit: contain;
    background: white;
}

.thumbnail-gallery {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
}

.thumbnail {
    width: 80px;
    height: 80px;
    border: 2px solid transparent;
    border-radius: 4px;
    overflow: hidden;
    cursor: pointer;
}

.thumbnail.active {
    border-color: #ff9900;
}

.thumbnail img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.product-detail-info {
    display: flex;
    flex-direction: column;
    gap: 15px;
}

.product-detail-info h2 {
    font-size: 22px;
    color: #131921;
}

.product-meta {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 0;
    border-bottom: 1px solid #e0e0e0;
}

.rating-row {
    display: flex;
    align-items: center;
    gap: 8px;
}

.stars {
    color: #ffa41c;
    font-size: 15px;
}

.review-count {
    font-size: 14px;
    color: #666;
}

.price {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 0;
}

.current-price {
    font-size: 24px;
    font-weight: 700;
    color: #131921;
}

.product-description h3,
.product-features h3,
.similar-products h3 {
    font-size: 17px;
    color: #131921;
    margin-bottom: 10px;
}

.product-description p {
    color: #555;
    line-height: 1.6;
}

.product-actions {
    display: flex;
    gap: 12px;
    margin: 15px 0;
}

.btn-add-to-cart {
    flex: 1;
    background: #ff9900;
    color: white;
    border: none;
    padding: 12px;
    border-radius: 4px;
    font-size: 16px;
    font-weight: 700;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
}

.btn-add-to-cart:hover {
    background: #e68a00;
}

.btn-wishlist {
    flex: 1;
    background: #fff;
    color: #131921;
    border: 1px solid #ddd;
    padding: 12px;
    border-radius: 4px;
    font-size: 16px;
    font-weight: 600;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
}

.btn-wishlist:hover {
    background: #f5f5f5;
}

.product-features ul {
    list-style: none;
    padding: 0;
}

.product-features li {
    margin-bottom: 6px;
    color: #555;
    position: relative;
    padding-left: 22px;
}

.product-features li::before {
    content: '\f00c';
    font-family: 'Font Awesome 6 Free';
    font-weight: 900;
    position: absolute;
    left: 0;
    color: #27ae60;
}

.similar-products {
    margin-top: 20px;
}

/* ==================== MODALS ==================== */
.modal {
    display: none;
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    z-index: 2000;
    overflow-y: auto;
}

.modal-content {
    background: white;
    margin: 40px auto;
    border-radius: 8px;
    position: relative;
    max-width: 1000px;
    width: 95%;
    box-shadow: 0 10px 30px rgba(0,0,0,0.2);
}

.close {
    position: absolute;
    right: 20px;
    top: 15px;
    font-size: 28px;
    cursor: pointer;
    color: #666;
    z-index: 1;
}

.close:hover {
    color: #131921;
}

/* ==================== LOGIN MODAL ==================== */
.form-group {
    margin-bottom: 15px;
}

.form-group label {
    display: block;
    font-size: 13px;
    color: #666;
    margin-bottom: 5px;
}

.form-group input {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 14px;
}

.form-footer {
    text-align: center;
    margin-top: 15px;
    font-size: 14px;
}

.form-footer a {
    color: #ff9900;
    cursor: pointer;
}

/* ==================== FOOTER ==================== */
.footer {
    background: #232f3e;
    color: #a0aec0;
    padding: 40px 20px 20px;
    margin-top: auto;
}

.footer-content {
    max-width: 1400px;
    margin: 0 auto;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 30px;
    margin-bottom: 25px;
}

.footer-section h3 {
    font-size: 16px;
    margin-bottom: 15px;
    color: white;
}

.footer-section ul {
    list-style: none;
}

.footer-section li {
    margin-bottom: 8px;
}

.footer-section a {
    color: #cdd6dc;
    text-decoration: none;
    font-size: 14px;
}

.footer-section a:hover {
    text-decoration: underline;
    color: white;
}

.social-icons {
    display: flex;
    gap: 10px;
    margin-top: 10px;
}

.social-icons i {
    font-size: 24px;
    color: #a0aec0;
    cursor: pointer;
}

.social-icons i:hover {
    color: white;
}

.footer-bottom {
    text-align: center;
    padding-top: 20px;
    border-top: 1px solid #3a4553;
    font-size: 13px;
    color: #666;
}

/* ==================== ALERTS ==================== */
.alert {
    padding: 12px 20px;
    border-radius: 6px;
    margin-bottom: 15px;
    font-size: 14px;
}

.alert-error {
    background: #fef2f2;
    color: #c53030;
    border: 1px solid #fecaca;
}

.alert-success {
    background: #f0fdf4;
    color: #15803d;
    border: 1px solid #bbf7d0;
}

.alert-info {
    background: #eff6ff;
    color: #2563eb;
    border: 1px solid #bfdbfe;
}

/* ==================== LOADING ==================== */
.loading {
    text-align: center;
    padding: 40px;
    color: #666;
    font-size: 16px;
}

.loading::after {
    content: '...';
    animation: loadingDots 1.5s infinite;
}

@keyframes loadingDots {
    0% { content: '.'; }
    33% { content: '..'; }
    66% { content: '...'; }
    100% { content: ''; }
}

/* ==================== RESPONSIVE ==================== */
@media (max-width: 768px) {
    .header-top {
        flex-direction: column;
        gap: 15px;
    }
    .search-container {
        margin: 10px 0;
        max-width: 100%;
    }
    .nav {
        flex-wrap: wrap;
    }
    .nav-link {
        padding: 10px 12px;
        font-size: 12px;
    }
    .hero-section h1 {
        font-size: 32px;
    }
    .products-page {
        flex-direction: column;
    }
    .filters-sidebar {
        position: static;
        width: 100%;
    }
    .checkout-container {
        grid-template-columns: 1fr;
    }
    .checkout-modal-content {
        padding: 15px;
    }
}

@keyframes fadeIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
}

.animate-fade-in {
    animation: fadeIn 0.3s ease-out;
}
"""

css_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'style.css')
with open(css_path, 'w', encoding='utf-8') as f:
    f.write(CSS)
print(f"Wrote {len(CSS)} bytes to {css_path}")
