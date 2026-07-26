import { initializeApp } from 'firebase/app';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache, getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "AIzaSyDnrTt30ZorQ7juuPOTdk5Y_-CXorDNBsw",
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "sj-jbms.firebaseapp.com",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "sj-jbms",
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "sj-jbms.firebasestorage.app",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "280491335098",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || "1:280491335098:web:f840f1fc5286c48a34d183",
  measurementId: "G-1J6W9B4WBK"
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Firestore with Platform-Aware Cache
let db;
try {
  const isWebSupported =
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    'indexedDB' in window &&
    'localStorage' in window;

  if (isWebSupported) {
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager()
      })
    });
  } else {
    // Native mobile platforms (Android/iOS) or web without IndexedDB
    db = initializeFirestore(app, {
      localCache: memoryLocalCache()
    });
  }
} catch (e) {
  db = getFirestore(app);
}

export { app, db };
