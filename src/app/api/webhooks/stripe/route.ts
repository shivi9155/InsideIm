import { NextResponse } from 'next/server';
import { verifyStripeEvent } from '@/lib/stripe';

export async function POST(request: Request) {
  try {
    const payload = await request.text();
    const sig = request.headers.get('stripe-signature');

    let event: any = null;
    if (process.env.STRIPE_WEBHOOK_SECRET) {
      try {
        event = verifyStripeEvent(payload, sig);
      } catch (err: any) {
        console.error('Stripe webhook signature verification failed:', err?.message || err);
        return NextResponse.json({ error: 'Webhook signature verification failed.' }, { status: 400 });
      }
    } else {
      try {
        event = JSON.parse(payload);
      } catch {
        event = null;
      }
    }

    if (!event) {
      return NextResponse.json({ error: 'Invalid event' }, { status: 400 });
    }

    const isSupabaseConfigured = !!(process.env.SUPABASE_URL && process.env.SUPABASE_KEY);

    if (event.type === 'checkout.session.completed') {
      const data = event.data?.object || {};
      const userId = data.metadata?.userId || data.client_reference_id || null;

      if (userId && isSupabaseConfigured) {
        const { createClient } = await import('@supabase/supabase-js');
        const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_KEY!);
        await supabase.from('subscriptions').upsert([
          {
            user_id: userId,
            active: true,
            stripe_payload: JSON.stringify(data),
          },
        ], { onConflict: 'user_id' });
        console.log(`Subscription activated for user_id=${userId}`);
      }
    }

    if (event.type === 'customer.subscription.deleted' || event.type === 'customer.subscription.updated') {
      const data = event.data?.object || {};
      const customerId = data.customer;
      const isActive = data.status === 'active';

      if (customerId && isSupabaseConfigured) {
        // Look up user via Stripe customer ID stored in stripe_payload
        const { createClient } = await import('@supabase/supabase-js');
        const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_KEY!);
        const { data: subs } = await supabase
          .from('subscriptions')
          .select('user_id')
          .like('stripe_payload', `%${customerId}%`)
          .limit(1);

        if (subs && subs.length > 0) {
          await supabase.from('subscriptions').update({ active: isActive }).eq('user_id', subs[0].user_id);
          console.log(`Subscription updated active=${isActive} for user_id=${subs[0].user_id}`);
        }
      }
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error('Webhook handler error:', e);
    return NextResponse.json({ error: e.message || 'Webhook error' }, { status: 500 });
  }
}
