/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { GoogleGenAI, Type } from "@google/genai";

// --- TYPES ---
interface Product {
    id: number;
    name: string;
    price: number;
    image: string;
    description: string;
    weight: string;
}

interface CartItem extends Product {
    quantity: number;
}

// --- STATE ---
let products: Product[] = [];
let cart: CartItem[] = [];

// --- CONSTANTS ---
const initialProductsData: Omit<Product, 'description'>[] = [
    { id: 1, name: 'Thốt Nốt Tươi', price: 85000, image: 'https://i.imgur.com/JvDBT3Y.jpeg', weight: '1kg' },
    { id: 2, name: 'Nước Thốt Nốt', price: 20000, image: 'https://i.imgur.com/Y1NmM3W.jpeg', weight: 'Chai 1000ml' },
    { id: 3, name: 'Thốt Nốt Rim', price: 120000, image: 'https://i.imgur.com/z4bL7M5.jpeg', weight: 'Hũ 500g' },
    { id: 4, name: 'Đường Thốt Nốt Viên', price: 30000, image: 'https://i.imgur.com/mJ2Vd5g.png', weight: 'Túi 500g' },
    { id: 5, name: 'Đường Chảy Thốt Nốt', price: 40000, image: 'https://i.imgur.com/JvDBT3Y.jpeg', weight: 'Hũ 500g' },
    { id: 6, name: 'Bánh Bò Thốt Nốt', price: 40000, image: 'https://i.imgur.com/OFlc2vD.jpeg', weight: 'Hộp 4 bánh' },
    { id: 7, name: 'Rượu Thốt Nốt', price: 120000, image: 'https://i.imgur.com/uR2iR5x.jpeg', weight: 'Chai 750ml' },
];

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- DOM ELEMENTS ---
const productsContainer = document.getElementById('products-container') as HTMLElement;
const cartIcon = document.getElementById('cart-icon') as HTMLElement;
const cartCount = document.getElementById('cart-count') as HTMLElement;
const cartSidebar = document.getElementById('cart-sidebar') as HTMLElement;
const cartOverlay = document.getElementById('cart-overlay') as HTMLElement;
const closeCartBtn = document.getElementById('close-cart-btn') as HTMLElement;
const cartItemsContainer = document.getElementById('cart-items-container') as HTMLElement;
const cartTotalPrice = document.getElementById('cart-total-price') as HTMLElement;
const checkoutBtn = document.getElementById('checkout-btn') as HTMLElement;
const loadingSpinner = document.getElementById('loading-spinner') as HTMLElement;

const checkoutModal = document.getElementById('checkout-modal') as HTMLElement;
const closeCheckoutModalBtn = document.getElementById('close-checkout-modal-btn') as HTMLElement;
const checkoutForm = document.getElementById('checkout-form') as HTMLFormElement;
const checkoutItemsContainer = document.getElementById('checkout-items') as HTMLElement;
const checkoutTotal = document.getElementById('checkout-total') as HTMLElement;
const confirmOrderBtn = document.getElementById('confirm-order-btn') as HTMLButtonElement;
const loyalCustomerGroup = document.getElementById('loyal-customer-group') as HTMLElement;
const loyalCustomerSelect = document.getElementById('loyal-customer-select') as HTMLSelectElement;
const customerNameInput = document.getElementById('customer-name') as HTMLInputElement;

const successModal = document.getElementById('success-modal') as HTMLElement;
const closeSuccessModalBtn = document.getElementById('close-success-modal-btn') as HTMLElement;
const successCustomerMessage = document.getElementById('success-customer-message') as HTMLElement;
const successOwnerSummary = document.getElementById('success-owner-summary') as HTMLElement;


// --- UTILITY FUNCTIONS ---
const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
};

// --- MODAL LOGIC ---
function openModal(modal: HTMLElement) {
    modal.setAttribute('aria-hidden', 'false');
    const firstFocusable = modal.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])') as HTMLElement;
    if (firstFocusable) {
        firstFocusable.focus();
    }
}

function closeModal(modal: HTMLElement) {
    modal.setAttribute('aria-hidden', 'true');
}

