import { 
    auth, 
    db, 
    onAuthStateChanged 
} from './firebase-config.js';
import { 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    signInWithPopup, 
    GoogleAuthProvider,
    signOut 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { 
    doc, 
    setDoc, 
    getDoc, 
    serverTimestamp 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const googleProvider = new GoogleAuthProvider();

// DOM Elements
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const googleBtn = document.getElementById('google-btn');

const loginError = document.getElementById('login-error');
const signupError = document.getElementById('signup-error');

/**
 * Create or update user profile in Firestore
 */
async function createUserProfile(user, role = 'buyer', displayName = '') {
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
        await setDoc(userRef, {
            uid: user.uid,
            displayName: displayName || user.displayName || 'Anonymous',
            email: user.email,
            photoURL: user.photoURL || '',
            role: role,
            wallet: { balance: 0 },
            followers: [],
            following: [],
            bio: '',
            createdAt: serverTimestamp()
        });
    }
}

// Handle Login
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        
        loginError.style.display = 'none';

        try {
            await signInWithEmailAndPassword(auth, email, password);
            window.location.href = 'home.html';
        } catch (error) {
            console.error(error);
            loginError.textContent = error.message;
            loginError.style.display = 'block';
        }
    });
}

// Handle Signup
if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name').value;
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-password').value;
        const role = document.getElementById('signup-role').value;

        signupError.style.display = 'none';

        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            await createUserProfile(userCredential.user, role, name);
            window.location.href = 'home.html';
        } catch (error) {
            console.error(error);
            signupError.textContent = error.message;
            signupError.style.display = 'block';
        }
    });
}

// Handle Google Login
if (googleBtn) {
    googleBtn.addEventListener('click', async () => {
        try {
            const result = await signInWithPopup(auth, googleProvider);
            await createUserProfile(result.user);
            window.location.href = 'home.html';
        } catch (error) {
            console.error(error);
            alert('Google sign-in failed');
        }
    });
}

/**
 * Logout Utility
 */
export const logout = async () => {
    try {
        await signOut(auth);
        window.location.href = 'auth.html';
    } catch (error) {
        console.error('Logout error:', error);
    }
};

// Global Auth Observer
onAuthStateChanged(auth, (user) => {
    if (user) {
        console.log('User is signed in:', user.uid);
    } else {
        console.log('User is signed out');
    }
});
