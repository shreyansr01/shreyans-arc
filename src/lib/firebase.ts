const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ''
};

export const isConfigured = Object.values(firebaseConfig).every(
  (value) => value.trim().length > 0 && value !== 'REPLACE_WITH_YOUR_API_KEY'
);

export interface FirebaseServices {
  auth: import('firebase/auth').Auth;
  db: import('firebase/firestore').Firestore;
  googleProvider: import('firebase/auth').GoogleAuthProvider;
  signInWithPopup: typeof import('firebase/auth').signInWithPopup;
  firebaseSignOut: typeof import('firebase/auth').signOut;
  doc: typeof import('firebase/firestore').doc;
  setDoc: typeof import('firebase/firestore').setDoc;
  onSnapshot: typeof import('firebase/firestore').onSnapshot;
}

let servicesPromise: Promise<FirebaseServices | null> | null = null;

/** Lazily initializes Firebase Auth & Firestore only when env credentials are configured. */
export const loadFirebaseServices = (): Promise<FirebaseServices | null> => {
  if (!isConfigured) return Promise.resolve(null);
  if (servicesPromise) return servicesPromise;

  servicesPromise = Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/firestore'),
  ]).then(([appModule, authModule, firestoreModule]) => {
    const app = !appModule.getApps().length
      ? appModule.initializeApp(firebaseConfig)
      : appModule.getApps()[0];

    return {
      auth: authModule.getAuth(app),
      db: firestoreModule.getFirestore(app),
      googleProvider: new authModule.GoogleAuthProvider(),
      signInWithPopup: authModule.signInWithPopup,
      firebaseSignOut: authModule.signOut,
      doc: firestoreModule.doc,
      setDoc: firestoreModule.setDoc,
      onSnapshot: firestoreModule.onSnapshot,
    };
  }).catch((err) => {
    // Allow future retries after a transient network or chunk failure
    servicesPromise = null;
    throw err;
  });

  return servicesPromise;
};