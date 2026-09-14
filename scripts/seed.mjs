// ==========================================================
// scripts/seed.mjs
// Creates the first admin account from ADMIN_NAME / ADMIN_EMAIL /
// ADMIN_PASSWORD in .env.
//
// IMPORTANT — this is the #1 source of "I made a new admin but
// can't log in" confusion: this script SKIPS creation if an admin
// with that email already exists, so it never silently overwrites
// a password you (or a client) changed from the dashboard. If you
// changed ADMIN_PASSWORD in .env and re-ran this expecting it to
// take effect on an EXISTING email, it didn't — use
// `npm run reset-password` instead, which is explicit about
// updating vs. creating.
//
// Usage: npm run seed
// ==========================================================

import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { supabaseAdmin } from '../config/supabase.js';

async function seed() {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('❌ SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env first.');
    process.exit(1);
  }
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('❌ ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env before seeding.');
    process.exit(1);
  }
  if (ADMIN_PASSWORD.length < 8) {
    console.error('❌ ADMIN_PASSWORD must be at least 8 characters.');
    process.exit(1);
  }

  try {
    const { data: existing, error: findError } = await supabaseAdmin
      .from('admins')
      .select('id, email')
      .ilike('email', ADMIN_EMAIL.trim())
      .maybeSingle();

    if (findError) {
      if (findError.code === '42P01' || /relation .* does not exist/i.test(findError.message)) {
        console.error(
          '❌ The "admins" table does not exist yet.\n' +
          '   Open Supabase → SQL Editor → paste db/supabase-schema.sql → Run, then try again.'
        );
        process.exit(1);
      }
      throw findError;
    }

    if (existing) {
      console.log(`ℹ️  An admin account for ${existing.email} already exists — skipping.`);
      console.log('   To change that password, run: npm run reset-password');
      return;
    }

    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);

    const { error: insertError } = await supabaseAdmin.from('admins').insert({
      full_name: ADMIN_NAME || 'Admin User',
      email: ADMIN_EMAIL.trim().toLowerCase(),
      password_hash: passwordHash,
      role: 'owner',
    });

    if (insertError) throw insertError;

    console.log('✅ Admin account created:');
    console.log(`   Email: ${ADMIN_EMAIL}`);
    console.log('   Password: (the one you set in ADMIN_PASSWORD — change it after first login)');
    console.log('   Log in at /admin/login');
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exitCode = 1;
  }
}

seed();
