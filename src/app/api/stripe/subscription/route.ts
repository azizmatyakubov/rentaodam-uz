import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { adminDb } from '@/lib/firebase-admin';
import { requireAuth } from '@/lib/auth';

// GET /api/stripe/subscription - Get current subscription status
export async function GET(request: NextRequest) {
  try {
    // Require authentication
    const authResult = await requireAuth(request);
    if (authResult instanceof NextResponse) {
      return authResult;
    }

    const { uid } = authResult;
    if (!uid) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user's profile
    const profileSnapshot = await adminDb
      .collection('humans')
      .where('uid', '==', uid)
      .limit(1)
      .get();

    if (profileSnapshot.empty) {
      return NextResponse.json(
        { success: false, error: 'Profile not found' },
        { status: 404 }
      );
    }

    const profile = profileSnapshot.docs[0].data();
    const subscriptionId = profile.stripeSubscriptionId;

    if (!subscriptionId || !stripe) {
      return NextResponse.json({
        success: true,
        subscription: null,
        isVerified: profile.isVerified || false,
      });
    }

    // Get subscription details from Stripe
    const subscription = await stripe.subscriptions.retrieve(subscriptionId) as unknown as {
      id: string;
      status: string;
      current_period_end: number;
      cancel_at_period_end: boolean;
    };

    return NextResponse.json({
      success: true,
      subscription: {
        id: subscription.id,
        status: subscription.status,
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        cancelAtPeriodEnd: subscription.cancel_at_period_end,
      },
      isVerified: profile.isVerified || false,
    });
  } catch (error) {
    console.error('Error fetching subscription:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch subscription' },
      { status: 500 }
    );
  }
}

// DELETE /api/stripe/subscription - Cancel subscription
export async function DELETE(request: NextRequest) {
  try {
    if (!stripe) {
      return NextResponse.json(
        { success: false, error: 'Stripe is not configured' },
        { status: 500 }
      );
    }

    // Require authentication
    const authResult = await requireAuth(request);
    if (authResult instanceof NextResponse) {
      return authResult;
    }

    const { uid } = authResult;
    if (!uid) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user's profile
    const profileSnapshot = await adminDb
      .collection('humans')
      .where('uid', '==', uid)
      .limit(1)
      .get();

    if (profileSnapshot.empty) {
      return NextResponse.json(
        { success: false, error: 'Profile not found' },
        { status: 404 }
      );
    }

    const profile = profileSnapshot.docs[0].data();
    const subscriptionId = profile.stripeSubscriptionId;

    if (!subscriptionId) {
      return NextResponse.json(
        { success: false, error: 'No active subscription' },
        { status: 400 }
      );
    }

    // Cancel at period end (user keeps verification until subscription expires)
    await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: true,
    });

    return NextResponse.json({
      success: true,
      message: 'Subscription will be cancelled at the end of the billing period',
    });
  } catch (error) {
    console.error('Error cancelling subscription:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to cancel subscription' },
      { status: 500 }
    );
  }
}
