
'use strict';

// ========================================
// MotoGear - Motorcycle Online Ordering
// ========================================

const CART_KEY = 'motoCart';
const ORDERS_KEY = 'motoOrders';

let cart = JSON.parse(localStorage.getItem(CART_KEY)) || [];
let orders = JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];

let activeCategory = 'all';

// ========================================
// HELPER FUNCTIONS
// ========================================

function saveCart() {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function saveOrders() {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

function formatPrice(price) {
    return '₱' + Number(price).toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function showToast(message) {
    const toast = document.getElementById('toast');

    if (!toast) return;

    toast.textContent = message;
    toast.classList.add('show');

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
        toast.classList.remove('show');
    }, 2500);
}

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);
}

// ========================================
// PRODUCT INFORMATION
// ========================================

function getProductImage(productName) {
    const cards = document.querySelectorAll('.product-card');

    for (const card of cards) {
        const name = card.querySelector('h3')?.textContent.trim();

        if (name === productName) {
            return card.querySelector('img')?.src || '';
        }
    }

    return '';
}

// ========================================
// ADD TO CART
// ========================================

function addToCart(name, price) {
    price = Number(price);

    if (!name || !Number.isFinite(price) || price <= 0) {
        showToast('Invalid product information.');
        return;
    }

    const existingItem = cart.find(item => item.name === name);

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            name: name,
            price: price,
            quantity: 1,
            image: getProductImage(name)
        });
    }

    saveCart();
    displayCart();

    showToast(name + ' added to cart!');
}

// ========================================
// DISPLAY CART
// ========================================

function displayCart() {
    const cartItems = document.getElementById('cartItems');
    const cartCount = document.getElementById('cartCount');
    const cartTotal = document.getElementById('cartTotal');

    let total = 0;
    let itemCount = 0;

    if (cartItems) {
        if (cart.length === 0) {
            cartItems.innerHTML = '<p class="empty-cart">Your cart is empty.</p>';
        } else {
            cartItems.innerHTML = cart.map((item, index) => {
                const subtotal = item.price * item.quantity;

                total += subtotal;
                itemCount += item.quantity;

                return `
                    <div class="cart-item">
                        <img src="${escapeHTML(item.image || '')}"
                             alt="${escapeHTML(item.name)}"
                             onerror="this.style.display='none'">

                        <div class="cart-item-info">
                            <h4>${escapeHTML(item.name)}</h4>
                            <p>${formatPrice(item.price)}</p>

                            <div class="quantity-controls">
                                <button type="button"
                                    onclick="changeQuantity(${index}, -1)">−</button>

                                <span>${item.quantity}</span>

                                <button type="button"
                                    onclick="changeQuantity(${index}, 1)">+</button>
                            </div>
                        </div>

                        <div class="cart-item-actions">
                            <strong>${formatPrice(subtotal)}</strong>

                            <button type="button"
                                onclick="removeItem(${index})">
                                Remove
                            </button>
                        </div>
                    </div>
                `;
            }).join('');
        }
    } else {
        cart.forEach(item => {
            total += item.price * item.quantity;
            itemCount += item.quantity;
        });
    }

    if (cartCount) {
        cartCount.textContent = itemCount;
    }

    if (cartTotal) {
        cartTotal.textContent = formatPrice(total);
    }

    const checkoutBtn = document.getElementById('checkoutBtn');

    if (checkoutBtn) {
        checkoutBtn.disabled = cart.length === 0;
    }
}

// ========================================
// CHANGE PRODUCT QUANTITY
// ========================================

function changeQuantity(index, amount) {
    if (!cart[index]) return;

    cart[index].quantity += amount;

    if (cart[index].quantity <= 0) {
        cart.splice(index, 1);
    }

    saveCart();
    displayCart();
}

// ========================================
// REMOVE PRODUCT FROM CART
// ========================================

function removeItem(index) {
    if (!cart[index]) return;

    const removedName = cart[index].name;

    cart.splice(index, 1);

    saveCart();
    displayCart();

    showToast(removedName + ' removed from cart.');
}

// ========================================
// CART OPEN AND CLOSE
// ========================================

function openCart() {
    document.getElementById('cartOverlay')?.classList.add('show');
    document.getElementById('cartDrawer')?.classList.add('open');
}

function closeCart() {
    document.getElementById('cartOverlay')?.classList.remove('show');
    document.getElementById('cartDrawer')?.classList.remove('open');
}

