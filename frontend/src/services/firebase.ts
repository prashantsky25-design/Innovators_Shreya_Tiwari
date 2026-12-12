const firebaseConfig = {
  apiKey: (import.meta as any).env?.VITE_FIREBASE_API_KEY || 'AIzaSyAnJb225HkTHNJuBpWeyLnNg9hk82e-wgc',
  authDomain: (import.meta as any).env?.VITE_FIREBASE_AUTH_DOMAIN || 'elevate-1cf86.firebaseapp.com',
  projectId: (import.meta as any).env?.VITE_FIREBASE_PROJECT_ID || 'elevate-1cf86',
  storageBucket: (import.meta as any).env?.VITE_FIREBASE_STORAGE_BUCKET || 'elevate-1cf86.firebasestorage.app',
  messagingSenderId: (import.meta as any).env?.VITE_FIREBASE_MESSAGING_SENDER_ID || '1071242423962',
  appId: (import.meta as any).env?.VITE_FIREBASE_APP_ID || '1:1071242423962:web:b0fb744cd4434d5008b923',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.authDomain
);

/**
 * Sign in using Firebase Google Auth Popup
 */
export const signInWithFirebaseGoogle = async (): Promise<{
  success: boolean;
  email?: string;
  name?: string;
  avatarUrl?: string;
  uid?: string;
  idToken?: string;
  error?: string;
}> => {
  if (!isFirebaseConfigured) {
    return {
      success: false,
      error: 'Firebase is not yet configured with API keys. Using built-in demo auth.',
    };
  }

  try {
    const [{ initializeApp, getApps, getApp }, { getAuth, GoogleAuthProvider, signInWithPopup }] = await Promise.all([
      import('firebase/app'),
      import('firebase/auth'),
    ]);
    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const result = await signInWithPopup(getAuth(app), provider);
    const user = result.user;
    const idToken = await user.getIdToken();

    return {
      success: true,
      email: user.email || '',
      name: user.displayName || user.email?.split('@')[0] || 'Google User',
      avatarUrl: user.photoURL || undefined,
      uid: user.uid,
      idToken,
    };
  } catch (err) {
    console.error('Firebase Google Sign-In error:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Google Sign-In failed',
    };
  }
};
