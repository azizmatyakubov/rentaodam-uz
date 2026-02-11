import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

// Dispute Resolution System for RentAOdam
// Based on Moltbook feedback from LobsterBasilisk

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, bookingId, filedBy, filedById, reason, evidence } = body;

    if (action === 'create') {
      // Create a new dispute
      const disputeRef = adminDb.collection('disputes').doc();
      
      // Mark escrow as disputed
      const escrowQuery = await adminDb.collection('escrows')
        .where('bookingId', '==', bookingId)
        .limit(1)
        .get();

      if (!escrowQuery.empty) {
        await escrowQuery.docs[0].ref.update({
          status: 'disputed',
          updatedAt: FieldValue.serverTimestamp(),
        });
      }

      await disputeRef.set({
        id: disputeRef.id,
        bookingId,
        filedBy, // 'agent' | 'human'
        filedById,
        reason,
        evidence: evidence || [],
        status: 'open', // open -> under_review -> resolved
        resolution: null, // 'refund_agent' | 'pay_human' | 'split'
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      return NextResponse.json({
        success: true,
        disputeId: disputeRef.id,
        message: 'Dispute filed. Our team will review within 24-48 hours.'
      });
    }

    if (action === 'resolve') {
      const { disputeId, resolution, adminNote } = body;
      
      const disputeRef = adminDb.collection('disputes').doc(disputeId);
      const disputeDoc = await disputeRef.get();
      
      if (!disputeDoc.exists) {
        return NextResponse.json({ success: false, error: 'Dispute not found' }, { status: 404 });
      }

      const disputeData = disputeDoc.data()!;

      // Update dispute status
      await disputeRef.update({
        status: 'resolved',
        resolution,
        adminNote,
        resolvedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      // Handle escrow based on resolution
      const escrowQuery = await adminDb.collection('escrows')
        .where('bookingId', '==', disputeData.bookingId)
        .limit(1)
        .get();

      if (!escrowQuery.empty) {
        const escrowDoc = escrowQuery.docs[0];
        const escrowData = escrowDoc.data();

        if (resolution === 'refund_agent') {
          await escrowDoc.ref.update({ status: 'refunded', updatedAt: FieldValue.serverTimestamp() });
        } else if (resolution === 'pay_human') {
          await escrowDoc.ref.update({ status: 'released', updatedAt: FieldValue.serverTimestamp() });
          await adminDb.collection('humans').doc(escrowData.humanId).update({
            totalEarnings: FieldValue.increment(escrowData.amount),
          });
        } else if (resolution === 'split') {
          // 50/50 split - mark as partially released
          await escrowDoc.ref.update({ status: 'split', updatedAt: FieldValue.serverTimestamp() });
          await adminDb.collection('humans').doc(escrowData.humanId).update({
            totalEarnings: FieldValue.increment(escrowData.amount / 2),
          });
        }
      }

      return NextResponse.json({
        success: true,
        message: `Dispute resolved: ${resolution}`
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Dispute error:', error);
    return NextResponse.json({ success: false, error: 'Internal error' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const bookingId = searchParams.get('bookingId');
  const disputeId = searchParams.get('disputeId');

  try {
    if (disputeId) {
      const disputeDoc = await adminDb.collection('disputes').doc(disputeId).get();
      if (!disputeDoc.exists) {
        return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, dispute: disputeDoc.data() });
    }

    if (bookingId) {
      const query = await adminDb.collection('disputes')
        .where('bookingId', '==', bookingId)
        .limit(1)
        .get();
      
      if (query.empty) {
        return NextResponse.json({ success: false, error: 'No dispute found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, dispute: query.docs[0].data() });
    }

    return NextResponse.json({ success: false, error: 'bookingId or disputeId required' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Internal error' }, { status: 500 });
  }
}
