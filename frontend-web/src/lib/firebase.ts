import { initializeApp, getApps, FirebaseOptions, getApp } from "firebase/app"
import { getAuth } from "firebase/auth"

const firebaseEnvVars = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const hasFirebaseConfig = Object.values(firebaseEnvVars).every(Boolean);

function createFirebaseApp(): ReturnType<typeof initializeApp> {
  if (!hasFirebaseConfig) {
    // Return a stub app during SSR/build when env vars are not set
    return initializeApp(
      {
        apiKey: "ssr-placeholder",
        authDomain: "ssr-placeholder.firebaseapp.com",
        projectId: "ssr-placeholder",
        storageBucket: "ssr-placeholder.appspot.com",
        messagingSenderId: "000000000000",
        appId: "1:000000000000:web:0000000000000000000000",
      },
      "ssr-placeholder"
    );
  }
  return initializeApp(firebaseEnvVars as FirebaseOptions);
}

const app = getApps().length === 0 ? createFirebaseApp() : getApp();

export const auth = getAuth(app);