import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { adminDb } from '@/lib/firebase-admin';
import Stripe from 'stripe';

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

// POST /api/stripe/webhook - Handle Stripe webhook events
export async function POST(request: NextRequest) {
  try {
    if (!stripe) {
      return NextResponse.json(
        { success: false, error: 'Stripe is not configured' },
        { status: 500 }
      );
    }

    const body = await request.text();
    const signature = request.headers.get('stripe-signature');

    if (!signature) {
      return NextResponse.json(
        { success: false, error: 'Missing stripe-signature header' },
        { status: 400 }
      );
    }

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      return NextResponse.json(
        { success: false, error: 'Webhook signature verification failed' },
        { status: 400 }
      );
    }

    // Handle different event types
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        await handleCheckoutComplete(session);
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionUpdate(subscription);
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionDeleted(subscription);
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        await handlePaymentFailed(invoice);
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json(
      { success: false, error: 'Webhook handler failed' },
      { status: 500 }
    );
  }
}

async function handleCheckoutComplete(session: Stripe.Checkout.Session) {
  const profileId = session.metadata?.profileId;
  if (!profileId) {
    console.error('No profileId in checkout session metadata');
    return;
  }

  const subscriptionId = session.subscription as string;
  if (!subscriptionId || !stripe) {
    console.error('No subscription ID in checkout session');
    return;
  }

  // Get subscription details to get the current period end
  const subscription = await stripe.subscriptions.retrieve(subscriptionId) as unknown as {
    current_period_end: number;
  };
  const periodEnd = new Date(subscription.current_period_end * 1000);

  // Update profile with verification
  const docRef = adminDb.collection('humans').doc(profileId);
  await docRef.update({
    isVerified: true,
    stripeSubscriptionId: subscriptionId,
    verificationExpiresAt: periodEnd,
    updatedAt: new Date(),
  });

  console.log(`Profile ${profileId} verified until ${periodEnd}`);
}

async function handleSubscriptionUpdate(subscription: Stripe.Subscription) {
  const profileId = subscription.metadata?.profileId;
  if (!profileId) {
    console.error('No profileId in subscription metadata');
    return;
  }

  const docRef = adminDb.collection('humans').doc(profileId);
  const doc = await docRef.get();

  if (!doc.exists) {
    console.error(`Profile ${profileId} not found`);
    return;
  }

  const isActive = subscription.status === 'active' || subscription.status === 'trialing';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const periodEnd = new Date((subscription as any).current_period_end * 1000);

  await docRef.update({
    isVerified: isActive,
    verificationExpiresAt: periodEnd,
    updatedAt: new Date(),
  });

  console.log(`Profile ${profileId} subscription updated: ${subscription.status}`);
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const profileId = subscription.metadata?.profileId;
  if (!profileId) {
    console.error('No profileId in subscription metadata');
    return;
  }

  const docRef = adminDb.collection('humans').doc(profileId);
  const doc = await docRef.get();

  if (!doc.exists) {
    console.error(`Profile ${profileId} not found`);
    return;
  }

  // Remove verification
  await docRef.update({
    isVerified: false,
    stripeSubscriptionId: null,
    verificationExpiresAt: null,
    updatedAt: new Date(),
  });

  console.log(`Profile ${profileId} verification removed`);
}

async function handlePaymentFailed(invoice: Stripe.Invoice) {
  const customerId = invoice.customer as string;
  if (!customerId) return;

  // Find profile by customer ID
  const snapshot = await adminDb
    .collection('humans')
    .where('stripeCustomerId', '==', customerId)
    .limit(1)
    .get();

  if (snapshot.empty) {
    console.error(`No profile found for customer ${customerId}`);
    return;
  }

  const docRef = snapshot.docs[0].ref;

  // Don't immediately remove verification - Stripe will retry
  // Just log for now, subscription.deleted will handle actual removal
  console.log(`Payment failed for profile ${docRef.id}`);
}
