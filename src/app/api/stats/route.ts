import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';
import { RateLimiters } from '@/lib/rate-limit';

// GET /api/stats - Get public stats (site visits, agents connected, humans available)
// Also increments site visit counter when called from homepage
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const incrementVisit = searchParams.get('visit') === 'true';

    // Reference to the stats document
    const statsRef = adminDb.collection('stats').doc('public');

    // Get or create stats document and optionally increment visits
    if (incrementVisit) {
      // Rate limit visit counting to prevent manipulation
      const forwarded = request.headers.get('x-forwarded-for');
      const ip = forwarded ? forwarded.split(',')[0].trim() : 'unknown';
      const rateLimit = RateLimiters.statsVisit(ip);

      // Only increment if rate limit allows (silently skip if exceeded)
      if (rateLimit.allowed) {
        await statsRef.set(
          { siteVisits: FieldValue.increment(1), lastUpdated: new Date() },
          { merge: true }
        );
      }
    }

    // Fetch current stats
    const statsDoc = await statsRef.get();
    const statsData = statsDoc.exists ? statsDoc.data() : { siteVisits: 0 };

    // Count humans with profiles (available or not)
    const humansSnapshot = await adminDb.collection('humans').count().get();
    const humansCount = humansSnapshot.data().count;

    // Count unique agents that have made bookings
    const bookingsSnapshot = await adminDb.collection('bookings').get();
    const uniqueAgentIds = new Set<string>();
    bookingsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      if (data.agentId) {
        uniqueAgentIds.add(data.agentId);
      }
    });
    const agentsCount = uniqueAgentIds.size;

    return NextResponse.json({
      success: true,
      stats: {
        siteVisits: statsData?.siteVisits || 0,
        agentsConnected: agentsCount,
        humansAvailable: humansCount,
      },
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}
