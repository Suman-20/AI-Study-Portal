import { initializeApp, getApp, getApps } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { getFirestore, doc, getDocFromServer } from "firebase/firestore";
import firebaseConfig from "./firebase-applet-config.json";

let app;
let auth;
let db;
let isFirebaseActive = false;

// Determine if config is still a placeholder
const isMockConfig =
  !firebaseConfig ||
  firebaseConfig.apiKey === "mock-api-key-placeholder" ||
  firebaseConfig.apiKey.includes("placeholder");

if (!isMockConfig) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId || "(default)");
    isFirebaseActive = true;

    // Test Firestore connectivity
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, "test", "connection"));
      } catch (error) {
        // Safe to ignore or log
        console.warn("Firestore offline test connection warning: ", error);
      }
    };
    testConnection();
  } catch (err) {
    console.warn("Firebase failed to initialize due to configuration settings:", err);
    isFirebaseActive = false;
  }
} else {
  console.log("Study Portal running in Local-Only Fallback Mode due to placeholder credentials.");
}

export { app, auth, db, isFirebaseActive };

// --- FIRESTORE MANDATORY SECURITY ERROR HANDLER ---
export const OperationType = {
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  GET: "get",
  WRITE: "write",
};

export function handleFirestoreError(error, operationType, path) {
  const currentUser = auth?.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo: currentUser?.providerData?.map((provider) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- AUTHENTICATION ACTIONS WITH COMPREHENSIVE POPUP HANDLING ---
export const googleProvider = new GoogleAuthProvider();

export async function loginWithGoogle() {
  if (!isFirebaseActive || !auth) {
    throw new Error("Firebase Authentication is not yet configured or activated.");
  }
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Google Authentication error:", error);
    throw error;
  }
}

export async function logoutUser() {
  if (isFirebaseActive && auth) {
    await signOut(auth);
  }
}
