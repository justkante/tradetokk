import { auth, db, onAuthStateChanged } from './firebase-config.js';
import { 
    doc, 
    getDoc, 
    onSnapshot, 
    collection, 
    query, 
    orderBy, 
    limit, 
    getDocs,
    updateDoc,
    addDoc,
    serverTimestamp,
    increment
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { AuthGuard } from './auth-guard.js';
import { formatPrice, formatDate } from './utils.js';

/**
 * Wallet Page Controller
 */
export const Wallet = {
    user: null,
    unsubscribeBalance: null,

    async init() {
        // Wait for auth to be ready
        await AuthGuard.init();
        
        if (!AuthGuard.requireLogin()) return;
        
        this.user = auth.currentUser;
        this.setupRealtimeBalance();
        this.fetchTransactions();
        this.setupEventListeners();
    },

    setupRealtimeBalance() {
        const userRef = doc(db, 'users', this.user.uid);
        
        this.unsubscribeBalance = onSnapshot(userRef, (doc) => {
            if (doc.exists()) {
                const userData = doc.data();
                const balance = userData.wallet?.balance || 0;
                document.getElementById('wallet-balance').textContent = formatPrice(balance);
            }
        });
    },

    async fetchTransactions() {
        const txList = document.getElementById('transaction-list');
        const txRef = collection(db, 'users', this.user.uid, 'transactions');
        const q = query(txRef, orderBy('timestamp', 'desc'), limit(20));

        try {
            const querySnapshot = await getDocs(q);
            
            if (querySnapshot.empty) {
                // Show demo data if empty
                this.renderTransactions(this.getDemoTransactions());
                return;
            }

            const transactions = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            this.renderTransactions(transactions);
        } catch (error) {
            console.error("Error fetching transactions:", error);
            this.renderTransactions(this.getDemoTransactions());
        }
    },

    renderTransactions(transactions) {
        const txList = document.getElementById('transaction-list');
        txList.innerHTML = '';

        transactions.forEach(tx => {
            const item = document.createElement('div');
            item.className = 'transaction-item fade-in';
            
            const isCredit = tx.type === 'credit' || tx.type === 'refund' || tx.type === 'deposit';
            const icon = isCredit ? 'arrow-down-left' : 'arrow-up-right';
            const typeClass = isCredit ? 'tx-type-credit' : 'tx-type-debit';
            const amountSign = isCredit ? '+' : '-';

            item.innerHTML = `
                <div class="tx-info">
                    <div class="tx-icon ${typeClass}">
                        <i data-lucide="${icon}" style="width: 20px;"></i>
                    </div>
                    <div class="tx-details">
                        <div class="tx-name">${tx.description}</div>
                        <div class="tx-date">${formatDate(tx.timestamp)}</div>
                    </div>
                </div>
                <div class="tx-amount ${isCredit ? 'positive' : ''}">
                    ${amountSign}${formatPrice(tx.amount)}
                </div>
            `;
            txList.appendChild(item);
        });

        if (window.lucide) lucide.createIcons();
    },

    setupEventListeners() {
        document.getElementById('fund-btn').addEventListener('click', () => {
            this.simulateTransaction('deposit', 50, 'Wallet Deposit');
        });

        document.getElementById('withdraw-btn').addEventListener('click', () => {
            this.simulateTransaction('withdrawal', 20, 'Wallet Withdrawal');
        });
    },

    async simulateTransaction(type, amount, description) {
        const userRef = doc(db, 'users', this.user.uid);
        const txRef = collection(db, 'users', this.user.uid, 'transactions');

        const isCredit = type === 'deposit' || type === 'credit';
        const adjustment = isCredit ? amount : -amount;

        try {
            // Check if withdrawal is possible
            if (!isCredit) {
                const userSnap = await getDoc(userRef);
                const currentBalance = userSnap.data().wallet?.balance || 0;
                if (currentBalance < amount) {
                    alert("Insufficient balance!");
                    return;
                }
            }

            // Update balance
            await updateDoc(userRef, {
                'wallet.balance': increment(adjustment)
            });

            // Record transaction
            await addDoc(txRef, {
                type: isCredit ? 'credit' : 'debit',
                amount: amount,
                description: description,
                timestamp: serverTimestamp()
            });

            // Refresh list
            this.fetchTransactions();
            alert(`${description} successful!`);
        } catch (error) {
            console.error("Transaction error:", error);
            alert("Transaction failed.");
        }
    },

    getDemoTransactions() {
        const now = new Date();
        return [
            {
                id: 'tx-1',
                description: 'Sale: Denim Jacket',
                amount: 45.00,
                type: 'credit',
                timestamp: new Date(now.setDate(now.getDate() - 1))
            },
            {
                id: 'tx-2',
                description: 'Purchase: Textbook',
                amount: 85.00,
                type: 'debit',
                timestamp: new Date(now.setDate(now.getDate() - 2))
            },
            {
                id: 'tx-3',
                description: 'Deposit',
                amount: 100.00,
                type: 'credit',
                timestamp: new Date(now.setDate(now.getDate() - 5))
            }
        ];
    }
};

// Initialize
document.addEventListener('DOMContentLoaded', () => Wallet.init());
