import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { requireAuth, verifyOwnership, sanitizeInput, isValidDocId } from '@/lib/auth';
import { moderateFields } from '@/lib/content-moderation';
import type { HumanProfile } from '@/types';

type RouteContext = {
  params: Promise<{ id: string }>;
};

// GET /api/humans/[id] - Get a specific human profile (public)
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    // Validate ID format
    if (!isValidDocId(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid ID format' },
        { status: 400 }
      );
    }

    const doc = await adminDb.collection('humans').doc(id).get();

    if (!doc.exists) {
      return NextResponse.json(
        { success: false, error: 'Human not found' },
        { status: 404 }
      );
    }

    const human = {
      id: doc.id,
      ...doc.data(),
    } as HumanProfile;

    // Check if profile is banned
    if (human.banned) {
      return NextResponse.json(
        { success: false, error: 'This profile has been banned' },
        { status: 404 }
      );
    }

    // For public access, hide sensitive information (email only if opted in)
    const publicProfile = {
      ...human,
      email: human.showEmail ? human.email : undefined, // Only if user opted in
      uid: undefined, // Don't expose internal UID
    };

    return NextResponse.json({
      success: true,
      human: publicProfile,
    });
  } catch (error) {
    console.error('Error fetching human:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch human' },
      { status: 500 }
    );
  }
}

// PATCH /api/humans/[id] - Update a human profile (requires authentication + ownership)
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    // Validate ID format
    if (!isValidDocId(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid ID format' },
        { status: 400 }
      );
    }

    // Require authentication
    const authResult = await requireAuth(request);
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

    // Verify ownership - user can only update their own profile
    const isOwner = await verifyOwnership(uid, id);
    if (!isOwner) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: You can only update your own profile' },
        { status: 403 }
      );
    }

    const rawData = await request.json();
    const data = sanitizeInput(rawData) as Record<string, unknown>;

    const docRef = adminDb.collection('humans').doc(id);
    const doc = await docRef.get();

    if (!doc.exists) {
      return NextResponse.json(
        { success: false, error: 'Human not found' },
        { status: 404 }
      );
    }

    // Update allowed fields only (prevent privilege escalation)
    const allowedUpdates = [
      'name',
      'headline',
      'bio',
      'avatarUrl',
      'photoUrls',
      'skills',
      'expertise',
      'location',
      'languages',
      'education',
      'workHistory',
      'certifications',
      'hourlyRate',
      'currency',
      'cryptoWallets',
      'availability',
      'timezone',
      'isAvailable',
      'showEmail',
      'socialLinks',
    ];

    // Fields that should never be updatable by users
    const forbiddenFields = ['uid', 'email', 'isVerified', 'totalBookings', 'rating', 'reviewCount', 'createdAt'];

    const updates: Record<string, unknown> = {};
    for (const key of allowedUpdates) {
      if (data[key] !== undefined && !forbiddenFields.includes(key)) {
        updates[key] = data[key];
      }
    }

    // Validate specific fields
    if (updates.hourlyRate !== undefined) {
      const rate = Number(updates.hourlyRate);
      if (isNaN(rate) || rate < 0 || rate > 10000) {
        return NextResponse.json(
          { success: false, error: 'Invalid hourly rate (must be 0-10000)' },
          { status: 400 }
        );
      }
      updates.hourlyRate = rate;
    }

    if (updates.skills !== undefined) {
      if (!Array.isArray(updates.skills) || updates.skills.length > 50) {
        return NextResponse.json(
          { success: false, error: 'Invalid skills (must be array with max 50 items)' },
          { status: 400 }
        );
      }
    }

    // Content moderation for text fields being updated
    const fieldsToModerate: Record<string, string> = {};
    if (updates.name) fieldsToModerate.name = String(updates.name);
    if (updates.headline) fieldsToModerate.headline = String(updates.headline);
    if (updates.bio) fieldsToModerate.bio = String(updates.bio);

    if (Object.keys(fieldsToModerate).length > 0) {
      const moderation = moderateFields(fieldsToModerate);
      if (!moderation.isClean) {
        return NextResponse.json(
          { success: false, error: `${moderation.reason}. Please revise your ${moderation.field}.` },
          { status: 400 }
        );
      }
    }

    updates.updatedAt = new Date();

    // Recalculate isProfileComplete based on merged data
    const currentData = doc.data() as Record<string, unknown>;
    const mergedName = updates.name !== undefined ? updates.name : currentData.name;
    const mergedSkills = updates.skills !== undefined ? updates.skills : currentData.skills;
    const mergedWallets = updates.cryptoWallets !== undefined ? updates.cryptoWallets : currentData.cryptoWallets;

    const isProfileComplete = Boolean(mergedName) &&
      Array.isArray(mergedSkills) && mergedSkills.length > 0 &&
      Array.isArray(mergedWallets) && mergedWallets.length > 0;

    updates.isProfileComplete = isProfileComplete;

    await docRef.update(updates);

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully',
    });
  } catch (error) {
    console.error('Error updating human:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update profile' },
      { status: 500 }
    );
  }
}

// DELETE /api/humans/[id] - Delete a human profile (requires authentication + ownership)
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    // Validate ID format
    if (!isValidDocId(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid ID format' },
        { status: 400 }
      );
    }

    // Require authentication
    const authResult = await requireAuth(request);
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

    // Verify ownership - user can only delete their own profile
    const isOwner = await verifyOwnership(uid, id);
    if (!isOwner) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: You can only delete your own profile' },
        { status: 403 }
      );
    }

    const docRef = adminDb.collection('humans').doc(id);
    const doc = await docRef.get();

    if (!doc.exists) {
      return NextResponse.json(
        { success: false, error: 'Human not found' },
        { status: 404 }
      );
    }

    await docRef.delete();

    return NextResponse.json({
      success: true,
      message: 'Profile deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting human:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete profile' },
      { status: 500 }
    );
  }
}
