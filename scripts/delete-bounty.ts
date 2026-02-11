// Script to delete a bounty by ID
// Usage: npx tsx scripts/delete-bounty.ts <bountyId>

import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

// Load env vars
dotenv.config({ path: resolve(__dirname, '../.env.local') });

const bountyId = process.argv[2];

if (!bountyId) {
  console.error('Usage: npx tsx scripts/delete-bounty.ts <bountyId>');
  process.exit(1);
}

async function deleteBounty() {
  // Initialize Firebase Admin
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();

  if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY_BASE64) {
    const decoded = Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_KEY_BASE64, 'base64').toString('utf-8');
    const serviceAccount = JSON.parse(decoded);
    if (serviceAccount.project_id) {
      serviceAccount.project_id = serviceAccount.project_id.trim();
    }
    initializeApp({
      credential: cert(serviceAccount),
      projectId: projectId,
    });
  } else if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
    let keyJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    keyJson = keyJson.replace(/\r?\n/g, '\\n');
    const serviceAccount = JSON.parse(keyJson);
    if (serviceAccount.private_key) {
      serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
    }
    initializeApp({
      credential: cert(serviceAccount),
      projectId: projectId,
    });
  } else {
    initializeApp({ projectId: projectId });
  }

  const db = getFirestore();

  // Get the bounty first
  const docRef = db.collection('bounties').doc(bountyId);
  const doc = await docRef.get();

  if (!doc.exists) {
    console.error(`Bounty ${bountyId} not found`);
    process.exit(1);
  }

  const data = doc.data();
  console.log(`Found bounty: "${data?.title}"`);

  // Delete the bounty
  await docRef.delete();

  console.log(`Bounty ${bountyId} has been DELETED`);
}

deleteBounty().catch(console.error);
