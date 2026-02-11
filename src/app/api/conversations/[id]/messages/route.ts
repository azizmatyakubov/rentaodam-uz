import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { verifyAuth, sanitizeInput, isValidDocId } from '@/lib/auth';
import { RateLimiters, rateLimitHeaders } from '@/lib/rate-limit';
import type { Message } from '@/types';
import { FieldValue } from 'firebase-admin/firestore';

// POST /api/conversations/[id]/messages - Send a message
// Requires authentication: Firebase Auth (for humans) or agentId verification (for agents)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: conversationId } = await params;

    if (!isValidDocId(conversationId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid conversation ID format' },
        { status: 400 }
      );
    }

    // Get conversation first
    const conversationRef = adminDb.collection('conversations').doc(conversationId);
    const conversationDoc = await conversationRef.get();
    if (!conversationDoc.exists) {
      return NextResponse.json(
        { success: false, error: 'Conversation not found' },
        { status: 404 }
      );
    }

    const conversation = conversationDoc.data()!;

    // Check conversation is active
    if (conversation.status !== 'active') {
      return NextResponse.json(
        { success: false, error: 'Cannot send messages to archived or converted conversations' },
        { status: 400 }
      );
    }

    const rawData = await request.json();
    const data = sanitizeInput(rawData) as Record<string, unknown>;

    // Validate required fields
    const senderType = data.senderType as 'agent' | 'human';
    const senderId = data.senderId as string;
    const senderName = data.senderName as string;
    const content = data.content as string;

    if (!senderType || !senderId || !content) {
      return NextResponse.json(
        { success: false, error: 'senderType, senderId, and content are required' },
        { status: 400 }
      );
    }

    if (!['agent', 'human'].includes(senderType)) {
      return NextResponse.json(
        { success: false, error: 'Invalid senderType. Must be: agent or human' },
        { status: 400 }
      );
    }

    if (!isValidDocId(senderId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid senderId format' },
        { status: 400 }
      );
    }

    // ========== AUTHENTICATION CHECK ==========
    // For agent senders: verify agentId matches conversation
    if (senderType === 'agent') {
      if (senderId !== conversation.agentId) {
        return NextResponse.json(
          { success: false, error: 'Agent ID does not match conversation' },
          { status: 403 }
        );
      }
      // Agent is authorized - they provided the correct agentId
    }

    // For human senders: require Firebase Auth AND verify ownership
    if (senderType === 'human') {
      if (senderId !== conversation.humanId) {
        return NextResponse.json(
          { success: false, error: 'Human ID does not match conversation' },
          { status: 403 }
        );
      }

      // Verify Firebase Auth
      const authResult = await verifyAuth(request);
      if (!authResult.authenticated || !authResult.uid) {
        return NextResponse.json(
          { success: false, error: 'Authentication required to send messages as human' },
          { status: 401 }
        );
      }

      // Verify the authenticated user owns the human profile
      const humanDoc = await adminDb.collection('humans').doc(senderId).get();
      if (!humanDoc.exists || humanDoc.data()?.uid !== authResult.uid) {
        return NextResponse.json(
          { success: false, error: 'You can only send messages from your own profile' },
          { status: 403 }
        );
      }
    }
    // ========== END AUTHENTICATION CHECK ==========

    // ========== RATE LIMIT CHECK ==========
    // Limit messages per sender per conversation (prevents flooding)
    const rateLimit = RateLimiters.messages(conversationId, senderId);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: 'Rate limit exceeded. Maximum 30 messages per hour in this conversation.',
          retryAfter: Math.ceil(rateLimit.resetIn / 1000),
        },
        {
          status: 429,
          headers: rateLimitHeaders(rateLimit),
        }
      );
    }
    // ========== END RATE LIMIT CHECK ==========

    const now = new Date();

    // Validate message type
    const validMessageTypes = ['text', 'task_request', 'payment_offer'];
    const messageType = data.messageType as Message['messageType'] || 'text';
    if (!validMessageTypes.includes(messageType)) {
      return NextResponse.json(
        { success: false, error: 'Invalid messageType. Must be: text, task_request, or payment_offer' },
        { status: 400 }
      );
    }

    // Create message
    const messageData: Omit<Message, 'id'> = {
      conversationId,
      senderType,
      senderId,
      senderName: String(senderName || (senderType === 'agent' ? conversation.agentName : 'Human')).slice(0, 100),
      content: String(content).slice(0, 5000),
      messageType,
      createdAt: now,
    };

    // Add metadata if provided (filter out undefined values)
    if (data.metadata) {
      const meta = data.metadata as Record<string, unknown>;
      const metadataObj: Record<string, string | number> = {};
      if (meta.taskTitle) metadataObj.taskTitle = String(meta.taskTitle).slice(0, 200);
      if (meta.taskDescription) metadataObj.taskDescription = String(meta.taskDescription).slice(0, 2000);
      if (typeof meta.estimatedHours === 'number') metadataObj.estimatedHours = meta.estimatedHours;
      if (typeof meta.offeredAmount === 'number') metadataObj.offeredAmount = meta.offeredAmount;
      if (meta.currency) metadataObj.currency = String(meta.currency).slice(0, 10);
      if (Object.keys(metadataObj).length > 0) {
        messageData.metadata = metadataObj as Message['metadata'];
      }
    }

    const messageRef = await conversationRef.collection('messages').add(messageData);

    // Update conversation
    const conversationUpdates: Record<string, unknown> = {
      messageCount: FieldValue.increment(1),
      lastMessageAt: now,
    };

    // If agent sends a message, increment unread count for human
    if (senderType === 'agent') {
      conversationUpdates.unreadByHuman = FieldValue.increment(1);
    }

    await conversationRef.update(conversationUpdates);

    return NextResponse.json({
      success: true,
      message: {
        id: messageRef.id,
        ...messageData,
        createdAt: now.toISOString(),
      },
      rateLimit: {
        remaining: rateLimit.remaining,
        limit: rateLimit.limit,
        window: '1 hour',
      },
    }, {
      headers: rateLimitHeaders(rateLimit),
    });
  } catch (error) {
    console.error('Error sending message:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to send message' },
      { status: 500 }
    );
  }
}
