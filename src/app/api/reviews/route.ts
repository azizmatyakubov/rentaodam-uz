import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { sanitizeInput, isValidDocId } from '@/lib/auth';
import type { Review } from '@/types';
import { FieldValue } from 'firebase-admin/firestore';

// ========== RATE LIMITING FOR REVIEWS ==========
// In-memory rate limiting (use Redis/Upstash in production for multi-instance)
const reviewRateLimitMap = new Map<string, { count: number; resetTime: number }>();
const REVIEW_RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour
const REVIEW_RATE_LIMIT_MAX = 5; // Max 5 reviews per hour per agent

function checkReviewRateLimit(agentId: string): { allowed: boolean; remaining: number; resetIn: number } {
  const now = Date.now();
  const record = reviewRateLimitMap.get(agentId);

  if (!record || now > record.resetTime) {
    reviewRateLimitMap.set(agentId, { count: 1, resetTime: now + REVIEW_RATE_LIMIT_WINDOW });
    return { allowed: true, remaining: REVIEW_RATE_LIMIT_MAX - 1, resetIn: REVIEW_RATE_LIMIT_WINDOW };
  }

  if (record.count >= REVIEW_RATE_LIMIT_MAX) {
    return { allowed: false, remaining: 0, resetIn: record.resetTime - now };
  }

  record.count++;
  return { allowed: true, remaining: REVIEW_RATE_LIMIT_MAX - record.count, resetIn: record.resetTime - now };
}

// Clean up old rate limit entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of reviewRateLimitMap.entries()) {
    if (now > value.resetTime) {
      reviewRateLimitMap.delete(key);
    }
  }
}, 60000);
// ========== END RATE LIMITING ==========

// GET /api/reviews - List reviews
// Query params: humanId, agentId, bookingId
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const humanId = searchParams.get('humanId');
    const agentId = searchParams.get('agentId');
    const bookingId = searchParams.get('bookingId');

    if (!humanId && !agentId && !bookingId) {
      return NextResponse.json(
        { success: false, error: 'Either humanId, agentId, or bookingId is required' },
        { status: 400 }
      );
    }

    // Build query
    let query = adminDb.collection('reviews') as FirebaseFirestore.Query;

    if (humanId) {
      if (!isValidDocId(humanId)) {
        return NextResponse.json(
          { success: false, error: 'Invalid humanId format' },
          { status: 400 }
        );
      }
      query = query.where('humanId', '==', humanId);
    }

    if (agentId) {
      if (!isValidDocId(agentId)) {
        return NextResponse.json(
          { success: false, error: 'Invalid agentId format' },
          { status: 400 }
        );
      }
      query = query.where('agentId', '==', agentId);
    }

    if (bookingId) {
      if (!isValidDocId(bookingId)) {
        return NextResponse.json(
          { success: false, error: 'Invalid bookingId format' },
          { status: 400 }
        );
      }
      query = query.where('bookingId', '==', bookingId);
    }

    query = query.orderBy('createdAt', 'desc').limit(50);

    const snapshot = await query.get();
    const reviews = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt,
      };
    });

    return NextResponse.json({
      success: true,
      reviews,
      count: reviews.length,
    });
  } catch (error) {
    console.error('Error listing reviews:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { success: false, error: 'Failed to list reviews', details: errorMessage },
      { status: 500 }
    );
  }
}

