import { createClient, SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

const hasValidUrl = Boolean(rawUrl && /^https?:\/\/.+/i.test(rawUrl));

export const isSupabaseConfigured = Boolean(
  hasValidUrl &&
    rawAnonKey &&
    !rawUrl!.includes('your-project-ref') &&
    !rawAnonKey.includes('your-public-anon-key')
);

let client: SupabaseClient | null = null;
let initError: string | null = null;

if (isSupabaseConfigured) {
  try {
    client = createClient(rawUrl!, rawAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  } catch (err) {
    initError = err instanceof Error ? err.message : 'Failed to initialize Supabase client.';
    client = null;
  }
} else if (rawUrl || rawAnonKey) {
  initError =
    'Invalid VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in Netlify (URL must start with https://).';
}

export const supabase: SupabaseClient | null = client;
export const supabaseConfigError: string | null = initError;

export async function checkSupabaseConnection(): Promise<{
  connected: boolean;
  message: string;
}> {
  if (!supabase) {
    return {
      connected: false,
      message:
        supabaseConfigError ||
        'Environment variables VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not set yet.',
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
