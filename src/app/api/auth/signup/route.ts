import { NextResponse } from 'next/server';
import { createSupabaseClient } from '@/lib/supabaseClient';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const isSupabaseConfigured = !!(process.env.SUPABASE_URL && process.env.SUPABASE_KEY);
    if (!isSupabaseConfigured) {
      return NextResponse.json({ success: true, message: 'Signed up in Demo Mode! You can now log in.' });
    }

    const supabase = createSupabaseClient();
    const { error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: 'Confirmation email sent! Please check your inbox.' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Signup failed.' }, { status: 500 });
  }
}
