import Stripe from 'stripe';

export function createStripeClient() {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error('STRIPE_SECRET_KEY must be set');
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2022-11-15' } as any);
}

export function verifyStripeEvent(payload: string, signature: string | null) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    throw new Error('STRIPE_WEBHOOK_SECRET is not configured');
  }
  const stripeKey = process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder';
  const stripe = new Stripe(stripeKey, { apiVersion: '2022-11-15' } as any);
  return stripe.webhooks.constructEvent(payload, signature || '', webhookSecret);
}
