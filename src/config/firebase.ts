import { applicationDefault, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { env } from './env';

function initFirebase(): App {
  const existing = getApps()[0];
  if (existing) return existing;

  return initializeApp({
    projectId: env.FIREBASE_PROJECT_ID,
    // With the Firestore emulator no credential is needed.
    ...(env.GOOGLE_APPLICATION_CREDENTIALS ? { credential: applicationDefault() } : {}),
  });
}

export const firestore: Firestore = getFirestore(initFirebase());
firestore.settings({ ignoreUndefinedProperties: true });