// --- GEMINI API ---
async function generateProductDescriptions(): Promise<Product[]> {
    const model = 'gemini-2.5-flash';
    const describedProducts: Product[] = [];

    for (const p of initialProductsData) {
        try {
            const prompt = `Viết mô tả cho sản phẩm "${p.name}" trong đúng 2 câu ngắn gọn. Câu đầu tiên tập trung vào hương vị đặc trưng. Câu thứ hai nêu bật công dụng hoặc điểm độc đáo của sản phẩm.`;
            const response = await ai.models.generateContent({ model, contents: prompt });
            const description = response.text || "Hương vị tuyệt hảo từ thiên nhiên.";
            describedProducts.push({
                ...p,
                description,
            });
        } catch (error) {
            console.error(`Lỗi khi tạo mô tả cho ${p.name}:`, error);
            describedProducts.push({
                ...p,
                description: "Sản phẩm chất lượng cao từ thốt nốt, mang đậm hương vị quê hương.",
            });
        }
    }
    return describedProducts;
}

async function processOrderWithAI(customerDetails: { name: string; phone: string; address: string; type: string }, orderCart: CartItem[]): Promise<{ customerMessage: string; ownerSummary: string }> {
    const model = 'gemini-2.5-flash';

    const orderDetails = orderCart.map(item => `- ${item.name} (x${item.quantity}): ${formatCurrency(item.price * item.quantity)}`).join('\n');
    const total = orderCart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const customerTypeVietnamese = customerDetails.type === 'loyal' ? 'Khách hàng thân thiết' : 'Khách lần đầu';

    const prompt = `
        Một khách hàng vừa đặt hàng từ cửa hàng "Đặc Sản Thốt Nốt".
        Dưới đây là thông tin chi tiết:

        **Thông tin khách hàng:**
        - Tên: ${customerDetails.name}
        - SĐT: ${customerDetails.phone}
        - Địa chỉ: ${customerDetails.address}
        - Phân loại: ${customerTypeVietnamese}

        **Chi tiết đơn hàng:**
        ${orderDetails}
        - **Tổng cộng: ${formatCurrency(total)}**

        Dựa vào thông tin trên, hãy tạo ra:
        1. Một lời cảm ơn thân thiện và chuyên nghiệp gửi đến khách hàng, xác nhận đơn hàng đã được nhận. Tùy chỉnh lời chào dựa trên việc họ là "Khách lần đầu" hay "Khách hàng thân thiết". Ví dụ: chào mừng khách mới hoặc cảm ơn sự quay lại của khách cũ.
        2. Một bản tóm tắt đơn hàng ngắn gọn, rõ ràng dành cho chủ cửa hàng, làm nổi bật phân loại khách hàng để dễ nhận biết.
    `;

    try {
        const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        customerMessage: {
                            type: Type.STRING,
                            description: "Lời cảm ơn thân thiện và chuyên nghiệp gửi đến khách hàng. Hãy xác nhận rằng đơn hàng của họ đã được nhận và sẽ được xử lý sớm. Tùy chỉnh lời chào dựa trên việc họ là khách mới hay khách thân thiết."
                        },
                        ownerSummary: {
                            type: Type.STRING,
                            description: "Một bản tóm tắt đơn hàng ngắn gọn, rõ ràng dành cho chủ cửa hàng. Định dạng nó một cách sạch sẽ để dễ dàng sao chép và xử lý, bao gồm tất cả thông tin khách hàng, chi tiết đơn hàng, và làm nổi bật phân loại khách hàng."
                        }
                    },
                    required: ["customerMessage", "ownerSummary"]
                }
            }
        });
        
        const responseText = response.text.trim();
        const parsedResponse = JSON.parse(responseText);

        return {
            customerMessage: parsedResponse.customerMessage || "Cảm ơn bạn đã đặt hàng! Chúng tôi sẽ liên hệ sớm.",
            ownerSummary: parsedResponse.ownerSummary || "Không thể tạo tóm tắt đơn hàng."
        };
    } catch (error) {
        console.error("Lỗi khi xử lý đơn hàng với AI:", error);
        // Fallback response
        const fallbackOwnerSummary = `
ĐƠN HÀNG MỚI
--------------------
Khách hàng: ${customerDetails.name}
SĐT: ${customerDetails.phone}
Địa chỉ: ${customerDetails.address}
Phân loại: ${customerTypeVietnamese}
--------------------
${orderDetails}
--------------------
TỔNG CỘNG: ${formatCurrency(total)}
            `.trim();

        return {
            customerMessage: `Cảm ơn ${customerDetails.name} đã đặt hàng! Chúng tôi đã nhận được đơn của bạn và sẽ liên hệ để xác nhận sớm nhất có thể.`,
            ownerSummary: fallbackOwnerSummary
        };
    }
}


