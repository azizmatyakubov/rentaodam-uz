import { NextRequest, NextResponse } from 'next/server';
import { stripe, VERIFICATION_PRICE_ID, VERIFICATION_PRODUCT } from '@/lib/stripe';
import { adminDb } from '@/lib/firebase-admin';
import { requireAuth } from '@/lib/auth';

// POST /api/stripe/checkout - Create a checkout session for verification subscription
export async function POST(request: NextRequest) {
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

    const profileDoc = profileSnapshot.docs[0];
    const profile = profileDoc.data();
    const profileId = profileDoc.id;

    // Check if already verified with active subscription
    if (profile.isVerified && profile.verificationExpiresAt) {
      const expiresAt = profile.verificationExpiresAt.toDate ?
        profile.verificationExpiresAt.toDate() :
        new Date(profile.verificationExpiresAt);

      if (expiresAt > new Date()) {
        return NextResponse.json(
          { success: false, error: 'You already have an active verification subscription' },
          { status: 400 }
        );
      }
    }

    // Get or create Stripe customer
    let customerId = profile.stripeCustomerId;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: profile.email,
        metadata: {
          profileId: profileId,
          uid: uid,
        },
      });
      customerId = customer.id;

      // Save customer ID to profile
      await profileDoc.ref.update({
        stripeCustomerId: customerId,
      });
    }

    // Create or get the price (use existing price ID if available, or create dynamically)
    let priceId = VERIFICATION_PRICE_ID;

    if (!priceId) {
      // Create a price dynamically (for development/testing)
      const price = await stripe.prices.create({
        unit_amount: VERIFICATION_PRODUCT.price,
        currency: 'usd',
        recurring: {
          interval: VERIFICATION_PRODUCT.interval,
        },
        product_data: {
          name: VERIFICATION_PRODUCT.name,
        },
      });
      priceId = price.id;
    }

    // Get the origin from the request
    const origin = request.headers.get('origin') || 'http://localhost:3000';

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${origin}/dashboard?verified=success`,
      cancel_url: `${origin}/dashboard?verified=cancelled`,
      metadata: {
        profileId: profileId,
        uid: uid,
      },
      subscription_data: {
        metadata: {
          profileId: profileId,
          uid: uid,
        },
      },
    });

    return NextResponse.json({
      success: true,
      url: session.url,
      sessionId: session.id,
    });
  } catch (error) {
    console.error('Error creating checkout session:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { success: false, error: `Failed to create checkout session: ${errorMessage}` },
      { status: 500 }
    );
  }
}
