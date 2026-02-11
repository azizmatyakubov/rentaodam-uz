// One-time script to set a profile as featured
// Run with: node scripts/set-featured.mjs

import admin from 'firebase-admin';

// Initialize with ADC or service account
const projectId = 'rentahuman-prod';

// Try to initialize
try {
  admin.initializeApp({ projectId });
} catch (e) {
  // Already initialized
}

const db = admin.firestore();

const PROFILE_ID = 'usIRzadv7zSqYE4adJxW'; // Alexander Liteplo

async function setFeatured() {
  console.log(`Setting profile ${PROFILE_ID} as featured...`);

  await db.collection('humans').doc(PROFILE_ID).update({
    isFeatured: true,
    updatedAt: new Date(),
  });

  console.log('Done!');
}

setFeatured().catch(console.error);