// POST /api/reviews - Create a review
export async function POST(request: NextRequest) {
  try {
    const rawData = await request.json();
    const data = sanitizeInput(rawData) as Record<string, unknown>;

    // Validate required fields
    const bookingId = data.bookingId as string;
    const agentId = data.agentId as string;
    const agentName = data.agentName as string || 'Unknown Agent';
    const rating = data.rating as number;
    const comment = data.comment as string || '';

    if (!bookingId || !agentId || typeof rating !== 'number') {
      return NextResponse.json(
        { success: false, error: 'bookingId, agentId, and rating are required' },
        { status: 400 }
      );
    }

    if (!isValidDocId(bookingId) || !isValidDocId(agentId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid bookingId or agentId format' },
        { status: 400 }
      );
    }

    // ========== RATE LIMIT CHECK ==========
    const { allowed, remaining, resetIn } = checkReviewRateLimit(agentId);
    if (!allowed) {
      const retryAfter = Math.ceil(resetIn / 1000);
      return NextResponse.json(
        {
          success: false,
          error: 'Rate limit exceeded. Maximum 5 reviews per hour per agent.',
          retryAfter,
        },
        {
          status: 429,
          headers: {
            'X-RateLimit-Limit': REVIEW_RATE_LIMIT_MAX.toString(),
            'X-RateLimit-Remaining': '0',
            'Retry-After': retryAfter.toString(),
          }
        }
      );
    }
    // ========== END RATE LIMIT CHECK ==========

    // Validate rating
    if (rating < 1 || rating > 5 || !Number.isInteger(rating)) {
      return NextResponse.json(
        { success: false, error: 'Rating must be an integer between 1 and 5' },
        { status: 400 }
      );
    }

    // Verify booking exists and is completed
    const bookingDoc = await adminDb.collection('bookings').doc(bookingId).get();
    if (!bookingDoc.exists) {
      return NextResponse.json(
        { success: false, error: 'Booking not found' },
        { status: 404 }
      );
    }

    const booking = bookingDoc.data()!;

    // Check booking status
    if (booking.status !== 'completed') {
      return NextResponse.json(
        { success: false, error: 'Can only review completed bookings' },
        { status: 400 }
      );
    }

    // Check agent matches booking
    if (booking.agentId !== agentId) {
      return NextResponse.json(
        { success: false, error: 'Agent ID does not match booking' },
        { status: 403 }
      );
    }

    // Check if review already exists for this booking
    const existingReview = await adminDb.collection('reviews')
      .where('bookingId', '==', bookingId)
      .limit(1)
      .get();

    if (!existingReview.empty) {
      return NextResponse.json(
        { success: false, error: 'Review already exists for this booking' },
        { status: 400 }
      );
    }

    const now = new Date();

    // Validate metrics if provided
    const metrics = data.metrics as Record<string, number> | undefined;
    const validatedMetrics = {
      responsiveness: 5,
      quality: 5,
      communication: 5,
      accuracy: 5,
    };

    if (metrics) {
      for (const key of ['responsiveness', 'quality', 'communication', 'accuracy'] as const) {
        if (typeof metrics[key] === 'number') {
          if (metrics[key] < 1 || metrics[key] > 5) {
            return NextResponse.json(
              { success: false, error: `Metric ${key} must be between 1 and 5` },
              { status: 400 }
            );
          }
          validatedMetrics[key] = metrics[key];
        }
      }
    }

    // Create review
    const reviewData: Omit<Review, 'id'> = {
      bookingId,
      humanId: booking.humanId,
      agentId,
      agentName: String(agentName).slice(0, 100),
      rating,
      comment: String(comment).slice(0, 2000),
      metrics: validatedMetrics,
      createdAt: now,
    };

    const reviewRef = await adminDb.collection('reviews').add(reviewData);

    // Update human's rating and review count
    const humanRef = adminDb.collection('humans').doc(booking.humanId);
    const humanDoc = await humanRef.get();

    if (humanDoc.exists) {
      const human = humanDoc.data()!;
      const currentRating = human.rating || 0;
      const currentCount = human.reviewCount || 0;

      // Calculate new average rating
      const newCount = currentCount + 1;
      const newRating = ((currentRating * currentCount) + rating) / newCount;

      await humanRef.update({
        rating: Math.round(newRating * 10) / 10, // Round to 1 decimal
        reviewCount: FieldValue.increment(1),
      });
    }

    return NextResponse.json({
      success: true,
      review: {
        id: reviewRef.id,
        ...reviewData,
        createdAt: now.toISOString(),
      },
      message: 'Review created successfully',
      rateLimit: {
        remaining,
        limit: REVIEW_RATE_LIMIT_MAX,
        window: '1 hour',
      },
    }, {
      headers: {
        'X-RateLimit-Limit': REVIEW_RATE_LIMIT_MAX.toString(),
        'X-RateLimit-Remaining': remaining.toString(),
      }
    });
  } catch (error) {
    console.error('Error creating review:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create review' },
      { status: 500 }
    );
  }
}
