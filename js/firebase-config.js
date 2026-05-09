// Firebase SDK v10 imports via CDN
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyDypV4W4NjTvx277tV1p7B4Uv-TAdBjFfM",
  authDomain: "tradetokk-12f8d.firebaseapp.com",
  projectId: "tradetokk-12f8d",
  storageBucket: "tradetokk-12f8d.firebasestorage.app",
  messagingSenderId: "90219101577",
  appId: "1:90219101577:web:54c531c14b912a80e83558",
  measurementId: "G-CT8R1KVJ2Q"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { auth, db, storage, onAuthStateChanged };
