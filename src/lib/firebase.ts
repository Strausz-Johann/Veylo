import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

export const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyDYnGJbSIrPYJGQQS0mxvvd9riUDriUASg",
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    "veylo-cofre-2026.firebaseapp.com",
  projectId:
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "veylo-cofre-2026",
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    "veylo-cofre-2026.firebasestorage.app",
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "87374514474",
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    "1:87374514474:web:5d7ba6197f521b05fc7653",
};

export function getFirebaseApp(): FirebaseApp {
  return getApps().some((a) => a.name === "[DEFAULT]")
    ? getApp()
    : initializeApp(firebaseConfig);
}

export function getFirebaseAuth(): Auth {
  return getAuth(getFirebaseApp());
}

export function getFirebaseDb(): Firestore {
  return getFirestore(getFirebaseApp());
}

/**
 * Secondary Firebase App instance used ONLY when an Admin creates a new user
 * so createUserWithEmailAndPassword does not replace the Admin's active session.
 */
export function getSecondaryAuth(): Auth {
  const existing = getApps().find((a) => a.name === "veylo-admin-creator");
  const app = existing ?? initializeApp(firebaseConfig, "veylo-admin-creator");
  return getAuth(app);
}
