import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getAuthUser } from '@/lib/authHelper';

export async function POST(request: Request) {
  try {
    // 1. Authenticate the User server-side
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required to upgrade.' }, { status: 401 });
    }

    const body = await request.json();
    const { billingPeriod = 'monthly', successUrl, cancelUrl } = body;
    
    if (!process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json({ error: 'Stripe secret key not configured.' }, { status: 500 });
    }
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2022-11-15' } as any);

    // 2. Select Price ID based on Monthly vs Yearly
    let priceId = process.env.STRIPE_PRICE_PRO; // default/fallback
    if (billingPeriod === 'yearly') {
      priceId = process.env.STRIPE_PRICE_PRO_YEARLY || priceId;
    } else {
      priceId = process.env.STRIPE_PRICE_PRO_MONTHLY || priceId;
    }

    if (!priceId) {
      return NextResponse.json({ error: 'Stripe price ID not configured (STRIPE_PRICE_PRO).' }, { status: 500 });
    }

    // 3. Create Checkout Session bound to the user's UID
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      client_reference_id: user.id,
      metadata: {
        userId: user.id,
        billingPeriod
      },
      success_url: successUrl || new URL(request.url).origin + '/?success=true',
      cancel_url: cancelUrl || new URL(request.url).origin + '/',
    });

    return NextResponse.json({ url: session.url });
  } catch (error: any) {
    console.error('Checkout error:', error);
    return NextResponse.json({ error: error.message || 'Failed to create checkout session.' }, { status: 500 });
  }
}
