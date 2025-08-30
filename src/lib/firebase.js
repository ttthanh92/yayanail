// Client-side Firebase init
import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDS_ThSY3DfqJSQGRBQb0qOOnAQFKdGRTY",
  authDomain: "yayanailcantho.firebaseapp.com",
  projectId: "yayanailcantho",
  storageBucket: "yayanailcantho.firebasestorage.app",
  messagingSenderId: "918427071173",
  appId: "1:918427071173:web:513795f85f8e37285376ac"
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);