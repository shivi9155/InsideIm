const Stripe = require('stripe');

const stripe = new Stripe('sk_test_12345', { apiVersion: '2022-11-15' });
const webhookSecret = 'whsec_test_secret';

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
  const event = stripe.webhooks.constructEvent(payload, header, webhookSecret);
  if (event.type !== 'checkout.session.completed') {
    throw new Error(`Expected checkout.session.completed but got ${event.type}`);
  }
  console.log('Stripe webhook signature verification succeeded:', event.type);
  process.exit(0);
} catch (err) {
  console.error('Stripe webhook verification failed:', err.message || err);
  process.exit(1);
}
