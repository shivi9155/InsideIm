import Stripe from 'stripe';
import { verifyStripeEvent } from '../lib/stripe';

const stripe = new Stripe('sk_test_12345', { apiVersion: '2022-11-15' } as any);
const webhookSecret = 'whsec_test_secret';

process.env.STRIPE_WEBHOOK_SECRET = webhookSecret;
process.env.STRIPE_SECRET_KEY = 'sk_test_12345';

async function runTest() {
  const payload = JSON.stringify({
    id: 'evt_test_webhook',
    type: 'checkout.session.completed',
    data: {
      object: {
        id: 'cs_test_id',
        metadata: { sessionId: 'session_test_1' },
        client_reference_id: 'session_test_1',
      },
    },
  });

  const header = stripe.webhooks.generateTestHeaderString({
    payload,
    secret: webhookSecret,
    timestamp: Math.floor(Date.now() / 1000),
  });

  try {
    const event = verifyStripeEvent(payload, header);
    if (event.type !== 'checkout.session.completed') {
      throw new Error(`Expected checkout.session.completed but got ${event.type}`);
    }
    console.log('Webhook verification succeeded:', event.type);
  } catch (err: any) {
    console.error('Webhook verification failed:', err.message);
    process.exit(1);
  }
}

runTest();
