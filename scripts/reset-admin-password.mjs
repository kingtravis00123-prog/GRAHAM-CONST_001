// ==========================================================
// scripts/reset-admin-password.mjs
// Explicitly creates OR updates an admin account's password —
// unlike `npm run seed`, this ALWAYS takes effect, even if the
// email already exists. Use this whenever you need to set a
// specific admin's password (forgotten password, onboarding a
// second admin, fixing a bad manual DB insert).
//
// Usage:
//   npm run reset-password -- --email admin@example.com --password "new-password-here"
// Or, without flags, it reads ADMIN_EMAIL / ADMIN_PASSWORD from .env:
//   npm run reset-password
// ==========================================================

import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { supabaseAdmin } from '../config/supabase.js';

function parseArgs() {
  const args = process.argv.slice(2);
  const out = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--email') out.email = args[++i];
    if (args[i] === '--password') out.password = args[++i];
    if (args[i] === '--name') out.name = args[++i];
  }
  return out;
}

async function run() {
  const flags = parseArgs();
  const email = (flags.email || process.env.ADMIN_EMAIL || '').trim();
  const password = flags.password || process.env.ADMIN_PASSWORD;
  const fullName = flags.name || process.env.ADMIN_NAME || 'Admin User';

  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('❌ SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env first.');
    process.exit(1);
  }
  if (!email || !password) {
    console.error('❌ Provide an email and password, either as flags or in .env:');
    console.error('   npm run reset-password -- --email you@example.com --password "new-password"');
    process.exit(1);
  }
  if (password.length < 8) {
    console.error('❌ Password must be at least 8 characters.');
    process.exit(1);
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);

    const { data: existing, error: findError } = await supabaseAdmin
      .from('admins')
      .select('id, email')
      .ilike('email', email)
      .maybeSingle();

    if (findError) throw findError;

    if (existing) {
      const { error: updateError } = await supabaseAdmin
        .from('admins')
        .update({ password_hash: passwordHash })
        .eq('id', existing.id);
      if (updateError) throw updateError;
      console.log(`✅ Password updated for ${existing.email}.`);
    } else {
      const { error: insertError } = await supabaseAdmin.from('admins').insert({
        full_name: fullName,
        email: email.toLowerCase(),
        password_hash: passwordHash,
        role: 'owner',
      });
      if (insertError) throw insertError;
      console.log(`✅ New admin account created for ${email}.`);
    }

    console.log('   Log in at /admin/login with that email + password.');
  } catch (err) {
    console.error('❌ Failed:', err.message);
    process.exitCode = 1;
  }
}

run();
