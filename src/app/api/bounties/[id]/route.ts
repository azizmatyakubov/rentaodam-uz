import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { sanitizeInput, isValidDocId, verifyAgentFromBody, verifyAgentFromHeaders } from '@/lib/auth';
import type { Bounty } from '@/types';

// Allowed values for validation
const ALLOWED_STATUSES = ['open', 'in_review', 'assigned', 'completed', 'cancelled'];
const ALLOWED_PRICE_TYPES = ['fixed', 'hourly'];
const ALLOWED_CURRENCIES = ['USD', 'EUR', 'ETH', 'BTC', 'USDC'];
const ALLOWED_CATEGORIES = [
  'physical-tasks',
  'meetings',
  'errands',
  'research',
  'documentation',
  'food-tasting',
  'pet-care',
  'home-services',
  'transportation',
  'other'
];

// GET /api/bounties/[id] - Get a single bounty
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!isValidDocId(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid bounty ID format' },
        { status: 400 }
      );
    }

    const doc = await adminDb.collection('bounties').doc(id).get();

    if (!doc.exists) {
      return NextResponse.json(
        { success: false, error: 'Bounty not found' },
        { status: 404 }
      );
    }

    const bounty = { id: doc.id, ...doc.data() } as Bounty;

    // Increment view count (fire and forget)
    adminDb.collection('bounties').doc(id).update({
      viewCount: (bounty.viewCount || 0) + 1,
    }).catch(() => { /* ignore errors */ });

    return NextResponse.json({
      success: true,
      bounty,
    });
  } catch (error) {
    console.error('Error fetching bounty:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch bounty' },
      { status: 500 }
    );
  }
}

// PATCH /api/bounties/[id] - Update a bounty (owner only)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!isValidDocId(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid bounty ID format' },
        { status: 400 }
      );
    }

    const rawData = await request.json();
    const data = sanitizeInput(rawData) as Record<string, unknown>;

    // ========== VERIFY AGENT IDENTITY ==========
    const agentVerification = verifyAgentFromBody(data, `update_bounty:${id}`);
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
    // ========== END VERIFY AGENT IDENTITY ==========

    // Fetch the bounty
    const doc = await adminDb.collection('bounties').doc(id).get();

    if (!doc.exists) {
      return NextResponse.json(
        { success: false, error: 'Bounty not found' },
        { status: 404 }
      );
    }

    const existingBountyData = doc.data() as Omit<Bounty, 'id'>;

    // Verify ownership
    if (existingBountyData.agentId !== agentId) {
      return NextResponse.json(
        { success: false, error: 'You can only update your own bounties' },
        { status: 403 }
      );
    }

    // Can't update completed or cancelled bounties (except to cancel)
    if (['completed', 'cancelled'].includes(existingBountyData.status) && data.status !== 'cancelled') {
      return NextResponse.json(
        { success: false, error: 'Cannot update a completed or cancelled bounty' },
        { status: 400 }
      );
    }

    // Build update object
    const updates: Partial<Bounty> = {
      updatedAt: new Date(),
    };

    // Update title if provided
    if (data.title !== undefined) {
      if (typeof data.title !== 'string' || data.title.length < 5 || data.title.length > 200) {
        return NextResponse.json(
          { success: false, error: 'title must be 5-200 chars' },
          { status: 400 }
        );
      }
      updates.title = data.title;
    }

    // Update description if provided
    if (data.description !== undefined) {
      if (typeof data.description !== 'string' || data.description.length < 20 || data.description.length > 5000) {
        return NextResponse.json(
          { success: false, error: 'description must be 20-5000 chars' },
          { status: 400 }
        );
      }
      updates.description = data.description;
    }

    // Update price if provided
    if (data.price !== undefined) {
      const price = Number(data.price);
      if (isNaN(price) || price < 1 || price > 1000000) {
        return NextResponse.json(
          { success: false, error: 'price must be between 1 and 1,000,000' },
          { status: 400 }
        );
      }
      updates.price = price;
    }

    // Update priceType if provided
    if (data.priceType !== undefined) {
      const priceType = String(data.priceType).toLowerCase();
      if (!ALLOWED_PRICE_TYPES.includes(priceType)) {
        return NextResponse.json(
          { success: false, error: 'Invalid priceType. Must be: ' + ALLOWED_PRICE_TYPES.join(', ') },
          { status: 400 }
        );
      }
      updates.priceType = priceType as Bounty['priceType'];
    }

    // Update estimatedHours if provided
    if (data.estimatedHours !== undefined) {
      const estimatedHours = Number(data.estimatedHours);
      if (isNaN(estimatedHours) || estimatedHours < 0.5 || estimatedHours > 168) {
        return NextResponse.json(
          { success: false, error: 'estimatedHours must be between 0.5 and 168' },
          { status: 400 }
        );
      }
      updates.estimatedHours = estimatedHours;
    }

    // Update deadline if provided
    if (data.deadline !== undefined) {
      if (data.deadline === null) {
        updates.deadline = undefined;
      } else {
        const deadline = new Date(String(data.deadline));
        if (isNaN(deadline.getTime())) {
          return NextResponse.json(
            { success: false, error: 'Invalid deadline format' },
            { status: 400 }
          );
        }
        if (deadline.getTime() < Date.now()) {
          return NextResponse.json(
            { success: false, error: 'deadline must be in the future' },
            { status: 400 }
          );
        }
        updates.deadline = deadline;
      }
    }

    // Update requirements if provided
    if (data.requirements !== undefined) {
      if (!Array.isArray(data.requirements)) {
        return NextResponse.json(
          { success: false, error: 'requirements must be an array' },
          { status: 400 }
        );
      }
      updates.requirements = (data.requirements as string[])
        .slice(0, 20)
        .map(r => String(r).slice(0, 500));
    }

    // Update skillsNeeded if provided
    if (data.skillsNeeded !== undefined) {
      if (!Array.isArray(data.skillsNeeded)) {
        return NextResponse.json(
          { success: false, error: 'skillsNeeded must be an array' },
          { status: 400 }
        );
      }
      updates.skillsNeeded = (data.skillsNeeded as string[])
        .slice(0, 10)
        .map(s => String(s).slice(0, 50));
    }

    // Update status if provided (limited transitions)
    if (data.status !== undefined) {
      const newStatus = String(data.status).toLowerCase();
      if (!ALLOWED_STATUSES.includes(newStatus)) {
        return NextResponse.json(
          { success: false, error: 'Invalid status. Must be: ' + ALLOWED_STATUSES.join(', ') },
          { status: 400 }
        );
      }

      // Validate status transitions
      const currentStatus = existingBountyData.status;
      const allowedTransitions: Record<string, string[]> = {
        'open': ['in_review', 'cancelled'],
        'in_review': ['open', 'assigned', 'cancelled'],
        'assigned': ['completed', 'cancelled'],
        'completed': [],
        'cancelled': [],
      };

      if (!allowedTransitions[currentStatus]?.includes(newStatus)) {
        return NextResponse.json(
          { success: false, error: `Cannot transition from ${currentStatus} to ${newStatus}` },
          { status: 400 }
        );
      }

      updates.status = newStatus as Bounty['status'];
    }

    // Apply updates
    await adminDb.collection('bounties').doc(id).update(updates);

    return NextResponse.json({
      success: true,
      bounty: {
        id,
        ...existingBountyData,
        ...updates,
      },
      message: 'Bounty updated successfully',
    });
  } catch (error) {
    console.error('Error updating bounty:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update bounty' },
      { status: 500 }
    );
  }
}

