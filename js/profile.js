import { auth, db, storage } from './firebase-config.js';
import { 
    doc, 
    getDoc, 
    updateDoc, 
    collection, 
    query, 
    where, 
    getDocs, 
    addDoc, 
    serverTimestamp,
    orderBy
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import {
    ref,
    uploadBytesResumable,
    getDownloadURL
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";
import { AuthGuard } from './auth-guard.js';
import { logout } from './auth.js';

/**
 * Profile Page Controller
 */
export const Profile = {
    user: null,
    userData: null,

    async init() {
        await AuthGuard.init();
        if (!AuthGuard.requireLogin()) return;

        this.user = auth.currentUser;
        await this.loadUserProfile();
        this.setupEventListeners();
        this.loadUserProducts();
    },

    async loadUserProfile() {
        const userRef = doc(db, 'users', this.user.uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
            this.userData = userSnap.data();
            this.renderProfile();
        }
    },

    async uploadFile(file, path, progressElements = null) {
        return new Promise((resolve, reject) => {
            const storageRef = ref(storage, path);
            const uploadTask = uploadBytesResumable(storageRef, file);

            if (progressElements) {
                progressElements.container.style.display = 'block';
            }

            uploadTask.on('state_changed', 
                (snapshot) => {
                    const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                    if (progressElements) {
                        if (progressElements.bar) progressElements.bar.style.width = progress + '%';
                        if (progressElements.text) progressElements.text.textContent = Math.round(progress) + '%';
                    }
                }, 
                (error) => {
                    if (progressElements) progressElements.container.style.display = 'none';
                    reject(error);
                }, 
                () => {
                    getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
                        if (progressElements) progressElements.container.style.display = 'none';
                        resolve(downloadURL);
                    });
                }
            );
        });
    },

    renderProfile() {
        const data = this.userData;
        document.getElementById('user-name').textContent = data.displayName || 'Anonymous';
        document.getElementById('user-email').textContent = `@${data.email.split('@')[0]}`;
        document.getElementById('user-bio').textContent = data.bio || 'No bio yet.';
        document.getElementById('user-avatar').src = data.photoURL || 'https://via.placeholder.com/100';
        
        document.getElementById('count-followers').textContent = data.followers?.length || 0;
        document.getElementById('count-following').textContent = data.following?.length || 0;

        // Show FAB if vendor
        if (data.role === 'vendor') {
            document.getElementById('add-product-fab').style.display = 'flex';
        }
    },

    async loadUserProducts() {
        const grid = document.getElementById('products-tab');
        grid.innerHTML = '';

        try {
            const q = query(
                collection(db, 'products'), 
                where('vendorId', '==', this.user.uid),
                orderBy('createdAt', 'desc')
            );
            const querySnapshot = await getDocs(q);
            
            document.getElementById('count-products').textContent = querySnapshot.size;

            if (querySnapshot.empty) {
                grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-secondary);">No products yet.</p>';
                return;
            }

            querySnapshot.forEach(doc => {
                const product = doc.data();
                const item = document.createElement('div');
                item.className = 'grid-mini-item';
                item.innerHTML = `
                    <img src="${product.images[0]}" alt="${product.title}">
                    <div class="grid-mini-stats">
                        <i data-lucide="heart" style="width: 12px;"></i> ${product.likes || 0}
                    </div>
                `;
                grid.appendChild(item);
            });

            if (window.lucide) lucide.createIcons();
        } catch (error) {
            console.error("Error loading products:", error);
        }
    },

    setupEventListeners() {
        // Tab switching
        const tabs = document.querySelectorAll('.profile-tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const target = tab.dataset.tab;
                
                // UI
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');

                // Content
                document.getElementById('products-tab').style.display = target === 'products' ? 'grid' : 'none';
                document.getElementById('saved-tab').style.display = target === 'saved' ? 'grid' : 'none';
                document.getElementById('orders-tab').style.display = target === 'orders' ? 'block' : 'none';
            });
        });

        // Avatar Upload
        const avatarBtn = document.getElementById('edit-avatar-btn');
        const avatarInput = document.getElementById('avatar-input');
        if (avatarBtn && avatarInput) {
            avatarBtn.addEventListener('click', () => avatarInput.click());
            avatarInput.addEventListener('change', async (e) => {
                const file = e.target.files[0];
                if (!file) return;

                try {
                    const path = `avatars/${this.user.uid}_${Date.now()}`;
                    const progressElements = {
                        container: document.getElementById('avatar-progress-container'),
                        bar: document.getElementById('avatar-bar')
                    };
                    const url = await this.uploadFile(file, path, progressElements);
                    await updateDoc(doc(db, 'users', this.user.uid), {
                        photoURL: url
                    });
                    this.loadUserProfile();
                    alert('Avatar updated!');
                } catch (error) {
                    console.error(error);
                    alert('Avatar upload failed');
                }
            });
        }

        // Modals
        const editModal = document.getElementById('edit-profile-modal');
        const addModal = document.getElementById('add-product-modal');

        document.getElementById('edit-profile-btn').addEventListener('click', () => {
            document.getElementById('edit-display-name').value = this.userData.displayName || '';
            document.getElementById('edit-bio').value = this.userData.bio || '';
            editModal.classList.add('active');
        });

        document.getElementById('close-edit-modal').addEventListener('click', () => editModal.classList.remove('active'));

        document.getElementById('add-product-fab').addEventListener('click', () => addModal.classList.add('active'));
        document.getElementById('close-add-modal').addEventListener('click', () => addModal.classList.remove('active'));

        // Forms
        document.getElementById('edit-profile-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('edit-display-name').value;
            const bio = document.getElementById('edit-bio').value;

            try {
                await updateDoc(doc(db, 'users', this.user.uid), {
                    displayName: name,
                    bio: bio
                });
                editModal.classList.remove('active');
                this.loadUserProfile();
            } catch (error) {
                alert('Update failed');
            }
        });

        document.getElementById('add-product-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = document.getElementById('submit-prod-btn');
            const title = document.getElementById('prod-title').value;
            const price = parseFloat(document.getElementById('prod-price').value);
            const category = document.getElementById('prod-category').value;
            const desc = document.getElementById('prod-desc').value;
            const imageFile = document.getElementById('prod-image-file').files[0];

            if (!imageFile) {
                alert('Please select an image');
                return;
            }

            try {
                if (submitBtn) submitBtn.disabled = true;
                
                const progressElements = {
                    container: document.getElementById('upload-progress-container'),
                    bar: document.getElementById('upload-bar'),
                    text: document.getElementById('upload-percent')
                };

                const path = `products/${this.user.uid}_${Date.now()}`;
                const imageUrl = await this.uploadFile(imageFile, path, progressElements);

                await addDoc(collection(db, 'products'), {
                    title,
                    price,
                    category,
                    description: desc,
                    images: [imageUrl],
                    vendorId: this.user.uid,
                    vendorName: this.userData.displayName || 'Vendor',
                    vendorAvatar: this.userData.photoURL || '',
                    likes: 0,
                    likedBy: [],
                    createdAt: serverTimestamp()
                });

                addModal.classList.remove('active');
                e.target.reset();
                this.loadUserProducts();
                alert('Product posted!');
            } catch (error) {
                console.error(error);
                alert('Post failed');
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
        });

        // Logout
        document.getElementById('logout-btn').addEventListener('click', () => {
            if (confirm('Logout?')) logout();
        });
    }
};

// Initialize
document.addEventListener('DOMContentLoaded', () => Profile.init());
