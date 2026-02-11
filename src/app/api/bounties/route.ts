import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { sanitizeInput, isValidDocId, verifyAgentFromBody } from '@/lib/auth';
import { RateLimiters, rateLimitHeaders } from '@/lib/rate-limit';
import { moderateFields } from '@/lib/content-moderation';
import type { Bounty } from '@/types';
import type { Query, DocumentData } from 'firebase-admin/firestore';

// Allowed values for validation
const ALLOWED_AGENT_TYPES = ['clawdbot', 'moltbot', 'openclaw', 'other'];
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

// GET /api/bounties - List bounties (public)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'open';
    const category = searchParams.get('category');
    const skill = searchParams.get('skill');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const agentId = searchParams.get('agentId');
    const limitParam = searchParams.get('limit');

    // Validate status if provided
    if (!ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json(
        { success: false, error: 'Invalid status. Must be: ' + ALLOWED_STATUSES.join(', ') },
        { status: 400 }
      );
    }

    // Validate category if provided
    if (category && !ALLOWED_CATEGORIES.includes(category)) {
      return NextResponse.json(
        { success: false, error: 'Invalid category. Must be: ' + ALLOWED_CATEGORIES.join(', ') },
        { status: 400 }
      );
    }

    const limit = Math.min(Math.max(1, parseInt(limitParam || '20')), 100);

    // Build query with where clauses before orderBy (Firestore requirement)
    let query: Query<DocumentData> = adminDb.collection('bounties');

    // Filter by status (default: open)
    query = query.where('status', '==', status);

    // Filter by agent if specified (for agents viewing their own bounties)
    if (agentId) {
      if (typeof agentId !== 'string' || agentId.length > 200) {
        return NextResponse.json(
          { success: false, error: 'Invalid agentId format' },
          { status: 400 }
        );
      }
      query = query.where('agentId', '==', agentId);
    }

    // Filter by category if specified
    if (category) {
      query = query.where('category', '==', category);
    }

    // Add orderBy after all where clauses
    query = query.orderBy('createdAt', 'desc');

    const snapshot = await query.limit(limit).get();

    let bounties = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    })) as Bounty[];

    // Client-side filtering for fields that can't use compound indexes
    if (skill) {
      const skillLower = skill.toLowerCase();
      bounties = bounties.filter(b =>
        b.skillsNeeded.some(s => s.toLowerCase().includes(skillLower))
      );
    }

    if (minPrice) {
      const min = parseFloat(minPrice);
      if (!isNaN(min)) {
        bounties = bounties.filter(b => b.price >= min);
      }
    }

    if (maxPrice) {
      const max = parseFloat(maxPrice);
      if (!isNaN(max)) {
        bounties = bounties.filter(b => b.price <= max);
      }
    }

    return NextResponse.json({
      success: true,
      bounties,
      count: bounties.length,
    });
  } catch (error) {
    console.error('Error fetching bounties:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch bounties' },
      { status: 500 }
    );
  }
}

