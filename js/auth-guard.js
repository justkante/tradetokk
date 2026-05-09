import { auth, onAuthStateChanged } from './firebase-config.js';

/**
 * Auth Guard - Protects pages or specific actions
 */
export const AuthGuard = {
    user: null,
    
    init() {
        return new Promise((resolve) => {
            onAuthStateChanged(auth, (user) => {
                this.user = user;
                resolve(user);
            });
        });
    },

    /**
     * Check if user is logged in, if not redirect to auth page
     */
    requireLogin() {
        if (!this.user) {
            window.location.href = 'auth.html';
            return false;
        }
        return true;
    },

    /**
     * Gate an action: if logged in, run callback. If not, show login modal.
     */
    gateAction(callback) {
        if (this.user) {
            callback();
        } else {
            this.showLoginPrompt();
        }
    },

    /**
     * Show a modal asking guest to login
     */
    showLoginPrompt() {
        // Create modal if it doesn't exist
        let modal = document.getElementById('login-gate-modal');
        
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'login-gate-modal';
            modal.className = 'modal-overlay';
            modal.innerHTML = `
                <div class="modal-content slide-up" style="text-align: center;">
                    <h2 style="margin-bottom: 10px;">Login to interact</h2>
                    <p style="color: var(--text-secondary); margin-bottom: 20px;">
                        Like, comment, and message vendors by creating an account.
                    </p>
                    <div style="display: flex; flex-direction: column; gap: 10px;">
                        <a href="auth.html" class="btn btn-primary">Login / Signup</a>
                        <button class="btn btn-outline" id="close-gate-modal">Maybe later</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
            
            document.getElementById('close-gate-modal').addEventListener('click', () => {
                modal.classList.remove('active');
            });
        }
        
        modal.classList.add('active');
    }
};

// Auto-init on load
AuthGuard.init();
