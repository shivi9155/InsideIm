import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  try {
    const { premium } = await request.json();
    const cookieStore = await cookies();
    cookieStore.set('demo-user-premium', premium ? 'true' : 'false', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24, // 24 hours
      path: '/'
    });
    return NextResponse.json({ success: true, premium });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
