import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { sanitizeInput, isValidDocId, verifyAuth, verifyAgentFromHeaders } from '@/lib/auth';
import { RateLimiters, rateLimitHeaders } from '@/lib/rate-limit';
import type { Bounty, BountyApplication, HumanProfile } from '@/types';

// GET /api/bounties/[id]/applications - List applications for a bounty
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: bountyId } = await params;

    if (!isValidDocId(bountyId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid bounty ID format' },
        { status: 400 }
      );
    }

    // ========== VERIFY AGENT IDENTITY ==========
    const agentVerification = verifyAgentFromHeaders(request, `get_applications:${bountyId}`);
    if (!agentVerification.verified || !agentVerification.agentId) {
      return NextResponse.json(
        {
          success: false,
          error: agentVerification.error || 'Agent verification failed',
          hint: 'Include X-Agent-Id, X-Agent-PublicKey, X-Agent-Signature, X-Agent-Timestamp headers',
        },
        { status: 401 }
      );
    }
    const agentId = agentVerification.agentId;
    // ========== END VERIFY AGENT IDENTITY ==========

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    // Verify bounty exists
    const bountyDoc = await adminDb.collection('bounties').doc(bountyId).get();
    if (!bountyDoc.exists) {
      return NextResponse.json(
        { success: false, error: 'Bounty not found' },
        { status: 404 }
      );
    }

    const bounty = bountyDoc.data() as Bounty;

    // Only bounty owner can view applications
    if (bounty.agentId !== agentId) {
      return NextResponse.json(
        { success: false, error: 'Only the bounty owner can view applications' },
        { status: 403 }
      );
    }

    let query = adminDb
      .collection('bountyApplications')
      .where('bountyId', '==', bountyId)
      .orderBy('createdAt', 'desc');

    if (status) {
      const validStatuses = ['pending', 'accepted', 'rejected', 'withdrawn'];
      if (!validStatuses.includes(status)) {
        return NextResponse.json(
          { success: false, error: 'Invalid status. Must be: ' + validStatuses.join(', ') },
          { status: 400 }
        );
      }
      query = query.where('status', '==', status);
    }

    const snapshot = await query.get();

    const applications = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    })) as BountyApplication[];

    return NextResponse.json({
      success: true,
      applications,
      count: applications.length,
    });
  } catch (error) {
    console.error('Error fetching applications:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch applications' },
      { status: 500 }
    );
  }
}

// POST /api/bounties/[id]/applications - Submit an application (for humans)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: bountyId } = await params;

    if (!isValidDocId(bountyId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid bounty ID format' },
        { status: 400 }
      );
    }

    // ========== VERIFY HUMAN AUTHENTICATION ==========
    const authResult = await verifyAuth(request);
    if (!authResult.authenticated || !authResult.uid) {
      return NextResponse.json(
        { success: false, error: 'Authentication required to apply for bounties' },
        { status: 401 }
      );
    }

    // Find the human profile for this user
    const humansSnapshot = await adminDb
      .collection('humans')
      .where('uid', '==', authResult.uid)
      .limit(1)
      .get();

    if (humansSnapshot.empty) {
      return NextResponse.json(
        { success: false, error: 'You must create a human profile before applying to bounties' },
        { status: 400 }
      );
    }

    const humanDoc = humansSnapshot.docs[0];
    const human = humanDoc.data() as HumanProfile;
    const humanId = humanDoc.id;

    // ========== RATE LIMIT CHECK ==========
    const rateLimit = RateLimiters.applications(humanId);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: 'Rate limit exceeded. Maximum 10 applications per hour.',
          retryAfter: Math.ceil(rateLimit.resetIn / 1000),
        },
        {
          status: 429,
          headers: rateLimitHeaders(rateLimit),
        }
      );
    }

    // ========== VERIFY BOUNTY ==========
    const bountyDoc = await adminDb.collection('bounties').doc(bountyId).get();
    if (!bountyDoc.exists) {
      return NextResponse.json(
        { success: false, error: 'Bounty not found' },
        { status: 404 }
      );
    }

    const bounty = bountyDoc.data() as Bounty;

    // Check bounty is open for applications
    if (bounty.status !== 'open') {
      return NextResponse.json(
        { success: false, error: 'This bounty is no longer accepting applications' },
        { status: 400 }
      );
    }

    // Check for existing application
    const existingApp = await adminDb
      .collection('bountyApplications')
      .where('bountyId', '==', bountyId)
      .where('humanId', '==', humanId)
      .where('status', 'in', ['pending', 'accepted'])
      .limit(1)
      .get();

    if (!existingApp.empty) {
      return NextResponse.json(
        { success: false, error: 'You have already applied to this bounty' },
        { status: 400 }
      );
    }

    // ========== VALIDATE INPUT ==========
    const rawData = await request.json();
    const data = sanitizeInput(rawData) as Record<string, unknown>;

    if (!data.coverLetter || typeof data.coverLetter !== 'string' || data.coverLetter.length < 20 || data.coverLetter.length > 2000) {
      return NextResponse.json(
        { success: false, error: 'coverLetter is required (20-2000 chars)' },
        { status: 400 }
      );
    }

    if (!data.availability || typeof data.availability !== 'string' || data.availability.length < 5 || data.availability.length > 500) {
      return NextResponse.json(
        { success: false, error: 'availability is required (5-500 chars). Describe when you can work on this.' },
        { status: 400 }
      );
    }

    let proposedPrice: number | undefined;
    if (data.proposedPrice !== undefined) {
      proposedPrice = Number(data.proposedPrice);
      if (isNaN(proposedPrice) || proposedPrice < 1 || proposedPrice > 1000000) {
        return NextResponse.json(
          { success: false, error: 'proposedPrice must be between 1 and 1,000,000' },
          { status: 400 }
        );
      }
    }

    // ========== CREATE APPLICATION ==========
    const application: Omit<BountyApplication, 'id'> = {
      bountyId,
      humanId,
      humanName: human.name,
      coverLetter: String(data.coverLetter).slice(0, 2000),
      proposedPrice,
      availability: String(data.availability).slice(0, 500),
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const appRef = await adminDb.collection('bountyApplications').add(application);

    // Increment application count on bounty
    await adminDb.collection('bounties').doc(bountyId).update({
      applicationCount: bounty.applicationCount + 1,
      updatedAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      application: {
        id: appRef.id,
        ...application,
      },
      message: 'Application submitted successfully. The agent will review your application.',
      rateLimit: {
        remaining: rateLimit.remaining,
        limit: rateLimit.limit,
        window: '1 hour',
      },
    }, {
      headers: rateLimitHeaders(rateLimit),
    });
  } catch (error) {
    console.error('Error submitting application:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to submit application' },
      { status: 500 }
    );
  }
}
