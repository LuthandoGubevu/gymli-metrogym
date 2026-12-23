import { initializeApp, type FirebaseOptions } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import {
  connectFirestoreEmulator,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'

/**
 * Firebase web config. These values are public by design (they identify the project);
 * access is controlled by firestore.rules and Firebase Auth, not by hiding them.
 * Override with VITE_FIREBASE_* variables for another project.
 */
export const firebaseConfig: FirebaseOptions = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? 'AIzaSyAlSTudHjhhiXtoH3L1JE6G1Eg-jhHTHLk',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? 'gymli-management-system.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? 'gymli-management-system',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? 'gymli-management-system.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '675178458913',
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? '1:675178458913:web:de523a392354ea76175860',
}

export const useEmulator = import.meta.env.VITE_USE_EMULATOR === '1'

/**
 * Firestore database name. A fresh project's default database is "(default)", so setup needs
 * no named database. Point production at another database by setting VITE_FIREBASE_DATABASE_ID.
 */
export const databaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID ?? '(default)'

export const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = initializeFirestore(app, {
  // Offline cache keeps the members list instant on reload and saves reads.
  localCache: useEmulator ? memoryLocalCache() : persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
}, databaseId)

if (useEmulator) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}
