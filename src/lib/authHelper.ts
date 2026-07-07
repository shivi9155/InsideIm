import { cookies } from 'next/headers';
import { createSupabaseClient } from './supabaseClient';

export interface UserSession {
  id: string;
  email: string;
}

/**
 * Checks for access token cookies or Authorization header and returns the authenticated user details.
 */
export async function getAuthUser(): Promise<UserSession | null> {
  try {
    const isSupabaseConfigured = !!(process.env.SUPABASE_URL && process.env.SUPABASE_KEY);
    const cookieStore = await cookies();
    
    // Check access token in cookies
    let token = cookieStore.get('sb-access-token')?.value;
    
    if (!token) {
      // Demo fallback if Supabase is not configured
      if (!isSupabaseConfigured) {
        const demoSession = cookieStore.get('demo-user-session')?.value;
        if (demoSession) {
          try {
            return JSON.parse(demoSession);
          } catch {
            return null;
          }
        }
      }
      return null;
    }

    if (!isSupabaseConfigured) {
      // If a token is found but Supabase isn't configured, treat it as a demo session
      return { id: '00000000-0000-0000-0000-000000000000', email: 'demo@example.com' };
    }

    const supabase = createSupabaseClient();
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      // If access token is expired, we might try to refresh it using the refresh token
      const refreshToken = cookieStore.get('sb-refresh-token')?.value;
      if (refreshToken) {
        const { data: refreshData, error: refreshError } = await supabase.auth.setSession({
          access_token: '',
          refresh_token: refreshToken
        });
        if (!refreshError && refreshData.user && refreshData.session) {
          // Set refreshed cookies
          cookieStore.set('sb-access-token', refreshData.session.access_token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: refreshData.session.expires_in,
            path: '/'
          });
          return { id: refreshData.user.id, email: refreshData.user.email || '' };
        }
      }
      return null;
    }
    
    return { id: user.id, email: user.email || '' };
  } catch (error) {
    console.error('getAuthUser error:', error);
    return null;
  }
}

/**
 * Checks if the current authenticated user has an active premium subscription.
 */
export async function checkUserPremium(userId: string): Promise<boolean> {
  const isSupabaseConfigured = !!(process.env.SUPABASE_URL && process.env.SUPABASE_KEY);
  if (!isSupabaseConfigured) {
    // In local demo mode, allow toggling Premium via cookies or allow Premium features
    const cookieStore = await cookies();
    return cookieStore.get('demo-user-premium')?.value === 'true';
  }

  try {
    const supabase = createSupabaseClient();
    const { data: sub, error } = await supabase
      .from('subscriptions')
      .select('active')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      console.error('Error fetching subscription status:', error.message);
      return false;
    }

    return sub?.active === true;
  } catch (e) {
    console.error('checkUserPremium exception:', e);
    return false;
  }
}
