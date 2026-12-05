import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-ref') &&
    !supabaseAnonKey.includes('your-public-anon-key')
);

/**
 * Browser-safe Supabase client using ONLY the public anon key.
 * All data access is enforced server-side by PostgreSQL Row Level Security (RLS).
 * NEVER place SUPABASE_SERVICE_ROLE_KEY in frontend code or VITE_* variables.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export async function checkSupabaseConnection(): Promise<{
  connected: boolean;
  message: string;
}> {
  if (!supabase) {
    return {
      connected: false,
      message: 'Environment variables VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not set yet.',
    };
  }

  const { error } = await supabase.from('services').select('id').limit(1);
  if (error) {
    return {
      connected: false,
      message: `Connected to host, but query failed: ${error.message}`,
    };
  }

  return {
    connected: true,
    message: 'Connected to Supabase PostgreSQL with RLS active.',
  };
}
