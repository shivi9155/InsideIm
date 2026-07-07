import { NextResponse } from 'next/server';
import { createSupabaseClient } from '@/lib/supabaseClient';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  try {
    const { password, token } = await request.json();
    if (!password) {
      return NextResponse.json({ error: 'Password is required' }, { status: 400 });
    }

    const isSupabaseConfigured = !!(process.env.SUPABASE_URL && process.env.SUPABASE_KEY);
    if (!isSupabaseConfigured) {
      return NextResponse.json({ success: true, message: 'Demo Mode: Password reset successful.' });
    }

    const supabase = createSupabaseClient();
    
    if (token) {
      await supabase.auth.setSession({
        access_token: token,
        refresh_token: ''
      });
    }

    const { error } = await supabase.auth.updateUser({
      password: password,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Clear session cookies to force login with new credentials
    const cookieStore = await cookies();
    cookieStore.delete('sb-access-token');
    cookieStore.delete('sb-refresh-token');

    return NextResponse.json({ success: true, message: 'Password updated successfully!' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to reset password.' }, { status: 500 });
  }
}
