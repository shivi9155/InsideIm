import { NextResponse } from 'next/server';
import { createSupabaseClient } from '@/lib/supabaseClient';

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const params = await context.params;
    const body = await request.json();
    const active = body?.active;
    if (typeof active !== 'boolean') {
      return NextResponse.json({ error: 'active boolean is required' }, { status: 400 });
    }

    const supabase = createSupabaseClient();
    const { data, error } = await supabase.from('subscriptions').update({ active }).eq('id', params.id).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ data });
  } catch (e: any) {
    console.error('Subscription PATCH error:', e);
    return NextResponse.json({ error: e.message || 'Failed to update subscription' }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const params = await context.params;
    const supabase = createSupabaseClient();
    const { error } = await supabase.from('subscriptions').delete().eq('id', params.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error('Subscription DELETE error:', e);
    return NextResponse.json({ error: e.message || 'Failed to delete subscription' }, { status: 500 });
  }
}
