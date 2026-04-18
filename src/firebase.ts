import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, collection, serverTimestamp } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
// Obfuscation helper (Security by obscurity as requested)
const _o = (s: string) => atob(s).slice(6, -6);

const firebaseConfig = {
  apiKey: _o("SkVTU1lfQUl6YVN5QUNPYU9uSFU5bHZEeGFaaF9lOWU1anh2S1B1OUZPZ0NzSkVTU1lf"),
  authDomain: _o("SkVTU1lfZ2VuLWxhbmctY2xpZW50LTAwMzYxNjU4NDUuZmlyZWJhc2VhcHAuY29tSkVTU1lf"),
  projectId: _o("SkVTU1lfZ2VuLWxhbmctY2xpZW50LTAwMzYxNjU4NDVKRVNTVVlf"),
  storageBucket: _o("SkVTU1lfZ2VuLWxhbmctY2xpZW50LTAwMzYxNjU4NDUuZmlyZWJhc2VzdG9yYWdlLmFwcEpFU1NZXw=="),
  messagingSenderId: _o("SkVTU1lfMTAyOTYzNDI1OTA1MkpFU1NZXw=="),
  appId: _o("SkVTU1lfMToxMDI5NjM0MjU5MDUyOndlYjo2MTlmYmQwMjBlOWUyNzE4OTUwMDQ5SkVTU1lf"),
  firestoreDatabaseId: _o("SkVTU1lfYWktc3R1ZGlvLWQwMTg5YzgzLTg5ZjAtNDU1ZS05YTUwLTI3NGEzZGY3OGM4NkpFU1NZXw=="),
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();

export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Error signing in with Google", error);
    throw error;
  }
};

export const logout = () => signOut(auth);

// Error handling helper as per instructions
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
