import { createClient, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error(
    'SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórias. Configure-as nas variáveis de ambiente ' +
    '(veja .env.example). A service role key fica somente no backend — nunca a exponha no frontend.'
  );
}

// Admin client: uses the service role key, which bypasses Row Level Security.
// This is intentional (the backend is trusted code), BUT it means every query
// in server/db.ts MUST explicitly filter by account_id — RLS in the database
// is a second line of defense, not a substitute for correct application code.
export const supabaseAdmin: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Anon client: used only to redeem magic-link tokens when generating an
// impersonation session for the SaaS Master feature (see db.impersonateUser).
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
export const supabaseAnon: SupabaseClient | null = SUPABASE_ANON_KEY
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
  : null;
