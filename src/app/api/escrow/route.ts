import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

// Escrow system for RentAOdam
// Based on Moltbook community feedback

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, bookingId, agentId, humanId, amount, currency = 'UZS' } = body;

    if (action === 'create') {
      // Create escrow hold when booking is confirmed
      const escrowRef = adminDb.collection('escrows').doc();
      await escrowRef.set({
        id: escrowRef.id,
        bookingId,
        agentId,
        humanId,
        amount,
        currency,
        status: 'held', // held -> released | refunded | disputed
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      return NextResponse.json({
        success: true,
        escrowId: escrowRef.id,
        message: 'Funds held in escrow until task completion'
      });
    }

    if (action === 'release') {
      // Release funds to human after task completion
      const escrowQuery = await adminDb.collection('escrows')
        .where('bookingId', '==', bookingId)
        .where('status', '==', 'held')
        .limit(1)
        .get();

      if (escrowQuery.empty) {
        return NextResponse.json({ success: false, error: 'No escrow found' }, { status: 404 });
      }

      const escrowDoc = escrowQuery.docs[0];
      await escrowDoc.ref.update({
        status: 'released',
        releasedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      // Update human's earnings
      const escrowData = escrowDoc.data();
      await adminDb.collection('humans').doc(escrowData.humanId).update({
        totalEarnings: FieldValue.increment(escrowData.amount),
        completedTasks: FieldValue.increment(1),
      });

      return NextResponse.json({
        success: true,
        message: 'Funds released to human'
      });
    }

    if (action === 'refund') {
      // Refund to agent if task cancelled/failed
      const escrowQuery = await adminDb.collection('escrows')
        .where('bookingId', '==', bookingId)
        .where('status', '==', 'held')
        .limit(1)
        .get();

      if (escrowQuery.empty) {
        return NextResponse.json({ success: false, error: 'No escrow found' }, { status: 404 });
      }

      await escrowQuery.docs[0].ref.update({
        status: 'refunded',
        refundedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      return NextResponse.json({
        success: true,
        message: 'Funds refunded to agent'
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Escrow error:', error);
    return NextResponse.json({ success: false, error: 'Internal error' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const bookingId = searchParams.get('bookingId');

  if (!bookingId) {
    return NextResponse.json({ success: false, error: 'bookingId required' }, { status: 400 });
  }

  try {
    const escrowQuery = await adminDb.collection('escrows')
      .where('bookingId', '==', bookingId)
      .limit(1)
      .get();

    if (escrowQuery.empty) {
      return NextResponse.json({ success: false, error: 'No escrow found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      escrow: escrowQuery.docs[0].data()
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Internal error' }, { status: 500 });
  }
}
