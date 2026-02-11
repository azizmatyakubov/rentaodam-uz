import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { requireAuth } from '@/lib/auth';

// GET /api/humans/me - Get current user's profile (requires authentication)
export async function GET(request: NextRequest) {
  try {
    // Require valid Firebase auth token
    const authResult = await requireAuth(request);

    // If requireAuth returns a NextResponse, it means auth failed
    if (authResult instanceof NextResponse) {
      return authResult;
    }

    const { uid } = authResult;

    if (!uid) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Only look up by authenticated UID - no email parameter accepted
    // This prevents unauthorized users from looking up profiles by email
    const snapshot = await adminDb
      .collection('humans')
      .where('uid', '==', uid)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return NextResponse.json(
        { success: false, error: 'Profile not found' },
        { status: 404 }
      );
    }

    const doc = snapshot.docs[0];
    const human = {
      id: doc.id,
      ...doc.data(),
    };

    return NextResponse.json({
      success: true,
      human,
    });
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch profile' },
      { status: 500 }
    );
  }
}
