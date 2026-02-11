import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

// Simple admin endpoint to set featured profiles
// Protected by a secret key in the request
export async function POST(request: NextRequest) {
  try {
    const { profileId, featured, secret } = await request.json();

    // Check admin secret (must be set in environment)
    const adminSecret = process.env.ADMIN_SECRET;
    if (!adminSecret) {
      console.error('ADMIN_SECRET environment variable not configured');
      return NextResponse.json(
        { success: false, error: 'Server configuration error' },
        { status: 500 }
      );
    }
    if (secret !== adminSecret) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    if (!profileId) {
      return NextResponse.json(
        { success: false, error: 'profileId required' },
        { status: 400 }
      );
    }

    // Update the profile
    await adminDb.collection('humans').doc(profileId).update({
      isFeatured: featured ?? true,
      updatedAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      message: `Profile ${profileId} featured status set to ${featured ?? true}`,
    });
  } catch (error) {
    console.error('Error setting featured:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update profile' },
      { status: 500 }
    );
  }
}
