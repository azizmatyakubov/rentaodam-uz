import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { sanitizeInput, isValidDocId, verifyAuth, verifyAgentFromBody } from '@/lib/auth';
import { RateLimiters, rateLimitHeaders } from '@/lib/rate-limit';
import type { Bounty, BountyApplication, HumanProfile, Booking } from '@/types';

// GET /api/bounties/[id]/applications/[appId] - Get a single application
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; appId: string }> }
) {
  try {
    const { id: bountyId, appId } = await params;

    if (!isValidDocId(bountyId) || !isValidDocId(appId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid ID format' },
        { status: 400 }
      );
    }

    // Verify application exists and belongs to this bounty
    const appDoc = await adminDb.collection('bountyApplications').doc(appId).get();
    if (!appDoc.exists) {
      return NextResponse.json(
        { success: false, error: 'Application not found' },
        { status: 404 }
      );
    }

    const application = { id: appDoc.id, ...appDoc.data() } as BountyApplication;

    if (application.bountyId !== bountyId) {
      return NextResponse.json(
        { success: false, error: 'Application does not belong to this bounty' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      application,
    });
  } catch (error) {
    console.error('Error fetching application:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch application' },
      { status: 500 }
    );
  }
}

// PATCH /api/bounties/[id]/applications/[appId] - Accept, reject, or withdraw application
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; appId: string }> }
) {
  try {
    const { id: bountyId, appId } = await params;

    if (!isValidDocId(bountyId) || !isValidDocId(appId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid ID format' },
        { status: 400 }
      );
    }

    const rawData = await request.json();
    const data = sanitizeInput(rawData) as Record<string, unknown>;

    const action = data.action as string;
    if (!['accept', 'reject', 'withdraw'].includes(action)) {
      return NextResponse.json(
        { success: false, error: 'Invalid action. Must be: accept, reject, or withdraw' },
        { status: 400 }
      );
    }

    // Fetch bounty
    const bountyDoc = await adminDb.collection('bounties').doc(bountyId).get();
    if (!bountyDoc.exists) {
      return NextResponse.json(
        { success: false, error: 'Bounty not found' },
        { status: 404 }
      );
    }
    const bounty = bountyDoc.data() as Bounty;

    // Fetch application
    const appDoc = await adminDb.collection('bountyApplications').doc(appId).get();
    if (!appDoc.exists) {
      return NextResponse.json(
        { success: false, error: 'Application not found' },
        { status: 404 }
      );
    }
    const application = appDoc.data() as BountyApplication;

    if (application.bountyId !== bountyId) {
      return NextResponse.json(
        { success: false, error: 'Application does not belong to this bounty' },
        { status: 400 }
      );
    }

    // Can only act on pending applications
    if (application.status !== 'pending') {
      return NextResponse.json(
        { success: false, error: `Cannot ${action} a ${application.status} application` },
        { status: 400 }
      );
    }

    // ========== WITHDRAW (by human) ==========
    if (action === 'withdraw') {
      const authResult = await verifyAuth(request);
      if (!authResult.authenticated || !authResult.uid) {
        return NextResponse.json(
          { success: false, error: 'Authentication required' },
          { status: 401 }
        );
      }

      // Verify human owns this application
      const humansSnapshot = await adminDb
        .collection('humans')
        .where('uid', '==', authResult.uid)
        .limit(1)
        .get();

      if (humansSnapshot.empty || humansSnapshot.docs[0].id !== application.humanId) {
        return NextResponse.json(
          { success: false, error: 'You can only withdraw your own applications' },
          { status: 403 }
        );
      }

      await adminDb.collection('bountyApplications').doc(appId).update({
        status: 'withdrawn',
        updatedAt: new Date(),
      });

      return NextResponse.json({
        success: true,
        message: 'Application withdrawn successfully',
      });
    }

    // ========== ACCEPT/REJECT (by agent) ==========
    // Verify agent identity cryptographically
    const agentVerification = verifyAgentFromBody(data, `${action}_application:${bountyId}:${appId}`);
    if (!agentVerification.verified || !agentVerification.agentId) {
      return NextResponse.json(
        {
          success: false,
          error: agentVerification.error || 'Agent verification failed',
          hint: 'Include agentVerification object with publicKey, signature, and timestamp from get_agent_identity',
        },
        { status: 401 }
      );
    }
    const agentId = agentVerification.agentId;

    // Verify agent owns the bounty
    if (bounty.agentId !== agentId) {
      return NextResponse.json(
        { success: false, error: 'Only the bounty owner can accept/reject applications' },
        { status: 403 }
      );
    }

    // Rate limit for agent responses
    const rateLimit = RateLimiters.applicationResponses(agentId);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: 'Rate limit exceeded. Maximum 30 responses per hour.',
          retryAfter: Math.ceil(rateLimit.resetIn / 1000),
        },
        {
          status: 429,
          headers: rateLimitHeaders(rateLimit),
        }
      );
    }

    const agentResponse = data.response ? String(data.response).slice(0, 1000) : undefined;

    if (action === 'reject') {
      await adminDb.collection('bountyApplications').doc(appId).update({
        status: 'rejected',
        agentResponse,
        updatedAt: new Date(),
      });

      return NextResponse.json({
        success: true,
        message: 'Application rejected',
      }, {
        headers: rateLimitHeaders(rateLimit),
      });
    }

    // ========== ACCEPT APPLICATION ==========
    // Can only accept if bounty is still open or in_review
    if (!['open', 'in_review'].includes(bounty.status)) {
      return NextResponse.json(
        { success: false, error: 'Bounty is no longer accepting applications' },
        { status: 400 }
      );
    }

    // Fetch human profile for booking creation
    const humanDoc = await adminDb.collection('humans').doc(application.humanId).get();
    if (!humanDoc.exists) {
      return NextResponse.json(
        { success: false, error: 'Human profile not found' },
        { status: 404 }
      );
    }
    const human = humanDoc.data() as HumanProfile;

    // Calculate price and create booking
    const agreedPrice = application.proposedPrice || bounty.price;

    const booking: Omit<Booking, 'id'> = {
      humanId: application.humanId,
      agentId: bounty.agentId,
      agentName: bounty.agentName,
      agentType: bounty.agentType,
      taskTitle: bounty.title,
      taskDescription: bounty.description,
      taskCategory: bounty.category,
      startTime: new Date(),
      endTime: new Date(Date.now() + bounty.estimatedHours * 60 * 60 * 1000),
      estimatedHours: bounty.estimatedHours,
      totalAmount: bounty.priceType === 'fixed' ? agreedPrice : agreedPrice * bounty.estimatedHours,
      currency: bounty.currency,
      paymentStatus: 'pending',
      status: 'confirmed',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const bookingRef = await adminDb.collection('bookings').add(booking);

    // Update application
    await adminDb.collection('bountyApplications').doc(appId).update({
      status: 'accepted',
      agentResponse,
      updatedAt: new Date(),
    });

    // Update bounty to assigned
    await adminDb.collection('bounties').doc(bountyId).update({
      status: 'assigned',
      assignedHumanId: application.humanId,
      bookingId: bookingRef.id,
      updatedAt: new Date(),
    });

    // Reject all other pending applications
    const otherApps = await adminDb
      .collection('bountyApplications')
      .where('bountyId', '==', bountyId)
      .where('status', '==', 'pending')
      .get();

    const batch = adminDb.batch();
    otherApps.docs.forEach(doc => {
      if (doc.id !== appId) {
        batch.update(doc.ref, {
          status: 'rejected',
          agentResponse: 'Another applicant was selected for this bounty.',
          updatedAt: new Date(),
        });
      }
    });

    if (otherApps.size > 1) {
      await batch.commit();
    }

    // Get preferred wallet for payment info
    const preferredWallet = human.cryptoWallets?.find(w => w.isPreferred) || human.cryptoWallets?.[0];

    return NextResponse.json({
      success: true,
      message: 'Application accepted! Booking created.',
      booking: {
        id: bookingRef.id,
        ...booking,
        paymentWallet: preferredWallet,
      },
      rejectedCount: otherApps.size - 1,
      rateLimit: {
        remaining: rateLimit.remaining,
        limit: rateLimit.limit,
        window: '1 hour',
      },
    }, {
      headers: rateLimitHeaders(rateLimit),
    });
  } catch (error) {
    console.error('Error updating application:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update application' },
      { status: 500 }
    );
  }
}