// --- RENDERING ---
function renderProducts() {
    productsContainer.innerHTML = '';
    products.forEach(product => {
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
        productCard.innerHTML = `
            <img src="${product.image}" alt="${product.name}" class="product-image">
            <div class="product-info">
                <h3 class="product-name">${product.name}</h3>
                <p class="product-description">${product.description}</p>
                <div class="product-meta">
                    <p class="product-price">${formatCurrency(product.price)}</p>
                    <p class="product-weight">${product.weight}</p>
                </div>
                <button class="add-to-cart-btn" data-id="${product.id}">Thêm vào giỏ</button>
            </div>
        `;
        productsContainer.appendChild(productCard);
    });
}

function renderCart() {
    cartItemsContainer.innerHTML = '';
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p class="empty-cart-message">Giỏ hàng của bạn đang trống.</p>';
    } else {
        cart.forEach(item => {
            const cartItemEl = document.createElement('div');
            cartItemEl.className = 'cart-item';
            cartItemEl.innerHTML = `
                <img src="${item.image}" alt="${item.name}" class="cart-item-image">
                <div class="cart-item-details">
                    <p class="cart-item-name">${item.name}</p>
                    <p class="cart-item-meta">${formatCurrency(item.price)} / ${item.weight}</p>
                </div>
                <div class="cart-item-actions">
                    <button class="quantity-btn" data-id="${item.id}" data-change="-1" aria-label="Giảm số lượng ${item.name}">-</button>
                    <span class="item-quantity" aria-live="polite">${item.quantity}</span>
                    <button class="quantity-btn" data-id="${item.id}" data-change="1" aria-label="Tăng số lượng ${item.name}">+</button>
                </div>
            `;
            cartItemsContainer.appendChild(cartItemEl);
        });
    }

    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    cartTotalPrice.textContent = formatCurrency(total);

    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.textContent = totalItems.toString();
    cartCount.style.display = totalItems > 0 ? 'flex' : 'none';
}

function renderCheckoutSummary() {
    checkoutItemsContainer.innerHTML = '';
    if (cart.length === 0) {
        checkoutItemsContainer.innerHTML = '<p>Không có sản phẩm nào trong giỏ.</p>';
        confirmOrderBtn.disabled = true;
    } else {
        cart.forEach(item => {
            const itemEl = document.createElement('p');
            itemEl.innerHTML = `<span>${item.name} x ${item.quantity}</span> <strong>${formatCurrency(item.price * item.quantity)}</strong>`;
            checkoutItemsContainer.appendChild(itemEl);
        });
        const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
        checkoutTotal.innerHTML = `<span>Tổng cộng:</span> <strong>${formatCurrency(total)}</strong>`;
        confirmOrderBtn.disabled = false;
    }
}

// --- CART LOGIC ---
function addToCart(productId: number) {
    const existingItem = cart.find(item => item.id === productId);
    if (existingItem) {
        existingItem.quantity++;
    } else {
        const product = products.find(p => p.id === productId);
        if (product) {
            cart.push({ ...product, quantity: 1 });
        }
    }
    renderCart();
}

function updateCartItemQuantity(productId: number, change: number) {
    const itemIndex = cart.findIndex(item => item.id === productId);
    if (itemIndex > -1) {
        cart[itemIndex].quantity += change;
        if (cart[itemIndex].quantity <= 0) {
            cart.splice(itemIndex, 1);
        }
    }
    renderCart();
}

