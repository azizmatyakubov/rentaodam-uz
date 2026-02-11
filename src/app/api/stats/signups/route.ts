import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

// GET /api/stats/signups - Get hourly signup counts for the last 48 hours
export async function GET() {
  try {
    // Get signups from last 48 hours
    const now = new Date();
    const startTime = new Date(now.getTime() - 48 * 60 * 60 * 1000); // 48 hours ago

    // Get all humans created in the last 48 hours
    const snapshot = await adminDb
      .collection('humans')
      .where('createdAt', '>=', startTime)
      .orderBy('createdAt', 'asc')
      .get();

    // Group by hour
    const signupsByHour: Record<string, number> = {};

    // Initialize all hours from 48 hours ago to now with 0
    const currentHour = new Date(startTime);
    currentHour.setMinutes(0, 0, 0);
    while (currentHour <= now) {
      const hourKey = currentHour.toISOString().slice(0, 13); // "YYYY-MM-DDTHH"
      signupsByHour[hourKey] = 0;
      currentHour.setHours(currentHour.getHours() + 1);
    }

    // Count signups per hour
    snapshot.docs.forEach(doc => {
      const data = doc.data();
      if (data.createdAt) {
        // Handle both Firestore Timestamp and Date objects
        const createdAt = data.createdAt.toDate ? data.createdAt.toDate() : new Date(data.createdAt);
        const hourKey = createdAt.toISOString().slice(0, 13);
        if (signupsByHour[hourKey] !== undefined) {
          signupsByHour[hourKey]++;
        }
      }
    });

    // Convert to array format for the chart
    const hourlySignups = Object.entries(signupsByHour)
      .map(([hour, count]) => {
        const date = new Date(hour + ':00:00Z');
        return {
          hour,
          count,
          label: date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            hour12: true,
            timeZone: 'UTC'
          })
        };
      })
      .sort((a, b) => a.hour.localeCompare(b.hour));

    // Get total signups (all time)
    const totalSnapshot = await adminDb.collection('humans').count().get();
    const totalSignups = totalSnapshot.data().count;

    return NextResponse.json({
      success: true,
      hourlySignups,
      totalSignups,
      periodHours: 48,
    });
  } catch (error) {
    console.error('Error fetching signup stats:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch signup stats' },
      { status: 500 }
    );
  }
}
