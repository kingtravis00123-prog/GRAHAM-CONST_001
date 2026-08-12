// ==========================================================
// config/supabase.js
// Two Supabase clients, because they serve two different trust
// levels — mixing them up is the single most common way people
// accidentally expose their entire database:
//
// supabaseAdmin — uses the SERVICE ROLE key. Full access,
//   bypasses Row Level Security entirely. NEVER send this key
//   to a browser. This is what the whole admin dashboard and
//   the auth system use, because this Express server is a
//   trusted backend, not a public client.
//
// supabasePublic — uses the ANON/PUBLISHABLE key. Respects RLS.
//   Used ONLY for the public contact-form insert, as an extra
//   layer of defense: even if this server were compromised and
//   an attacker only got as far as this client, the anon key's
//   RLS policy (see db/supabase-schema.sql) only allows INSERT
//   on `contacts` — nothing can be read or modified with it.
//   Optional — if SUPABASE_ANON_KEY isn't set, the app falls
//   back to supabaseAdmin for that path too (with a warning),
//   so the app still works with just the service role key.
// ==========================================================

import { createClient } from '@supabase/supabase-js';

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY } = process.env;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error(
    '❌ SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env. ' +
    'Find both in your Supabase project: Settings → API.'
  );
}

export const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export const supabasePublic = SUPABASE_ANON_KEY
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : supabaseAdmin;

if (!SUPABASE_ANON_KEY) {
  console.warn(
    '⚠️  SUPABASE_ANON_KEY not set — the public contact form will use the ' +
    'service role key directly. This still works, but adding the anon key ' +
    'gives you defense-in-depth on the one write path exposed to the public internet.'
  );
}

/**
 * Called once at boot. Confirms Supabase is reachable and the
 * expected tables exist before the server starts accepting
 * traffic — fails loudly (with a pointer to the fix) rather than
 * mysteriously 500ing on the first real request.
 */
export const connectDB = async () => {
  try {
    const { error } = await supabaseAdmin.from('contacts').select('id', { count: 'exact', head: true });
    if (error) {
      if (error.code === '42P01' || /relation .* does not exist/i.test(error.message)) {
        console.warn(
          '⚠️  Connected to Supabase, but the "contacts" table does not exist yet.\n' +
          '   Open your Supabase project → SQL Editor → paste db/supabase-schema.sql → Run.'
        );
      } else {
        console.error(`❌ Supabase connection check failed: ${error.message}`);
      }
      return null;
    }
    console.log('✅ Supabase connected.');
    return supabaseAdmin;
  } catch (err) {
    console.error(`❌ Supabase connection failed: ${err.message}`);
    console.error('   Check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your .env file.');
    return null;
  }
};

export default connectDB;
