import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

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
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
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

async function testConnection(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export type ProPlanInterest = 'pro_monthly' | 'pro_annual' | 'team_api';

const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const VALID_PLANS = new Set<ProPlanInterest>(['pro_monthly', 'pro_annual', 'team_api']);

export function validateProWaitlistEmail(rawEmail: string): string {
  const normalized = rawEmail.trim().toLowerCase();
  if (normalized.length < 5 || normalized.length > 160 || !EMAIL_PATTERN.test(normalized)) {
    throw new Error('Please enter a valid email address (up to 160 characters).');
  }
  return normalized;
}

export async function submitProWaitlistSignup(params: {
  email: string;
  planInterest?: ProPlanInterest;
  source?: string;
}): Promise<{ id: string; email: string }> {
  const normalizedEmail = validateProWaitlistEmail(params.email);
  const cleanSource = (params.source || '/pro').trim().slice(0, 80) || '/pro';
  const planInterest: ProPlanInterest =
    params.planInterest && VALID_PLANS.has(params.planInterest)
      ? params.planInterest
      : 'pro_monthly';

  const collectionPath = 'pro_waitlist';
  try {
    const docRef = await addDoc(collection(db, collectionPath), {
      email: normalizedEmail,
      planInterest,
      source: cleanSource,
      createdAt: serverTimestamp(),
    });
    return { id: docRef.id, email: normalizedEmail };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, collectionPath);
  }
}
