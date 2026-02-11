import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { isValidDocId } from '@/lib/auth';

// GET /api/reviews/[id] - Get a single review
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!isValidDocId(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid review ID format' },
        { status: 400 }
      );
    }

    const reviewDoc = await adminDb.collection('reviews').doc(id).get();
    if (!reviewDoc.exists) {
      return NextResponse.json(
        { success: false, error: 'Review not found' },
        { status: 404 }
      );
    }

    const data = reviewDoc.data()!;

    return NextResponse.json({
      success: true,
      review: {
        id: reviewDoc.id,
        ...data,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt,
      },
    });
  } catch (error) {
    console.error('Error getting review:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { success: false, error: 'Failed to get review', details: errorMessage },
      { status: 500 }
    );
  }
}
