// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported, type Analytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration (Firestore 전용 - Storage 미사용)
const firebaseConfig = {
  apiKey: "AIzaSyDoB8Iyx94wgJgwbPRegvr7PhYzwIMHV8A",
  authDomain: "mango-apparel.firebaseapp.com",
  projectId: "mango-apparel",
  messagingSenderId: "364032862993",
  appId: "1:364032862993:web:4a3f23c230aa284cad7ab0",
  measurementId: "G-Z8QSCCTGPC"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);

// Analytics in browser only
export let analytics: Analytics | null = null;
if (typeof window !== "undefined") {
  isSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(app);
      }
    })
    .catch(() => {
      // ignore analytics support errors in restricted iframe environments
    });
}
