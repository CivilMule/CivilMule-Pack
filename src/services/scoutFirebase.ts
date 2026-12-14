import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  where,
} from 'firebase/firestore';
import type { ScoutOpportunity } from '../types/pack';
import { PACK_APP_ID, mapScoutPackPursuitToOpportunity } from '../utils/scoutSync';

export const SCOUT_FIRESTORE_DB_ID =
  'ai-studio-civiclyticspubli-a0decbf7-2dcb-4a5f-96ee-2076e68e92cc';

const scoutFirebaseConfig = {
  projectId: 'inspector-gadget-496414',
  appId: '1:632808057033:web:3313de5fea4477f1104518',
  apiKey: 'AIzaSyAPEYw4lcGDtJMjDQk7bInmbWb9RaRi6uk',
  authDomain: 'inspector-gadget-496414.firebaseapp.com',
  firestoreDatabaseId: SCOUT_FIRESTORE_DB_ID,
  storageBucket: 'inspector-gadget-496414.firebasestorage.app',
  messagingSenderId: '632808057033',
};

const existingScoutApp = getApps().find((a) => a.name === 'scout');
export const scoutApp = existingScoutApp
  ? getApp('scout')
  : initializeApp(scoutFirebaseConfig, 'scout');

export const scoutDb = getFirestore(scoutApp, SCOUT_FIRESTORE_DB_ID);
export const scoutAuth = getAuth(scoutApp);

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
      userId: scoutAuth.currentUser?.uid,
      email: scoutAuth.currentUser?.email,
      emailVerified: scoutAuth.currentUser?.emailVerified,
      isAnonymous: scoutAuth.currentUser?.isAnonymous,
      tenantId: scoutAuth.currentUser?.tenantId,
      providerInfo:
        scoutAuth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Scout Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testScoutConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(scoutDb, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Scout Firebase configuration.');
    }
  }
}

void testScoutConnection();

export function subscribeScoutAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(scoutAuth, callback);
}

export interface ScoutAuthActionResult {
  ok: boolean;
  user?: User;
  unauthorizedDomain?: boolean;
  message?: string;
}

export async function signInToScout(): Promise<ScoutAuthActionResult> {
  try {
    const provider = new GoogleAuthProvider();
    const credential = await signInWithPopup(scoutAuth, provider);
    return { ok: true, user: credential.user };
  } catch (error: unknown) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    const msg = error instanceof Error ? error.message : String(error);

    if (
      code === 'auth/unauthorized-domain' ||
      msg.includes('unauthorized-domain')
    ) {
      return {
        ok: false,
        unauthorizedDomain: true,
        message:
          'Google sign-in popup is blocked on this Pack domain by Scout Firebase Auth. Use the Webhook Endpoint below in Scout’s Pack Endpoint field for zero-auth syncing.',
      };
    }

    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return {
        ok: false,
        message: 'Sign-in popup was closed before completing authentication.',
      };
    }

    return {
      ok: false,
      message: msg || 'Unable to sign into Scout Firebase.',
    };
  }
}

export async function signOutFromScout(): Promise<void> {
  await signOut(scoutAuth);
}

export async function fetchQueuedScoutPursuits(
  uid: string
): Promise<ScoutOpportunity[]> {
  if (!uid) return [];
  const collectionPath = 'packPursuits';

  try {
    let snapshot;
    try {
      const q = query(
        collection(scoutDb, collectionPath),
        where('ownerId', '==', uid),
        where('packStatus', '==', 'queued'),
        limit(50)
      );
      snapshot = await getDocs(q);
    } catch (innerError: unknown) {
      const msg = innerError instanceof Error ? innerError.message : String(innerError);
      if (msg.includes('requires an index') || msg.includes('failed-precondition')) {
        const fallbackQ = query(
          collection(scoutDb, collectionPath),
          where('ownerId', '==', uid),
          limit(50)
        );
        snapshot = await getDocs(fallbackQ);
      } else {
        throw innerError;
      }
    }

    const items: ScoutOpportunity[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data() as Record<string, unknown>;
      if (data.packStatus && String(data.packStatus) !== 'queued') {
        return;
      }
      if (data.targetAppId && String(data.targetAppId) !== PACK_APP_ID) {
        return;
      }
      const mapped = mapScoutPackPursuitToOpportunity(docSnap.id, data, 'firestore');
      if (mapped) {
        items.push(mapped);
      }
    });

    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionPath);
  }
}
