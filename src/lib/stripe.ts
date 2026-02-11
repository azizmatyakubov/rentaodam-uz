import Stripe from 'stripe';

// Initialize Stripe with secret key
const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

if (!stripeSecretKey && process.env.NODE_ENV === 'production') {
  console.warn('Warning: STRIPE_SECRET_KEY is not set');
}

export const stripe = stripeSecretKey
  ? new Stripe(stripeSecretKey)
  : null;

// Price ID for verification subscription ($8/month)
// This should be created in Stripe Dashboard and set as env var
export const VERIFICATION_PRICE_ID = process.env.STRIPE_VERIFICATION_PRICE_ID || '';

// Product configuration
export const VERIFICATION_PRODUCT = {
  name: 'Verified Badge',
  description: 'Get a blue checkmark and priority listing on rentahuman.ai',
  price: 999, // $9.99 in cents
  interval: 'month' as const,
};
