import { initializeApp } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'
import {
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore'

const env = import.meta.env
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}

/** False until the env vars are set; the app then offers preview mode only. */
export const isConfigured = Boolean(config.apiKey && config.authDomain && config.projectId && config.appId)

let auth: Auth | null = null
let db: Firestore | null = null

if (isConfigured) {
  try {
    const app = initializeApp(config)
    auth = getAuth(app)
    try {
      // Offline persistence: records live in IndexedDB and sync when the network returns.
      db = initializeFirestore(app, {
        localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      })
    } catch (error) {
      console.warn('Offline storage unavailable, using memory cache', error)
      db = initializeFirestore(app, { localCache: memoryLocalCache() })
    }
  } catch (error) {
    console.error('Firebase failed to start. Check your environment variables.', error)
  }
}

export { auth, db }
