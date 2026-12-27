import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

function createFirestoreDb() {
  try {
    return initializeFirestore(
      app,
      { experimentalAutoDetectLongPolling: true },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreDb();
export const auth = getAuth(app);
export const storage = getStorage(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionCheckPromise: Promise<void> | null = null;

export function testConnection(): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return Promise.resolve();
  }
  if (!connectionCheckPromise) {
    connectionCheckPromise = (async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        const code =
          typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code: unknown }).code)
            : '';
        // Permission denied confirms the Firestore backend responded and rules are active.
        if (code === 'permission-denied') return;

        const isOffline =
          code === 'unavailable' ||
          (error instanceof Error &&
            (error.message.includes('the client is offline') ||
              error.message.includes('offline')));
        if (isOffline) {
          console.warn(
            'Could not reach Cloud Firestore right now; using cached or default data until reconnected.'
          );
          return;
        }
        console.warn('Firestore connection check warning:', error);
      }
    })();
  }
  return connectionCheckPromise;
}

export function getSignInErrorMessage(error: unknown): string | null {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request'
  ) {
    return null;
  }

  switch (code) {
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in window. Allow pop-ups for this site and tap Sign In again.';
    case 'auth/unauthorized-domain': {
      const host =
        typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `Sign-in is not yet enabled on ${host}. Ask the site owner to add "${host}" under Firebase Console → Authentication → Settings → Authorised domains.`;
    }
    case 'auth/network-request-failed':
      return 'Could not reach Google Sign-In. Check your internet connection and try again.';
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/web-storage-unsupported':
      return 'This browser or in-app window blocks Google Sign-In. Try opening the site in Safari or Chrome (outside private mode).';
    case 'auth/operation-not-allowed':
      return 'Google Sign-In is currently switched off in Firebase. Ask the site owner to enable Google in Firebase Authentication.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists for this email with a different sign-in method. Try signing in with the original Google account.';
    case 'auth/too-many-requests':
      return 'Too many sign-in attempts in a row. Please wait a moment and try again.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact league administration for help.';
    case 'auth/internal-error':
      return 'Google Sign-In hit a temporary error. Please refresh the page and try again.';
    case 'auth/invalid-api-key':
      return 'Sign-in configuration error. Ask the site owner to check the Firebase web config.';
    default:
      return code
        ? `Could not sign in with Google (${code}). Please try again.`
        : 'Could not sign in with Google. Please try again.';
  }
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  return signOut(auth);
}
