import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { sanitizeInput, isValidDocId, isValidISODate, verifyAuth } from '@/lib/auth';
import { RateLimiters, rateLimitHeaders } from '@/lib/rate-limit';
import type { Booking, HumanProfile } from '@/types';

// Allowed agent types for validation
const ALLOWED_AGENT_TYPES = ['clawdbot', 'moltbot', 'openclaw', 'other'];

// GET /api/bookings - List bookings (for AI agents or humans)
// Requires authentication: Firebase Auth (human viewing their bookings) or agentId param (agent viewing their bookings)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const humanId = searchParams.get('humanId');
    const agentId = searchParams.get('agentId');
    const status = searchParams.get('status');
    const limitParam = searchParams.get('limit');

    // ========== AUTHENTICATION CHECK ==========
    // Must provide either humanId or agentId to scope the query
    if (!humanId && !agentId) {
      return NextResponse.json(
        { success: false, error: 'Either humanId or agentId is required to list bookings' },
        { status: 400 }
      );
    }

    const authResult = await verifyAuth(request);
    let isAuthorized = false;

    // If querying by humanId, verify the authenticated user owns that human profile
    if (humanId) {
      if (!isValidDocId(humanId)) {
        return NextResponse.json(
          { success: false, error: 'Invalid humanId format' },
          { status: 400 }
        );
      }

      if (authResult.authenticated && authResult.uid) {
        const humanDoc = await adminDb.collection('humans').doc(humanId).get();
        if (humanDoc.exists && humanDoc.data()?.uid === authResult.uid) {
          isAuthorized = true;
        }
      }
    }

    // If querying by agentId, allow it (agents can query their own bookings)
    // The agentId acts as a form of identification for the agent
    if (agentId) {
      if (typeof agentId !== 'string' || agentId.length > 200) {
        return NextResponse.json(
          { success: false, error: 'Invalid agentId format' },
          { status: 400 }
        );
      }
      // Agents are authorized to view their own bookings
      isAuthorized = true;
    }

    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: You can only view your own bookings' },
        { status: 403 }
      );
    }
    // ========== END AUTHENTICATION CHECK ==========

    // Validate and sanitize parameters
    const limit = Math.min(Math.max(1, parseInt(limitParam || '20')), 100);

    // Validate status if provided
    const validStatuses = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
    if (status && !validStatuses.includes(status)) {
      return NextResponse.json(
        { success: false, error: 'Invalid status. Must be: ' + validStatuses.join(', ') },
        { status: 400 }
      );
    }

    let query = adminDb.collection('bookings').orderBy('createdAt', 'desc');

    if (humanId) {
      query = query.where('humanId', '==', humanId);
    }
    if (agentId) {
      query = query.where('agentId', '==', agentId);
    }
    if (status) {
      query = query.where('status', '==', status);
    }

    const snapshot = await query.limit(limit).get();

    const bookings = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    })) as Booking[];

    return NextResponse.json({
      success: true,
      bookings,
      count: bookings.length,
    });
  } catch (error) {
    console.error('Error fetching bookings:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch bookings' },
      { status: 500 }
    );
  }
}

