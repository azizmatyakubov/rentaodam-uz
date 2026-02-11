import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { verifyAuth, sanitizeInput, isValidDocId } from '@/lib/auth';

/**
 * Helper to verify if user is a participant in the conversation
 * Returns true if user is the human owner OR if the provided agentId matches
 */
async function verifyConversationAccess(
  conversationData: FirebaseFirestore.DocumentData,
  authUid: string | null,
  providedAgentId: string | null
): Promise<boolean> {
  // Check if authenticated user owns the human profile
  if (authUid) {
    const humanDoc = await adminDb.collection('humans').doc(conversationData.humanId).get();
    if (humanDoc.exists && humanDoc.data()?.uid === authUid) {
      return true;
    }
  }

  // Check if provided agentId matches the conversation's agent
  if (providedAgentId && providedAgentId === conversationData.agentId) {
    return true;
  }

  return false;
}

// GET /api/conversations/[id] - Get conversation with messages
// Requires authentication: Firebase Auth (human) or agentId query param (AI agent)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const agentIdParam = searchParams.get('agentId');

    if (!isValidDocId(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid conversation ID format' },
        { status: 400 }
      );
    }

    // Get conversation
    const conversationDoc = await adminDb.collection('conversations').doc(id).get();
    if (!conversationDoc.exists) {
      return NextResponse.json(
        { success: false, error: 'Conversation not found' },
        { status: 404 }
      );
    }

    const conversationData = conversationDoc.data()!;

    // ========== AUTHENTICATION CHECK ==========
    const authResult = await verifyAuth(request);
    const isAuthorized = await verifyConversationAccess(
      conversationData,
      authResult.uid,
      agentIdParam
    );

    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: You must be a participant in this conversation' },
        { status: 403 }
      );
    }
    // ========== END AUTHENTICATION CHECK ==========

    // Get messages (ordered by creation time)
    const messagesSnapshot = await adminDb
      .collection('conversations')
      .doc(id)
      .collection('messages')
      .orderBy('createdAt', 'asc')
      .limit(100)
      .get();

    const messages = messagesSnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        readAt: data.readAt?.toDate?.()?.toISOString() || data.readAt,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt,
      };
    });

    return NextResponse.json({
      success: true,
      conversation: {
        id: conversationDoc.id,
        ...conversationData,
        lastMessageAt: conversationData.lastMessageAt?.toDate?.()?.toISOString() || conversationData.lastMessageAt,
        createdAt: conversationData.createdAt?.toDate?.()?.toISOString() || conversationData.createdAt,
      },
      messages,
    });
  } catch (error) {
    console.error('Error getting conversation:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to get conversation' },
      { status: 500 }
    );
  }
}

// PATCH /api/conversations/[id] - Update conversation (archive, mark read, convert to booking)
// Requires authentication: Firebase Auth (human) or agentId in body (AI agent)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!isValidDocId(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid conversation ID format' },
        { status: 400 }
      );
    }

    // Get conversation first
    const conversationRef = adminDb.collection('conversations').doc(id);
    const conversationDoc = await conversationRef.get();
    if (!conversationDoc.exists) {
      return NextResponse.json(
        { success: false, error: 'Conversation not found' },
        { status: 404 }
      );
    }

    const rawData = await request.json();
    const data = sanitizeInput(rawData) as Record<string, unknown>;

    const conversationData = conversationDoc.data()!;

    // ========== AUTHENTICATION CHECK ==========
    const authResult = await verifyAuth(request);
    const providedAgentId = data.agentId ? String(data.agentId) : null;
    const isAuthorized = await verifyConversationAccess(
      conversationData,
      authResult.uid,
      providedAgentId
    );

    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: You must be a participant in this conversation' },
        { status: 403 }
      );
    }
    // ========== END AUTHENTICATION CHECK ==========

    const updates: Record<string, unknown> = {};

    // Update status
    if (data.status) {
      const validStatuses = ['active', 'archived', 'converted'];
      if (!validStatuses.includes(data.status as string)) {
        return NextResponse.json(
          { success: false, error: 'Invalid status. Must be: active, archived, or converted' },
          { status: 400 }
        );
      }
      updates.status = data.status;
    }

    // Link to booking (when converting)
    if (data.bookingId) {
      if (!isValidDocId(data.bookingId as string)) {
        return NextResponse.json(
          { success: false, error: 'Invalid bookingId format' },
          { status: 400 }
        );
      }
      updates.bookingId = data.bookingId;
      updates.status = 'converted';
    }

    // Mark as read by human
    if (data.markReadByHuman === true) {
      updates.unreadByHuman = 0;

      // Also mark all messages as read
      const messagesSnapshot = await conversationRef
        .collection('messages')
        .where('readAt', '==', null)
        .get();

      const batch = adminDb.batch();
      const now = new Date();
      messagesSnapshot.docs.forEach(doc => {
        batch.update(doc.ref, { readAt: now });
      });
      await batch.commit();
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { success: false, error: 'No valid updates provided' },
        { status: 400 }
      );
    }

    await conversationRef.update(updates);

    // Return updated conversation
    const updatedDoc = await conversationRef.get();
    const updatedData = updatedDoc.data()!;

    return NextResponse.json({
      success: true,
      conversation: {
        id: updatedDoc.id,
        ...updatedData,
        lastMessageAt: updatedData.lastMessageAt?.toDate?.()?.toISOString() || updatedData.lastMessageAt,
        createdAt: updatedData.createdAt?.toDate?.()?.toISOString() || updatedData.createdAt,
      },
      message: 'Conversation updated successfully',
    });
  } catch (error) {
    console.error('Error updating conversation:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update conversation' },
      { status: 500 }
    );
  }
}
