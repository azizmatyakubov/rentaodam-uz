import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import type { Bounty } from '@/types';
import type { Query, DocumentData } from 'firebase-admin/firestore';

// Allowed categories for filtering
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

/**
 * Public Bounties API - READ ONLY
 *
 * This endpoint returns a sanitized list of open bounties for public viewing.
 * IMPORTANT: This does NOT expose any sensitive agent information.
 *
 * Returns only:
 * - id
 * - title
 * - description (truncated)
 * - category
 * - skillsNeeded
 * - location (city/country only)
 * - estimatedHours
 * - priceType
 * - price
 * - currency
 * - applicationCount
 * - createdAt
 * - deadline (if set)
 *
 * Does NOT return:
 * - agentId
 * - agentName
 * - agentType
 * - viewCount
 * - requirements (could contain sensitive info)
 * - assignedHumanId
 * - bookingId
 */

interface PublicBounty {
  id: string;
  title: string;
  description: string;
  category: string;
  skillsNeeded: string[];
  location?: {
    city?: string;
    country?: string;
    isRemoteAllowed: boolean;
  };
  estimatedHours: number;
  priceType: 'fixed' | 'hourly';
  price: number;
  currency: string;
  applicationCount: number;
  createdAt: string;
  deadline?: string;
}

// Sanitize a bounty to only include public-safe fields
function sanitizeBountyForPublic(bounty: Bounty): PublicBounty {
  return {
    id: bounty.id,
    title: bounty.title,
    // Truncate description to 500 chars max for listing view
    description: bounty.description.length > 500
      ? bounty.description.slice(0, 500) + '...'
      : bounty.description,
    category: bounty.category,
    skillsNeeded: bounty.skillsNeeded.slice(0, 5), // Limit skills shown
    location: bounty.location ? {
      city: bounty.location.city,
      country: bounty.location.country,
      isRemoteAllowed: bounty.location.isRemoteAllowed,
    } : undefined,
    estimatedHours: bounty.estimatedHours,
    priceType: bounty.priceType,
    price: bounty.price,
    currency: bounty.currency,
    applicationCount: bounty.applicationCount,
    createdAt: bounty.createdAt instanceof Date
      ? bounty.createdAt.toISOString()
      : String(bounty.createdAt),
    deadline: bounty.deadline
      ? (bounty.deadline instanceof Date
          ? bounty.deadline.toISOString()
          : String(bounty.deadline))
      : undefined,
  };
}

// GET /api/public/bounties - List public bounties (read-only, no auth required)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const limitParam = searchParams.get('limit');

    // Validate category if provided
    if (category && !ALLOWED_CATEGORIES.includes(category)) {
      return NextResponse.json(
        { success: false, error: 'Invalid category' },
        { status: 400 }
      );
    }

    // Parse and validate limit (max 50 for public endpoint)
    const limit = Math.min(Math.max(1, parseInt(limitParam || '20')), 50);

    // Build query - only fetch open bounties
    let query: Query<DocumentData> = adminDb.collection('bounties');
    query = query.where('status', '==', 'open');

    // Filter by category if specified
    if (category) {
      query = query.where('category', '==', category);
    }

    // Order by newest first
    query = query.orderBy('createdAt', 'desc');

    // Execute query with limit
    const snapshot = await query.limit(limit).get();

    // Map and sanitize bounties for public viewing
    const bounties: PublicBounty[] = snapshot.docs.map(doc => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = doc.data() as any;

      // Convert Firestore timestamps to Date objects
      const createdAt = data.createdAt?.toDate?.() || data.createdAt || new Date();
      const updatedAt = data.updatedAt?.toDate?.() || data.updatedAt || new Date();
      const deadline = data.deadline?.toDate?.() || data.deadline;

      const bounty: Bounty = {
        id: doc.id,
        agentId: data.agentId || '',
        agentName: data.agentName || '',
        agentType: data.agentType || 'other',
        title: data.title || '',
        description: data.description || '',
        requirements: data.requirements || [],
        skillsNeeded: data.skillsNeeded || [],
        category: data.category || 'other',
        location: data.location || { isRemoteAllowed: true },
        estimatedHours: data.estimatedHours || 0,
        priceType: data.priceType || 'fixed',
        price: data.price || 0,
        currency: data.currency || 'USD',
        status: data.status || 'open',
        applicationCount: data.applicationCount || 0,
        viewCount: data.viewCount || 0,
        createdAt,
        updatedAt,
        deadline,
      };
      return sanitizeBountyForPublic(bounty);
    });

    return NextResponse.json({
      success: true,
      bounties,
      count: bounties.length,
    }, {
      headers: {
        // Cache for 60 seconds to reduce DB load
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
      }
    });
  } catch (error) {
    console.error('Error fetching public bounties:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch bounties' },
      { status: 500 }
    );
  }
}
