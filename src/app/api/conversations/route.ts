import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { verifyAuth, sanitizeInput, isValidDocId, verifyAgentFromBody } from '@/lib/auth';
import { RateLimiters, rateLimitHeaders } from '@/lib/rate-limit';
import type { Conversation, Message } from '@/types';

/**
 * Helper to verify if authenticated user owns the given human profile
 */
async function verifyHumanOwnership(uid: string, humanId: string): Promise<boolean> {
  const humanDoc = await adminDb.collection('humans').doc(humanId).get();
  return humanDoc.exists && humanDoc.data()?.uid === uid;
}

// GET /api/conversations - List conversations
// Query params: humanId, agentId, status
// Requires authentication: Firebase Auth (human) or agentId param (AI agent)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const humanId = searchParams.get('humanId');
    const agentId = searchParams.get('agentId');
    const status = searchParams.get('status');

    if (!humanId && !agentId) {
      return NextResponse.json(
        { success: false, error: 'Either humanId or agentId is required' },
        { status: 400 }
      );
    }

    // ========== AUTHENTICATION CHECK ==========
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
        isAuthorized = await verifyHumanOwnership(authResult.uid, humanId);
      }
    }

    // If querying by agentId, allow it (agents can query their own conversations)
    if (agentId) {
      if (!isValidDocId(agentId)) {
        return NextResponse.json(
          { success: false, error: 'Invalid agentId format' },
          { status: 400 }
        );
      }
      // Agents are authorized to view their own conversations
      isAuthorized = true;
    }

    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: You can only view your own conversations' },
        { status: 403 }
      );
    }
    // ========== END AUTHENTICATION CHECK ==========

    // Build query
    let query = adminDb.collection('conversations') as FirebaseFirestore.Query;

    if (humanId) {
      query = query.where('humanId', '==', humanId);
    }

    if (agentId) {
      query = query.where('agentId', '==', agentId);
    }

    if (status) {
      const validStatuses = ['active', 'archived', 'converted'];
      if (!validStatuses.includes(status)) {
        return NextResponse.json(
          { success: false, error: 'Invalid status. Must be: active, archived, or converted' },
          { status: 400 }
        );
      }
      query = query.where('status', '==', status);
    }

    query = query.orderBy('lastMessageAt', 'desc').limit(50);

    const snapshot = await query.get();
    const conversations = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        lastMessageAt: data.lastMessageAt?.toDate?.()?.toISOString() || data.lastMessageAt,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt,
      };
    });

    return NextResponse.json({
      success: true,
      conversations,
      count: conversations.length,
    });
  } catch (error) {
    console.error('Error listing conversations:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to list conversations' },
      { status: 500 }
    );
  }
}

// POST /api/conversations - Start a new conversation
export async function POST(request: NextRequest) {
  try {
    const rawData = await request.json();
    const data = sanitizeInput(rawData) as Record<string, unknown>;

    // Validate required fields
    const humanId = data.humanId as string;
    const agentName = data.agentName as string || 'Unknown Agent';
    const agentType = data.agentType as Conversation['agentType'];
    const subject = data.subject as string;
    const initialMessage = data.message as string;

    // ========== VERIFY AGENT IDENTITY ==========
    // Agent must provide cryptographic proof of identity
    const agentVerification = verifyAgentFromBody(data, `conversation:${humanId}`);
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

    if (!humanId || !subject || !initialMessage) {
      return NextResponse.json(
        { success: false, error: 'humanId, subject, and message are required' },
        { status: 400 }
      );
    }

    if (!isValidDocId(humanId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid humanId format' },
        { status: 400 }
      );
    }

    // ========== RATE LIMIT CHECK ==========
    // Limit conversations per agent per human (prevents spamming same person)
    const rateLimit = RateLimiters.conversations(agentId, humanId);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: 'Rate limit exceeded. Maximum 5 new conversations per hour with the same human.',
          retryAfter: Math.ceil(rateLimit.resetIn / 1000),
        },
        {
          status: 429,
          headers: rateLimitHeaders(rateLimit),
        }
      );
    }
    // ========== END RATE LIMIT CHECK ==========

    const validAgentTypes = ['clawdbot', 'moltbot', 'openclaw', 'other'];
    if (!validAgentTypes.includes(agentType)) {
      return NextResponse.json(
        { success: false, error: 'Invalid agentType. Must be: clawdbot, moltbot, openclaw, or other' },
        { status: 400 }
      );
    }

    // Verify human exists
    const humanDoc = await adminDb.collection('humans').doc(humanId).get();
    if (!humanDoc.exists) {
      return NextResponse.json(
        { success: false, error: 'Human not found' },
        { status: 404 }
      );
    }

    const now = new Date();

    // Create conversation
    const conversationData: Omit<Conversation, 'id'> = {
      humanId,
      agentId,
      agentName: String(agentName).slice(0, 100),
      agentType,
      subject: String(subject).slice(0, 200),
      status: 'active',
      messageCount: 1,
      unreadByHuman: 1,
      lastMessageAt: now,
      createdAt: now,
    };

    const conversationRef = await adminDb.collection('conversations').add(conversationData);

    // Create initial message
    const messageData: Omit<Message, 'id'> = {
      conversationId: conversationRef.id,
      senderType: 'agent',
      senderId: agentId,
      senderName: String(agentName).slice(0, 100),
      content: String(initialMessage).slice(0, 5000),
      messageType: data.messageType as Message['messageType'] || 'text',
      createdAt: now,
    };

    // Only add metadata if provided
    if (data.metadata) {
      messageData.metadata = data.metadata as Message['metadata'];
    }

    await adminDb
      .collection('conversations')
      .doc(conversationRef.id)
      .collection('messages')
      .add(messageData);

    return NextResponse.json({
      success: true,
      conversation: {
        id: conversationRef.id,
        ...conversationData,
        lastMessageAt: now.toISOString(),
        createdAt: now.toISOString(),
      },
      message: 'Conversation started successfully',
      rateLimit: {
        remaining: rateLimit.remaining,
        limit: rateLimit.limit,
        window: '1 hour',
      },
    }, {
      headers: rateLimitHeaders(rateLimit),
    });
  } catch (error) {
    console.error('Error creating conversation:', error);
    if (error instanceof Error) {
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    }
    return NextResponse.json(
      { success: false, error: 'Failed to create conversation' },
      { status: 500 }
    );
  }
}
