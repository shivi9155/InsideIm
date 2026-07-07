import { createClient } from '@supabase/supabase-js';

// Server-side client using secret service key/url
export function createSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    // If not configured, return a mock or throw if strictly needed.
    // We throw to prevent incorrect backend operations.
    throw new Error('SUPABASE_URL and SUPABASE_KEY must be set');
  }
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    }
  });
}

// Client-side client using public anon key/url
export function createSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  
  if (!url || !key) {
    // Fallback: return a dummy client so the website doesn't crash on initial load
    // if variables aren't set up yet, but log a warning.
    console.warn('NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are not set.');
    return createClient('https://placeholder-url.supabase.co', 'placeholder-key');
  }
  
  return createClient(url, key);
}

