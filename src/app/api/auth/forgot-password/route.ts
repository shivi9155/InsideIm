import { NextResponse } from 'next/server';
import { createSupabaseClient } from '@/lib/supabaseClient';

export async function POST(request: Request) {
  try {
    const { email } = await request.json();
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const isSupabaseConfigured = !!(process.env.SUPABASE_URL && process.env.SUPABASE_KEY);
    if (!isSupabaseConfigured) {
      return NextResponse.json({ success: true, message: 'Demo Mode: Reset password email simulated.' });
    }

    const supabase = createSupabaseClient();
    const origin = new URL(request.url).origin;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/reset-password`,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: 'Password reset link sent to your email.' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to send reset link.' }, { status: 500 });
  }
}
