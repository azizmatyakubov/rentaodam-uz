import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

function initAdmin() {
  if (getApps().length === 0) {
    try {
      // Clean project ID (remove any trailing newlines)
      const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();

      // Option 1: Base64-encoded service account JSON (recommended for Vercel)
      if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY_BASE64) {
        const decoded = Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_KEY_BASE64, 'base64').toString('utf-8');
        const serviceAccount = JSON.parse(decoded);
        // Also trim project_id in service account
        if (serviceAccount.project_id) {
          serviceAccount.project_id = serviceAccount.project_id.trim();
        }
        initializeApp({
          credential: cert(serviceAccount),
          projectId: projectId,
        });
      }
      // Option 2: Plain JSON string (handles newline escaping issues)
      else if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
        // Handle various newline formats from different env var sources
        let keyJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
        // Replace literal newlines with escaped newlines for JSON parsing
        keyJson = keyJson.replace(/\r?\n/g, '\\n');

        const serviceAccount = JSON.parse(keyJson);

        // Ensure private_key has actual newlines (Firebase Admin SDK expects them)
        if (serviceAccount.private_key) {
          serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
        }

        initializeApp({
          credential: cert(serviceAccount),
          projectId: projectId,
        });
      }
      // Option 3: GOOGLE_APPLICATION_CREDENTIALS file path (local development)
      else {
        initializeApp({
          projectId: projectId,
        });
      }
    } catch (error) {
      console.error('[Firebase] Init error:', error);
      throw error;
    }
  }
  return getFirestore();
}

export const adminDb = initAdmin();
