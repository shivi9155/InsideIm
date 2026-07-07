import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const sessionId = url.searchParams.get('sessionId');
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) {
      return NextResponse.json({ error: 'SUPABASE not configured.' }, { status: 500 });
    }
    const { createClient } = await import('@supabase/supabase-js');
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

    let query = supabase.from('research_history').select('*').order('created_at', { ascending: false }).limit(50);
    if (sessionId) query = query.eq('session_id', sessionId);

    const { data, error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ data });
  } catch (e: any) {
    console.error('History GET error:', e);
    return NextResponse.json({ error: e.message || 'Failed to fetch history' }, { status: 500 });
  }
}
