// Este archivo centraliza la conexión con Firebase.
// Lo importaremos desde cualquier parte de la app.
import { initializeApp, getApps } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Leemos la config desde variables de entorno del cliente (NEXT_PUBLIC_*).
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,              
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
};

// getApps() evita inicializar más de una vez en hot-reload.
export const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

// Servicios que usaremos:
export const auth = getAuth(app);                     // Autenticación (Google/Email)
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);                  // Base de datos Firestore
