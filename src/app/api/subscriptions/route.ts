import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) {
      return NextResponse.json({ error: 'SUPABASE not configured.' }, { status: 500 });
    }
    const { createClient } = await import('@supabase/supabase-js');
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

    const { data, error } = await supabase.from('subscriptions').select('*').order('created_at', { ascending: false }).limit(200);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ data });
  } catch (e: any) {
    console.error('Subscriptions GET error:', e);
    return NextResponse.json({ error: e.message || 'Failed to fetch subscriptions' }, { status: 500 });
  }
}