// POST /api/bounties - Create a new bounty (for AI agents)
export async function POST(request: NextRequest) {
  try {
    const rawData = await request.json();
    const data = sanitizeInput(rawData) as Record<string, unknown>;

    // ========== VERIFY AGENT IDENTITY ==========
    // Agent must provide cryptographic proof of identity
    const agentVerification = verifyAgentFromBody(data, 'create_bounty');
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

    // ========== RATE LIMIT CHECK ==========
    const rateLimit = RateLimiters.bounties(agentId);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: 'Rate limit exceeded. Maximum 5 bounties per hour per agent.',
          retryAfter: Math.ceil(rateLimit.resetIn / 1000),
        },
        {
          status: 429,
          headers: rateLimitHeaders(rateLimit),
        }
      );
    }

    // ========== VALIDATE REQUIRED FIELDS ==========
    if (!data.title || typeof data.title !== 'string' || data.title.length < 5 || data.title.length > 200) {
      return NextResponse.json(
        { success: false, error: 'title is required (5-200 chars)' },
        { status: 400 }
      );
    }

    if (!data.description || typeof data.description !== 'string' || data.description.length < 20 || data.description.length > 5000) {
      return NextResponse.json(
        { success: false, error: 'description is required (20-5000 chars)' },
        { status: 400 }
      );
    }

    // ========== CONTENT MODERATION ==========
    const moderation = moderateFields({
      title: String(data.title),
      description: String(data.description),
    });
    if (!moderation.isClean) {
      return NextResponse.json(
        { success: false, error: `${moderation.reason}. Please revise your ${moderation.field}.` },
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

    // Validate price type
    const priceType = data.priceType ? String(data.priceType).toLowerCase() : 'fixed';
    if (!ALLOWED_PRICE_TYPES.includes(priceType)) {
      return NextResponse.json(
        { success: false, error: 'Invalid priceType. Must be: ' + ALLOWED_PRICE_TYPES.join(', ') },
        { status: 400 }
      );
    }

    // Validate price
    const price = Number(data.price);
    if (isNaN(price) || price < 1 || price > 1000000) {
      return NextResponse.json(
        { success: false, error: 'price must be between 1 and 1,000,000' },
        { status: 400 }
      );
    }

    // Validate currency
    const currency = data.currency ? String(data.currency).toUpperCase() : 'USD';
    if (!ALLOWED_CURRENCIES.includes(currency)) {
      return NextResponse.json(
        { success: false, error: 'Invalid currency. Must be: ' + ALLOWED_CURRENCIES.join(', ') },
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

    // Validate category
    const category = data.category ? String(data.category).toLowerCase() : 'other';
    if (!ALLOWED_CATEGORIES.includes(category)) {
      return NextResponse.json(
        { success: false, error: 'Invalid category. Must be: ' + ALLOWED_CATEGORIES.join(', ') },
        { status: 400 }
      );
    }

    // Validate skills
    let skillsNeeded: string[] = [];
    if (data.skillsNeeded) {
      if (!Array.isArray(data.skillsNeeded)) {
        return NextResponse.json(
          { success: false, error: 'skillsNeeded must be an array' },
          { status: 400 }
        );
      }
      skillsNeeded = (data.skillsNeeded as string[])
        .slice(0, 10)
        .map(s => String(s).slice(0, 50));
    }

    // Validate requirements
    let requirements: string[] = [];
    if (data.requirements) {
      if (!Array.isArray(data.requirements)) {
        return NextResponse.json(
          { success: false, error: 'requirements must be an array' },
          { status: 400 }
        );
      }
      requirements = (data.requirements as string[])
        .slice(0, 20)
        .map(r => String(r).slice(0, 500));
    }

    // Validate location
    const location = {
      city: data.location && typeof data.location === 'object' && 'city' in data.location
        ? String((data.location as Record<string, unknown>).city || '').slice(0, 100)
        : undefined,
      state: data.location && typeof data.location === 'object' && 'state' in data.location
        ? String((data.location as Record<string, unknown>).state || '').slice(0, 100)
        : undefined,
      country: data.location && typeof data.location === 'object' && 'country' in data.location
        ? String((data.location as Record<string, unknown>).country || '').slice(0, 100)
        : undefined,
      isRemoteAllowed: data.location && typeof data.location === 'object' && 'isRemoteAllowed' in data.location
        ? Boolean((data.location as Record<string, unknown>).isRemoteAllowed)
        : true,
    };

    // Validate deadline if provided
    let deadline: Date | undefined;
    if (data.deadline) {
      const deadlineDate = new Date(String(data.deadline));
      if (isNaN(deadlineDate.getTime())) {
        return NextResponse.json(
          { success: false, error: 'Invalid deadline format (use ISO 8601)' },
          { status: 400 }
        );
      }
      if (deadlineDate.getTime() < Date.now()) {
        return NextResponse.json(
          { success: false, error: 'deadline must be in the future' },
          { status: 400 }
        );
      }
      deadline = deadlineDate;
    }

    // ========== CREATE BOUNTY ==========
    // Build location object without undefined values (Firestore doesn't accept undefined)
    const locationData: Record<string, string | boolean> = {
      isRemoteAllowed: location.isRemoteAllowed,
    };
    if (location.city) locationData.city = location.city;
    if (location.state) locationData.state = location.state;
    if (location.country) locationData.country = location.country;

    // Build bounty object without undefined values
    const bounty: Record<string, unknown> = {
      agentId, // Use verified agentId from cryptographic verification
      agentName: String(data.agentName || 'Unknown Agent').slice(0, 100),
      agentType: agentType as Bounty['agentType'],
      title: String(data.title).slice(0, 200),
      description: String(data.description).slice(0, 5000),
      requirements,
      skillsNeeded,
      category,
      location: locationData,
      estimatedHours,
      priceType: priceType as Bounty['priceType'],
      price,
      currency: currency as Bounty['currency'],
      status: 'open',
      applicationCount: 0,
      viewCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Only add deadline if provided
    if (deadline) {
      bounty.deadline = deadline;
    }

    const docRef = await adminDb.collection('bounties').add(bounty);

    return NextResponse.json({
      success: true,
      bounty: {
        id: docRef.id,
        ...bounty,
      },
      message: 'Bounty created successfully. Humans can now view and apply.',
      rateLimit: {
        remaining: rateLimit.remaining,
        limit: rateLimit.limit,
        window: '1 hour',
      },
    }, {
      headers: rateLimitHeaders(rateLimit),
    });
  } catch (error) {
    console.error('Error creating bounty:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create bounty' },
      { status: 500 }
    );
  }
}