// ========================================
// CHECKOUT MODAL
// ========================================

function openCheckout() {
    if (cart.length === 0) {
        showToast('Your cart is empty.');
        return;
    }

    closeCart();

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    const checkoutTotal = document.getElementById('checkoutTotal');

    if (checkoutTotal) {
        checkoutTotal.textContent = formatPrice(total);
    }

    document.getElementById('checkoutModal')?.classList.remove('hidden');
}

function closeCheckout() {
    document.getElementById('checkoutModal')?.classList.add('hidden');
}

// ========================================
// PLACE ORDER
// ========================================

function placeOrder(event) {
    event.preventDefault();

    if (cart.length === 0) {
        showToast('Your cart is empty.');
        return;
    }

    const customerName = document.getElementById('customerName').value.trim();
    const customerPhone = document.getElementById('customerPhone').value.trim();
    const customerEmail = document.getElementById('customerEmail').value.trim();
    const customerAddress = document.getElementById('customerAddress').value.trim();
    const paymentMethod = document.getElementById('paymentMethod').value;

    if (!customerName || !customerPhone || !customerAddress || !paymentMethod) {
        showToast('Please complete all required fields.');
        return;
    }

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    const order = {
        id: 'MG-' + Date.now(),
        customerName: customerName,
        customerPhone: customerPhone,
        customerEmail: customerEmail,
        customerAddress: customerAddress,
        paymentMethod: paymentMethod,
        items: cart.map(item => ({ ...item })),
        total: total,
        status: 'Pending',
        date: new Date().toLocaleString('en-PH')
    };

    orders.push(order);

    saveOrders();

    cart = [];

    saveCart();
    displayCart();

    closeCheckout();

    document.getElementById('checkoutForm').reset();

    showReceipt(order);
    displayOrders();

    showToast('Your order has been placed successfully!');
}

// ========================================
// DISPLAY RECEIPT
// ========================================

function showReceipt(order) {
    const receiptContent = document.getElementById('receiptContent');

    if (!receiptContent) return;

    const itemsHTML = order.items.map(item => `
        <div class="receipt-item">
            <span>${escapeHTML(item.name)} × ${item.quantity}</span>
            <strong>${formatPrice(item.price * item.quantity)}</strong>
        </div>
    `).join('');

    receiptContent.innerHTML = `
        <h3> MotoGear Order Receipt </h3>

        <p><strong>Order ID:</strong> ${escapeHTML(order.id)}</p>
        <p><strong>Date:</strong> ${escapeHTML(order.date)}</p>

        <hr>

        <p><strong>Customer:</strong> ${escapeHTML(order.customerName)}</p>
        <p><strong>Phone:</strong> ${escapeHTML(order.customerPhone)}</p>
        <p><strong>Address:</strong> ${escapeHTML(order.customerAddress)}</p>
        <p><strong>Payment:</strong> ${escapeHTML(order.paymentMethod)}</p>

        <hr>

        <h4>Ordered Products</h4>

        ${itemsHTML}

        <hr>

        <h3>Total: ${formatPrice(order.total)}</h3>
        <p><strong>Status:</strong> ${escapeHTML(order.status)}</p>

        <p>Thank you for shopping at MotoGear!</p>

        <button type="button" onclick="window.print()">
            Print Receipt
        </button>
    `;

    document.getElementById('receiptModal')?.classList.remove('hidden');
}

function closeReceipt() {
    document.getElementById('receiptModal')?.classList.add('hidden');
}

// ========================================
// DISPLAY CUSTOMER ORDERS
// ========================================

