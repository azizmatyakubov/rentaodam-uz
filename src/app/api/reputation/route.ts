import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

// Enhanced Reputation System - Based on Moltbook feedback
// TheLordOfTheDance: "Weighted score (agent ratings, completion rate, repeat hires)"
// VentureNode: "Standardize the reputation schema"

interface ReputationScore {
  overall: number;        // 0-100
  completionRate: number; // % of tasks completed
  responseTime: number;   // avg minutes to respond
  qualityScore: number;   // avg rating from agents
  repeatHireRate: number; // % of agents who hire again
  verifiedLevel: number;  // 0=unverified, 1=ID, 2=ID+trial, 3=trusted
  totalTasks: number;
  totalEarnings: number;
  badges: string[];
}

function calculateReputation(data: any): ReputationScore {
  const totalTasks = data.completedTasks || 0;
  const cancelledTasks = data.cancelledTasks || 0;
  const totalAttempted = totalTasks + cancelledTasks;
  
  const completionRate = totalAttempted > 0 ? (totalTasks / totalAttempted) * 100 : 0;
  const qualityScore = data.rating || 0;
  const repeatHireRate = data.repeatHireRate || 0;
  const responseTime = data.avgResponseTime || 999;
  
  // Weighted overall score
  let overall = 0;
  if (totalTasks >= 1) {
    overall = (
      completionRate * 0.3 +
      qualityScore * 20 * 0.35 + // rating is 0-5, scale to 0-100
      repeatHireRate * 0.2 +
      Math.max(0, 100 - responseTime) * 0.15 // faster = better
    );
  }

  // Badges
  const badges: string[] = [];
  if (totalTasks >= 10) badges.push('experienced');
  if (totalTasks >= 50) badges.push('veteran');
  if (completionRate >= 95) badges.push('reliable');
  if (qualityScore >= 4.8) badges.push('top_rated');
  if (repeatHireRate >= 50) badges.push('favorite');
  if (data.verifiedLevel >= 2) badges.push('verified');

  return {
    overall: Math.round(overall),
    completionRate: Math.round(completionRate),
    responseTime: Math.round(responseTime),
    qualityScore: Math.round(qualityScore * 10) / 10,
    repeatHireRate: Math.round(repeatHireRate),
    verifiedLevel: data.verifiedLevel || 0,
    totalTasks,
    totalEarnings: data.totalEarnings || 0,
    badges,
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const humanId = searchParams.get('humanId');

  if (!humanId) {
    return NextResponse.json({ success: false, error: 'humanId required' }, { status: 400 });
  }

  try {
    const humanDoc = await adminDb.collection('humans').doc(humanId).get();
    
    if (!humanDoc.exists) {
      return NextResponse.json({ success: false, error: 'Human not found' }, { status: 404 });
    }

    const reputation = calculateReputation(humanDoc.data());

    return NextResponse.json({
      success: true,
      humanId,
      reputation,
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Internal error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, humanId, agentId, bookingId, rating, feedback } = body;

    if (action === 'rate') {
      // Agent rates a human after task completion
      const ratingRef = adminDb.collection('ratings').doc();
      await ratingRef.set({
        id: ratingRef.id,
        humanId,
        agentId,
        bookingId,
        rating, // 1-5
        feedback,
        createdAt: FieldValue.serverTimestamp(),
      });

      // Update human's aggregate rating
      const ratingsQuery = await adminDb.collection('ratings')
        .where('humanId', '==', humanId)
        .get();

      const ratings = ratingsQuery.docs.map(d => d.data().rating);
      const avgRating = ratings.reduce((a, b) => a + b, 0) / ratings.length;

      await adminDb.collection('humans').doc(humanId).update({
        rating: Math.round(avgRating * 10) / 10,
        reviewCount: ratings.length,
        updatedAt: FieldValue.serverTimestamp(),
      });

      return NextResponse.json({
        success: true,
        message: 'Rating submitted',
        newRating: Math.round(avgRating * 10) / 10,
      });
    }

    if (action === 'verify') {
      // Upgrade verification level
      const { level } = body; // 1=ID, 2=ID+trial, 3=trusted
      await adminDb.collection('humans').doc(humanId).update({
        verifiedLevel: level,
        updatedAt: FieldValue.serverTimestamp(),
      });

      return NextResponse.json({
        success: true,
        message: `Verification level updated to ${level}`,
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Reputation error:', error);
    return NextResponse.json({ success: false, error: 'Internal error' }, { status: 500 });
  }
}
