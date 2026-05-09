import { db, auth } from './firebase-config.js';
import { 
    collection, 
    getDocs, 
    query, 
    orderBy, 
    limit, 
    doc, 
    updateDoc, 
    arrayUnion, 
    arrayRemove,
    increment
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { AuthGuard } from './auth-guard.js';
import { formatPrice } from './utils.js';

/**
 * Home Feed Controller
 */
export const HomeFeed = {
    products: [],
    container: null,

    async init() {
        this.container = document.querySelector('.snap-container');
        if (!this.container) return;

        await this.fetchProducts();
        this.renderFeed();
    },

    async fetchProducts() {
        try {
            const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'), limit(10));
            const querySnapshot = await getDocs(q);
            
            this.products = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            // If no products in DB, show demo data
            if (this.products.length === 0) {
                this.products = this.getDemoProducts();
            }
        } catch (error) {
            console.error("Error fetching products:", error);
            this.products = this.getDemoProducts();
        }
    },

    renderFeed() {
        this.container.innerHTML = '';
        
        if (this.products.length === 0) {
            this.container.innerHTML = '<div class="snap-item"><p>No products found.</p></div>';
            return;
        }

        this.products.forEach(product => {
            const slide = this.createProductSlide(product);
            this.container.appendChild(slide);
        });

        // Re-initialize Lucide icons
        if (window.lucide) {
            lucide.createIcons();
        }
    },

    createProductSlide(product) {
        const div = document.createElement('div');
        div.className = 'snap-item';
        div.dataset.id = product.id;

        div.innerHTML = `
            <div class="product-card">
                <div class="product-image-container">
                    <img src="${product.images[0]}" class="product-bg-image" loading="lazy">
                    <div class="product-overlay"></div>
                </div>

                <div class="product-info-overlay">
                    <div class="vendor-info">
                        <img src="${product.vendorAvatar || 'https://via.placeholder.com/40'}" class="avatar vendor-thumb">
                        <span class="vendor-name">@${product.vendorName}</span>
                    </div>
                    <h2 class="product-title">${product.title}</h2>
                    <p class="product-description">${product.description}</p>
                    <div class="product-price-tag">${formatPrice(product.price)}</div>
                </div>

                <div class="action-bar">
                    <div class="action-item" data-action="like">
                        <button class="action-btn">
                            <i data-lucide="heart" class="${product.likedBy?.includes(auth.currentUser?.uid) ? 'fill-red text-red' : ''}"></i>
                        </button>
                        <span>${product.likes || 0}</span>
                    </div>
                    <div class="action-item" data-action="comment">
                        <button class="action-btn">
                            <i data-lucide="message-circle"></i>
                        </button>
                        <span>${product.commentsCount || 0}</span>
                    </div>
                    <div class="action-item" data-action="save">
                        <button class="action-btn">
                            <i data-lucide="bookmark" class="${product.savedBy?.includes(auth.currentUser?.uid) ? 'fill-cyan text-cyan' : ''}"></i>
                        </button>
                        <span>Save</span>
                    </div>
                    <div class="action-item" data-action="share">
                        <button class="action-btn">
                            <i data-lucide="share-2"></i>
                        </button>
                        <span>Share</span>
                    </div>
                    <div class="action-item" data-action="message">
                        <button class="action-btn">
                            <i data-lucide="message-square"></i>
                        </button>
                        <span>Chat</span>
                    </div>
                    <div class="action-item" style="margin-top: 20px;">
                        <button class="btn btn-primary buy-btn">Buy Now</button>
                    </div>
                </div>
            </div>
        `;

        // Add Event Listeners
        div.querySelector('[data-action="like"]').addEventListener('click', () => {
            AuthGuard.gateAction(() => this.toggleLike(product.id));
        });

        div.querySelector('[data-action="comment"]').addEventListener('click', () => {
            this.openComments(product.id);
        });

        div.querySelector('[data-action="message"]').addEventListener('click', () => {
            AuthGuard.gateAction(() => {
                if (product.vendorId) {
                    window.location.href = `chat.html?vendorId=${product.vendorId}`;
                } else {
                    alert('Vendor info not available');
                }
            });
        });

        div.querySelector('.buy-btn').addEventListener('click', () => {
            AuthGuard.gateAction(() => window.location.href = `checkout.html?id=${product.id}`);
        });

        return div;
    },

    async toggleLike(productId) {
        const user = auth.currentUser;
        if (!user) return;

        const productRef = doc(db, 'products', productId);
        const product = this.products.find(p => p.id === productId);
        const isLiked = product.likedBy?.includes(user.uid);

        try {
            await updateDoc(productRef, {
                likedBy: isLiked ? arrayRemove(user.uid) : arrayUnion(user.uid),
                likes: increment(isLiked ? -1 : 1)
            });
            // Update local state and re-render or just update the UI element
            console.log(isLiked ? "Unliked" : "Liked");
        } catch (error) {
            console.error("Error toggling like:", error);
        }
    },

    openComments(productId) {
        console.log("Opening comments for", productId);
        const drawer = document.getElementById('comment-drawer');
        if (drawer) {
            drawer.classList.add('active');
        }
    },

    getDemoProducts() {
        return [
            {
                id: 'demo-1',
                title: 'Vintage Denim Jacket',
                description: 'Barely worn, size M. Perfect for campus cool.',
                price: 45,
                vendorId: 'vendor_1',
                vendorName: 'AlexSells',
                vendorAvatar: 'https://i.pravatar.cc/150?u=alex',
                images: ['https://images.unsplash.com/photo-1576905341935-4081b07c7abc?q=80&w=1000'],
                likes: 124,
                likedBy: [],
                commentsCount: 12
            },
            {
                id: 'demo-2',
                title: 'Textbook: Organic Chemistry',
                description: '9th Edition. No highlighting, basically new.',
                price: 85,
                vendorId: 'vendor_2',
                vendorName: 'StudyPro',
                vendorAvatar: 'https://i.pravatar.cc/150?u=study',
                images: ['https://images.unsplash.com/photo-1532012197367-2bb0637d121b?q=80&w=1000'],
                likes: 45,
                likedBy: [],
                commentsCount: 3
            },
            {
                id: 'demo-3',
                title: 'Mechanical Keyboard (RGB)',
                description: 'Blue switches, very clicky. USB-C.',
                price: 60,
                vendorId: 'vendor_3',
                vendorName: 'TechHead',
                vendorAvatar: 'https://i.pravatar.cc/150?u=tech',
                images: ['https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?q=80&w=1000'],
                likes: 210,
                likedBy: [],
                commentsCount: 56
            }
        ];
    }
};

// Initialize
document.addEventListener('DOMContentLoaded', () => HomeFeed.init());
