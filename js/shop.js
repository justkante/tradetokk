import { db, auth } from './firebase-config.js';
import { 
    collection, 
    getDocs, 
    query, 
    where, 
    orderBy, 
    limit 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { AuthGuard } from './auth-guard.js';
import { formatPrice } from './utils.js';

/**
 * Shop Page Controller
 */
export const Shop = {
    products: [],
    filteredProducts: [],
    currentCategory: 'all',
    searchQuery: '',
    currentProduct: null,
    
    // DOM Elements
    grid: null,
    searchInput: null,
    categoryChips: null,
    modal: null,

    async init() {
        this.grid = document.getElementById('product-grid');
        this.searchInput = document.getElementById('search-input');
        this.categoryChips = document.getElementById('category-chips');
        this.modal = document.getElementById('product-modal');

        if (!this.grid) return;

        this.setupEventListeners();
        await this.fetchProducts();
        this.renderGrid();
    },

    setupEventListeners() {
        // Search
        this.searchInput.addEventListener('input', (e) => {
            this.searchQuery = e.target.value.toLowerCase();
            this.applyFilters();
        });

        // Category Filter
        this.categoryChips.addEventListener('click', (e) => {
            const chip = e.target.closest('.chip');
            if (!chip) return;

            // Update UI
            this.categoryChips.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
            chip.classList.add('active');

            // Update State
            this.currentCategory = chip.dataset.category;
            this.applyFilters();
        });

        // Modal Close
        document.getElementById('close-modal').addEventListener('click', () => {
            this.closeModal();
        });

        // Action Buttons in Modal
        document.getElementById('add-to-cart-btn').addEventListener('click', () => {
            AuthGuard.gateAction(() => {
                alert('Added to cart!');
            });
        });

        document.getElementById('message-vendor-btn').addEventListener('click', () => {
            AuthGuard.gateAction(() => {
                if (this.currentProduct && this.currentProduct.vendorId) {
                    window.location.href = `chat.html?vendorId=${this.currentProduct.vendorId}`;
                } else {
                    alert('Vendor information not available');
                }
            });
        });
    },

    async fetchProducts() {
        try {
            const productsRef = collection(db, 'products');
            let q = query(productsRef, orderBy('createdAt', 'desc'), limit(50));
            
            const querySnapshot = await getDocs(q);
            this.products = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            // Fallback for demo
            if (this.products.length === 0) {
                this.products = this.getDemoProducts();
            }
            
            this.filteredProducts = [...this.products];
        } catch (error) {
            console.error("Error fetching products:", error);
            this.products = this.getDemoProducts();
            this.filteredProducts = [...this.products];
        }
    },

    applyFilters() {
        this.filteredProducts = this.products.filter(product => {
            const matchesCategory = this.currentCategory === 'all' || product.category === this.currentCategory;
            const matchesSearch = product.title.toLowerCase().includes(this.searchQuery) || 
                                 product.description.toLowerCase().includes(this.searchQuery);
            return matchesCategory && matchesSearch;
        });
        this.renderGrid();
    },

    renderGrid() {
        this.grid.innerHTML = '';

        if (this.filteredProducts.length === 0) {
            this.grid.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 40px;">
                    <p style="color: var(--text-secondary);">No products match your search.</p>
                </div>
            `;
            return;
        }

        this.filteredProducts.forEach(product => {
            const item = this.createGridItem(product);
            this.grid.appendChild(item);
        });

        // Re-init Lucide
        if (window.lucide) {
            lucide.createIcons();
        }
    },

    createGridItem(product) {
        const div = document.createElement('div');
        div.className = 'grid-item fade-in';
        div.innerHTML = `
            <img src="${product.images[0]}" class="grid-image" loading="lazy">
            <div class="grid-info">
                <div class="grid-title">${product.title}</div>
                <div class="grid-price">${formatPrice(product.price)}</div>
                <div class="grid-vendor">@${product.vendorName}</div>
            </div>
        `;

        div.addEventListener('click', () => this.openProduct(product));
        return div;
    },

    openProduct(product) {
        this.currentProduct = product;
        // Fill Modal
        document.getElementById('modal-gallery').innerHTML = `<img src="${product.images[0]}" alt="${product.title}">`;
        document.getElementById('modal-price').textContent = formatPrice(product.price);
        document.getElementById('modal-title').textContent = product.title;
        document.getElementById('modal-desc').textContent = product.description;
        document.getElementById('modal-vendor-name').textContent = product.vendorName;
        document.getElementById('modal-vendor-avatar').src = product.vendorAvatar || 'https://via.placeholder.com/45';
        
        document.getElementById('modal-likes').innerHTML = `<i data-lucide="heart" style="width: 16px; vertical-align: middle;"></i> ${product.likes || 0} likes`;
        document.getElementById('modal-saves').innerHTML = `<i data-lucide="bookmark" style="width: 16px; vertical-align: middle;"></i> ${product.saves || 0} saves`;

        if (window.lucide) lucide.createIcons();

        this.modal.classList.add('active');
    },

    closeModal() {
        this.modal.classList.remove('active');
    },

    getDemoProducts() {
        return [
            {
                id: 'demo-1',
                title: 'Vintage Denim Jacket',
                description: 'Barely worn, size M. Perfect for campus cool. Material is heavy weight denim.',
                price: 45,
                category: 'Fashion',
                vendorId: 'vendor_1',
                vendorName: 'AlexSells',
                vendorAvatar: 'https://i.pravatar.cc/150?u=alex',
                images: ['https://images.unsplash.com/photo-1576905341935-4081b07c7abc?q=80&w=1000'],
                likes: 124,
                saves: 45,
                createdAt: new Date()
            },
            {
                id: 'demo-2',
                title: 'Textbook: Organic Chemistry',
                description: '9th Edition. No highlighting, basically new. Essential for Chem 101.',
                price: 85,
                category: 'Textbooks',
                vendorId: 'vendor_2',
                vendorName: 'StudyPro',
                vendorAvatar: 'https://i.pravatar.cc/150?u=study',
                images: ['https://images.unsplash.com/photo-1532012197367-2bb0637d121b?q=80&w=1000'],
                likes: 45,
                saves: 12,
                createdAt: new Date()
            },
            {
                id: 'demo-3',
                title: 'Mechanical Keyboard (RGB)',
                description: 'Blue switches, very clicky. USB-C. RGB lighting customizable.',
                price: 60,
                category: 'Electronics',
                vendorId: 'vendor_3',
                vendorName: 'TechHead',
                vendorAvatar: 'https://i.pravatar.cc/150?u=tech',
                images: ['https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?q=80&w=1000'],
                likes: 210,
                saves: 89,
                createdAt: new Date()
            },
            {
                id: 'demo-4',
                title: 'Noise Cancelling Headphones',
                description: 'Sony WH-1000XM4. Like new condition with case.',
                price: 180,
                category: 'Electronics',
                vendorId: 'vendor_3',
                vendorName: 'TechHead',
                vendorAvatar: 'https://i.pravatar.cc/150?u=tech',
                images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=1000'],
                likes: 540,
                saves: 120,
                createdAt: new Date()
            },
            {
                id: 'demo-5',
                title: 'Hydro Flask 32oz',
                description: 'White color, used for one semester. Cleaned thoroughly.',
                price: 25,
                category: 'Dorm Essentials',
                vendorId: 'vendor_4',
                vendorName: 'EcoFriendly',
                vendorAvatar: 'https://i.pravatar.cc/150?u=eco',
                images: ['https://images.unsplash.com/photo-1602143303410-71998853b687?q=80&w=1000'],
                likes: 88,
                saves: 30,
                createdAt: new Date()
            }
        ];
    }
};

// Initialize
document.addEventListener('DOMContentLoaded', () => Shop.init());