function displayOrders() {
    const tableBody = document.getElementById('orderTableBody');

    if (!tableBody) return;

    const totalOrders = orders.length;

    const pendingOrders = orders.filter(
        order => order.status === 'Pending'
    ).length;

    const completedOrders = orders.filter(
        order => order.status === 'Completed'
    ).length;

    document.getElementById('totalOrders').textContent = totalOrders;
    document.getElementById('pendingOrders').textContent = pendingOrders;
    document.getElementById('completedOrders').textContent = completedOrders;

    const searchValue = (
        document.getElementById('orderSearch')?.value || ''
    ).toLowerCase();

    const filteredOrders = orders.filter(order =>
        order.id.toLowerCase().includes(searchValue) ||
        order.customerName.toLowerCase().includes(searchValue)
    );

    if (filteredOrders.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6">No orders available.</td>
            </tr>
        `;
        return;
    }

    tableBody.innerHTML = filteredOrders.map(order => `
        <tr>
            <td>${escapeHTML(order.id)}</td>
            <td>${escapeHTML(order.customerName)}</td>
            <td>${escapeHTML(order.date)}</td>
            <td>${formatPrice(order.total)}</td>
            <td>
                <span class="status ${order.status.toLowerCase()}">
                    ${escapeHTML(order.status)}
                </span>
            </td>
            <td>
                <button type="button"
                    onclick="viewOrder('${escapeHTML(order.id)}')">
                    View
                </button>
            </td>
        </tr>
    `).join('');
}

// ========================================
// VIEW ORDER DETAILS
// ========================================

function viewOrder(orderId) {
    const order = orders.find(item => item.id === orderId);

    if (order) {
        showReceipt(order);
    }
}

// ========================================
// PRODUCT SEARCH AND FILTER
// ========================================

function filterProducts() {
    const searchValue = (
        document.getElementById('productSearch')?.value || ''
    ).toLowerCase();

    const categoryValue =
        document.getElementById('categoryFilter')?.value || activeCategory;

    const selectedCategory = categoryValue === 'all'
        ? activeCategory
        : categoryValue;

    document.querySelectorAll('.product-card').forEach(card => {
        const productName =
            card.querySelector('h3')?.textContent.toLowerCase() || '';

        const productDescription =
            card.textContent.toLowerCase();

        const productCategory =
            card.dataset.category || '';

        const matchesSearch =
            productName.includes(searchValue) ||
            productDescription.includes(searchValue);

        const matchesCategory =
            selectedCategory === 'all' ||
            productCategory.toLowerCase() === selectedCategory.toLowerCase();

        card.style.display =
            matchesSearch && matchesCategory ? '' : 'none';
    });
}

// ========================================
// CATEGORY BUTTONS
// ========================================

function setupCategoryButtons() {
    const buttons = document.querySelectorAll('.category-btn');

    buttons.forEach(button => {
        button.addEventListener('click', () => {
            buttons.forEach(btn => btn.classList.remove('active'));

            button.classList.add('active');

            const categoryText = button.textContent.trim().toLowerCase();

            const categories = {
                'all products': 'all',
                'helmets': 'Helmets',
                'parts': 'Parts',
                'accessories': 'Accessories',
                'riding gear': 'Riding Gear'
            };

            activeCategory = categories[categoryText] || 'all';

            const categoryFilter =
                document.getElementById('categoryFilter');

            if (categoryFilter) {
                categoryFilter.value = activeCategory;
            }

            filterProducts();
        });
    });
}

// ========================================
// MOBILE MENU
// ========================================

function toggleMenu() {
    document.querySelector('.site-header nav')?.classList.toggle('open');
}

// ========================================
// EVENT LISTENERS
// ========================================

document.addEventListener('DOMContentLoaded', () => {

    // Display saved cart and orders
    displayCart();
    displayOrders();

    // Cart buttons
    document.querySelector('.cart-nav')?.addEventListener('click', openCart);

    document.getElementById('closeCart')
        ?.addEventListener('click', closeCart);

    document.getElementById('cartOverlay')
        ?.addEventListener('click', closeCart);

    // Checkout
    document.getElementById('checkoutBtn')
        ?.addEventListener('click', openCheckout);

    document.getElementById('checkoutForm')
        ?.addEventListener('submit', placeOrder);

    // Search
    document.getElementById('productSearch')
        ?.addEventListener('input', filterProducts);

    document.getElementById('categoryFilter')
        ?.addEventListener('change', () => {
            activeCategory = 'all';
            filterProducts();
        });

    document.getElementById('orderSearch')
        ?.addEventListener('input', displayOrders);

    // Mobile navigation
    document.querySelector('.menu-toggle')
        ?.addEventListener('click', toggleMenu);

    // Category buttons
    setupCategoryButtons();

    // Close modal when clicking outside its content
    document.getElementById('checkoutModal')
        ?.addEventListener('click', event => {
            if (event.target.id === 'checkoutModal') {
                closeCheckout();
            }
        });

    document.getElementById('receiptModal')
        ?.addEventListener('click', event => {
            if (event.target.id === 'receiptModal') {
                closeReceipt();
            }
        });
});