function toggleCart() {
    const isOpen = cartSidebar.classList.toggle('open');
    cartOverlay.classList.toggle('open');
    if (isOpen) {
        cartSidebar.setAttribute('aria-hidden', 'false');
        closeCartBtn.focus();
    } else {
        cartSidebar.setAttribute('aria-hidden', 'true');
        cartIcon.focus();
    }
}

// --- EVENT LISTENERS ---
function setupEventListeners() {
    productsContainer.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        if (target.matches('.add-to-cart-btn')) {
            const productId = parseInt(target.dataset.id || '0');
            addToCart(productId);
            toggleCart();
        }
    });

    cartIcon.addEventListener('click', toggleCart);
    closeCartBtn.addEventListener('click', toggleCart);
    cartOverlay.addEventListener('click', toggleCart);

    cartItemsContainer.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        if (target.matches('.quantity-btn')) {
            const productId = parseInt(target.dataset.id || '0');
            const change = parseInt(target.dataset.change || '0');
            updateCartItemQuantity(productId, change);
        }
    });

    checkoutBtn.addEventListener('click', () => {
        if (cart.length > 0) {
            toggleCart(); // Close cart before opening modal
            renderCheckoutSummary();
            openModal(checkoutModal);
        } else {
            alert('Giỏ hàng của bạn đang trống.');
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (cartSidebar.classList.contains('open')) {
                toggleCart();
            }
            if (checkoutModal.getAttribute('aria-hidden') === 'false') {
                closeModal(checkoutModal);
            }
            if (successModal.getAttribute('aria-hidden') === 'false') {
                closeModal(successModal);
            }
        }
    });

    // Modal Listeners
    closeCheckoutModalBtn.addEventListener('click', () => closeModal(checkoutModal));
    checkoutModal.addEventListener('click', (e) => {
        if (e.target === checkoutModal) closeModal(checkoutModal);
    });

    closeSuccessModalBtn.addEventListener('click', () => closeModal(successModal));
    successModal.addEventListener('click', (e) => {
        if (e.target === successModal) closeModal(successModal);
    });

    // Handle loyal customer selection
    checkoutForm.addEventListener('change', (e) => {
        const target = e.target as HTMLInputElement;
        if (target.name === 'customer-type') {
            if (target.value === 'loyal') {
                loyalCustomerGroup.classList.remove('hidden');
            } else {
                loyalCustomerGroup.classList.add('hidden');
                loyalCustomerSelect.value = '';
            }
        }
    });

    loyalCustomerSelect.addEventListener('change', () => {
        if (loyalCustomerSelect.value) {
            customerNameInput.value = loyalCustomerSelect.value;
        }
    });

    checkoutForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (cart.length === 0) return;

        const formData = new FormData(checkoutForm);
        const customerDetails = {
            name: formData.get('name') as string,
            phone: formData.get('phone') as string,
            address: formData.get('address') as string,
            type: formData.get('customer-type') as string,
        };

        loadingSpinner.querySelector('p')!.textContent = 'Đang xác nhận đơn hàng...';
        loadingSpinner.style.display = 'flex';
        confirmOrderBtn.disabled = true;

        const result = await processOrderWithAI(customerDetails, cart);

        loadingSpinner.style.display = 'none';
        confirmOrderBtn.disabled = false;
        loadingSpinner.querySelector('p')!.textContent = 'Đang tạo mô tả sản phẩm bằng AI...';

        successCustomerMessage.textContent = result.customerMessage;
        successOwnerSummary.textContent = result.ownerSummary;
        
        closeModal(checkoutModal);
        openModal(successModal);

        cart = [];
        renderCart();
        checkoutForm.reset();
        loyalCustomerGroup.classList.add('hidden');
    });
}

// --- INITIALIZATION ---
async function initializeApp() {
    loadingSpinner.style.display = 'flex';
    products = await generateProductDescriptions();
    loadingSpinner.style.display = 'none';
    
    renderProducts();
    renderCart();
    setupEventListeners();
}

initializeApp();