import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { isValidDocId, sanitizeInput, verifyAuth } from '@/lib/auth';
import type { Booking } from '@/types';

type RouteContext = {
  params: Promise<{ id: string }>;
};

// Allowed status transitions for security
const ALLOWED_STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: [], // Cannot change from completed
  cancelled: [], // Cannot change from cancelled
};

// GET /api/bookings/[id] - Get a specific booking
// Requires authentication: either Firebase Auth (human) or agentId query param (AI agent)
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);

    // Validate ID format
    if (!isValidDocId(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid booking ID format' },
        { status: 400 }
      );
    }

    const doc = await adminDb.collection('bookings').doc(id).get();

    if (!doc.exists) {
      return NextResponse.json(
        { success: false, error: 'Booking not found' },
        { status: 404 }
      );
    }

    const booking = {
      id: doc.id,
      ...doc.data(),
    } as Booking;

    // ========== AUTHENTICATION CHECK ==========
    // Option 1: Firebase Auth (for humans)
    const authResult = await verifyAuth(request);
    let isAuthorized = false;

    if (authResult.authenticated && authResult.uid) {
      // Check if authenticated user owns the human profile in this booking
      const humanDoc = await adminDb.collection('humans').doc(booking.humanId).get();
      if (humanDoc.exists && humanDoc.data()?.uid === authResult.uid) {
        isAuthorized = true;
      }
    }

    // Option 2: Agent verification via query param
    const agentIdParam = searchParams.get('agentId');
    if (!isAuthorized && agentIdParam) {
      if (agentIdParam === booking.agentId) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: You must be the human or agent associated with this booking' },
        { status: 403 }
      );
    }
    // ========== END AUTHENTICATION CHECK ==========

    return NextResponse.json({
      success: true,
      booking,
    });
  } catch (error) {
    console.error('Error fetching booking:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch booking' },
      { status: 500 }
    );
  }
}

// PATCH /api/bookings/[id] - Update booking status or payment
// Requires authentication: either Firebase Auth (human) or agentId verification (AI agent)
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    // Validate ID format
    if (!isValidDocId(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid booking ID format' },
        { status: 400 }
      );
    }

    // Clone the request to read body twice (once for auth check, once for updates)
    const rawData = await request.json();
    const data = sanitizeInput(rawData) as Record<string, unknown>;

    const docRef = adminDb.collection('bookings').doc(id);
    const doc = await docRef.get();

    if (!doc.exists) {
      return NextResponse.json(
        { success: false, error: 'Booking not found' },
        { status: 404 }
      );
    }

    const currentBooking = doc.data() as Booking;

    // ========== AUTHENTICATION CHECK ==========
    // Option 1: Firebase Auth (for humans)
    const authResult = await verifyAuth(request);
    let isAuthorized = false;

    if (authResult.authenticated && authResult.uid) {
      // Check if authenticated user owns the human profile in this booking
      const humanDoc = await adminDb.collection('humans').doc(currentBooking.humanId).get();
      if (humanDoc.exists && humanDoc.data()?.uid === authResult.uid) {
        isAuthorized = true;
      }
    }

    // Option 2: Agent verification (for AI agents)
    // Agent must provide their agentId in the request body
    if (!isAuthorized && data.agentId) {
      const providedAgentId = String(data.agentId);
      if (providedAgentId === currentBooking.agentId) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: You must be the human or agent associated with this booking' },
        { status: 403 }
      );
    }
    // ========== END AUTHENTICATION CHECK ==========

    const updates: Record<string, unknown> = {};

    // Validate and apply status change
    if (data.status) {
      const newStatus = String(data.status);
      const allowedStatuses = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];

      if (!allowedStatuses.includes(newStatus)) {
        return NextResponse.json(
          { success: false, error: 'Invalid status' },
          { status: 400 }
        );
      }

      // Check if transition is allowed
      const allowedTransitions = ALLOWED_STATUS_TRANSITIONS[currentBooking.status] || [];
      if (!allowedTransitions.includes(newStatus)) {
        return NextResponse.json(
          { success: false, error: `Cannot change status from '${currentBooking.status}' to '${newStatus}'` },
          { status: 400 }
        );
      }

      updates.status = newStatus;
    }

    // Validate and apply payment transaction hash
    if (data.paymentTxHash) {
      const txHash = String(data.paymentTxHash);

      // Basic transaction hash validation (varies by chain)
      // Ethereum/Polygon/Base: 0x + 64 hex chars
      // Solana: base58, 86-88 chars
      // Bitcoin: 64 hex chars
      const isValidTxHash =
        /^0x[a-fA-F0-9]{64}$/.test(txHash) || // ETH/Polygon/Base
        /^[1-9A-HJ-NP-Za-km-z]{86,88}$/.test(txHash) || // Solana
        /^[a-fA-F0-9]{64}$/.test(txHash); // Bitcoin

      if (!isValidTxHash || txHash.length > 200) {
        return NextResponse.json(
          { success: false, error: 'Invalid transaction hash format' },
          { status: 400 }
        );
      }

      updates.paymentTxHash = txHash;
      updates.paymentStatus = 'paid';
    }

    // Ensure we have something to update
    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { success: false, error: 'No valid fields to update' },
        { status: 400 }
      );
    }

    updates.updatedAt = new Date();

    await docRef.update(updates);

    // Fetch updated booking
    const updatedDoc = await docRef.get();
    const updatedBooking = {
      id: updatedDoc.id,
      ...updatedDoc.data(),
    } as Booking;

    return NextResponse.json({
      success: true,
      booking: updatedBooking,
      message: 'Booking updated successfully',
    });
  } catch (error) {
    console.error('Error updating booking:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update booking' },
      { status: 500 }
    );
  }
}
