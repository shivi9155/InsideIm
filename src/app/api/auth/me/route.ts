import { NextResponse } from 'next/server';
import { getAuthUser, checkUserPremium } from '@/lib/authHelper';

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json({ authenticated: false, user: null, isPremium: false });
    }

    const isPremium = await checkUserPremium(user.id);
    return NextResponse.json({ authenticated: true, user, isPremium });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch session' }, { status: 500 });
  }
}