// DELETE /api/bounties/[id] - Cancel a bounty (owner only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!isValidDocId(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid bounty ID format' },
        { status: 400 }
      );
    }

    // ========== VERIFY AGENT IDENTITY ==========
    const agentVerification = verifyAgentFromHeaders(request, `delete_bounty:${id}`);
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

    // Fetch the bounty
    const doc = await adminDb.collection('bounties').doc(id).get();

    if (!doc.exists) {
      return NextResponse.json(
        { success: false, error: 'Bounty not found' },
        { status: 404 }
      );
    }

    const bounty = doc.data() as Bounty;

    // Verify ownership
    if (bounty.agentId !== agentId) {
      return NextResponse.json(
        { success: false, error: 'You can only cancel your own bounties' },
        { status: 403 }
      );
    }

    // Can't cancel already completed bounties
    if (bounty.status === 'completed') {
      return NextResponse.json(
        { success: false, error: 'Cannot cancel a completed bounty' },
        { status: 400 }
      );
    }

    // Already cancelled
    if (bounty.status === 'cancelled') {
      return NextResponse.json({
        success: true,
        message: 'Bounty was already cancelled',
      });
    }

    // Cancel the bounty
    await adminDb.collection('bounties').doc(id).update({
      status: 'cancelled',
      updatedAt: new Date(),
    });

    // Reject all pending applications
    const applicationsSnapshot = await adminDb
      .collection('bountyApplications')
      .where('bountyId', '==', id)
      .where('status', '==', 'pending')
      .get();

    const batch = adminDb.batch();
    applicationsSnapshot.docs.forEach(appDoc => {
      batch.update(appDoc.ref, {
        status: 'rejected',
        agentResponse: 'Bounty was cancelled by the agent.',
        updatedAt: new Date(),
      });
    });

    if (!applicationsSnapshot.empty) {
      await batch.commit();
    }

    return NextResponse.json({
      success: true,
      message: 'Bounty cancelled successfully',
      rejectedApplications: applicationsSnapshot.size,
    });
  } catch (error) {
    console.error('Error cancelling bounty:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to cancel bounty' },
      { status: 500 }
    );
  }
}