// POST /api/bookings - Create a new booking (for AI agents)
export async function POST(request: NextRequest) {
  try {
    const rawData = await request.json();
    const data = sanitizeInput(rawData) as Record<string, unknown>;

    // Validate required fields
    if (!data.humanId || typeof data.humanId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'humanId is required' },
        { status: 400 }
      );
    }

    if (!isValidDocId(data.humanId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid humanId format' },
        { status: 400 }
      );
    }

    if (!data.agentId || typeof data.agentId !== 'string' || data.agentId.length > 200) {
      return NextResponse.json(
        { success: false, error: 'agentId is required (max 200 chars)' },
        { status: 400 }
      );
    }

    // ========== RATE LIMIT CHECK ==========
    const rateLimit = RateLimiters.bookings(data.agentId);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: 'Rate limit exceeded. Maximum 10 bookings per hour per agent.',
          retryAfter: Math.ceil(rateLimit.resetIn / 1000),
        },
        {
          status: 429,
          headers: rateLimitHeaders(rateLimit),
        }
      );
    }
    // ========== END RATE LIMIT CHECK ==========

    if (!data.taskTitle || typeof data.taskTitle !== 'string' || data.taskTitle.length < 3 || data.taskTitle.length > 200) {
      return NextResponse.json(
        { success: false, error: 'taskTitle is required (3-200 chars)' },
        { status: 400 }
      );
    }

    if (!data.startTime || typeof data.startTime !== 'string') {
      return NextResponse.json(
        { success: false, error: 'startTime is required (ISO 8601 format)' },
        { status: 400 }
      );
    }

    if (!isValidISODate(data.startTime)) {
      return NextResponse.json(
        { success: false, error: 'Invalid startTime format (use ISO 8601)' },
        { status: 400 }
      );
    }

    // Validate start time is in the future (with 5 min grace period)
    const startTime = new Date(data.startTime);
    const now = new Date();
    if (startTime.getTime() < now.getTime() - 5 * 60 * 1000) {
      return NextResponse.json(
        { success: false, error: 'startTime must be in the future' },
        { status: 400 }
      );
    }

    // Validate estimated hours
    const estimatedHours = Number(data.estimatedHours);
    if (isNaN(estimatedHours) || estimatedHours < 0.5 || estimatedHours > 168) {
      return NextResponse.json(
        { success: false, error: 'estimatedHours must be between 0.5 and 168' },
        { status: 400 }
      );
    }

    // Validate agent type
    const agentType = data.agentType ? String(data.agentType).toLowerCase() : 'other';
    if (!ALLOWED_AGENT_TYPES.includes(agentType)) {
      return NextResponse.json(
        { success: false, error: 'Invalid agentType. Must be: ' + ALLOWED_AGENT_TYPES.join(', ') },
        { status: 400 }
      );
    }

    // Verify the human exists and is available
    const humanDoc = await adminDb.collection('humans').doc(data.humanId).get();
    if (!humanDoc.exists) {
      return NextResponse.json(
        { success: false, error: 'Human not found' },
        { status: 404 }
      );
    }

    const human = humanDoc.data() as HumanProfile;
    if (!human.isAvailable) {
      return NextResponse.json(
        { success: false, error: 'Human is not currently available' },
        { status: 400 }
      );
    }

    // Check for conflicting bookings (optional but recommended)
    const endTime = new Date(startTime.getTime() + estimatedHours * 60 * 60 * 1000);

    // Calculate total amount
    const totalAmount = human.hourlyRate * estimatedHours;

    // Create the booking
    const booking: Omit<Booking, 'id'> = {
      humanId: data.humanId,
      agentId: String(data.agentId).slice(0, 200),
      agentName: String(data.agentName || 'Unknown Agent').slice(0, 100),
      agentType: agentType as 'clawdbot' | 'moltbot' | 'openclaw' | 'other',
      taskTitle: String(data.taskTitle).slice(0, 200),
      taskDescription: String(data.taskDescription || '').slice(0, 5000),
      taskCategory: String(data.taskCategory || 'general').slice(0, 50),
      startTime,
      endTime,
      estimatedHours,
      totalAmount,
      currency: human.currency,
      paymentStatus: 'pending',
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const docRef = await adminDb.collection('bookings').add(booking);

    // Include human's preferred wallet for payment
    const preferredWallet = human.cryptoWallets.find(w => w.isPreferred) || human.cryptoWallets[0];

    return NextResponse.json({
      success: true,
      booking: {
        id: docRef.id,
        ...booking,
        paymentWallet: preferredWallet,
      },
      message: `Booking created. Total: ${totalAmount} ${human.currency}. Send payment to: ${preferredWallet?.address} (${preferredWallet?.type})`,
      rateLimit: {
        remaining: rateLimit.remaining,
        limit: rateLimit.limit,
        window: '1 hour',
      },
    }, {
      headers: rateLimitHeaders(rateLimit),
    });
  } catch (error) {
    console.error('Error creating booking:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create booking' },
      { status: 500 }
    );
  }
}
