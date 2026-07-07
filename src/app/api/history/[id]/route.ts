import { NextResponse } from 'next/server';
import { createSupabaseClient } from '@/lib/supabaseClient';

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const params = await context.params;
    const supabase = createSupabaseClient();
    const { error } = await supabase.from('research_history').delete().eq('id', params.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error('History DELETE error:', e);
    return NextResponse.json({ error: e.message || 'Failed to delete history item' }, { status: 500 });
  }
}
