// ==========================================================
// models/admin.model.js
// Data access for admin dashboard users, via Supabase
// (service_role client only — this table has no RLS policies
// for anon/authenticated, by design; see db/supabase-schema.sql).
// ==========================================================

import crypto from 'node:crypto';
import { supabaseAdmin } from '../config/supabase.js';

const RESET_TOKEN_TTL_MS = 1000 * 60 * 60; // 1 hour

const hashToken = (rawToken) => crypto.createHash('sha256').update(rawToken).digest('hex');

export const Admin = {
  /**
   * Case-insensitive on purpose (ilike, no wildcards = exact match
   * ignoring case) — a manually-inserted row with a differently
   * cased email should still be able to log in.
   */
  async findByEmail(email) {
    const { data, error } = await supabaseAdmin
      .from('admins')
      .select('*')
      .ilike('email', email.trim())
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  },

  async findById(id) {
    const { data, error } = await supabaseAdmin.from('admins').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  },

  async touchLastLogin(id) {
    const { error } = await supabaseAdmin
      .from('admins')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw new Error(error.message);
  },

  // ---------- Team management ----------

  async list() {
    const { data, error } = await supabaseAdmin
      .from('admins')
      .select('id, full_name, email, role, last_login_at, created_at')
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return data;
  },

  async count() {
    const { count, error } = await supabaseAdmin.from('admins').select('id', { count: 'exact', head: true });
    if (error) throw new Error(error.message);
    return count ?? 0;
  },

  /**
   * Creates a new admin with NO usable password (a random, never-
   * revealed hash) and immediately issues a reset token, so the
   * invite flow can email them a "set your password" link rather
   * than ever generating or transmitting a plaintext password.
   */
  async invite({ fullName, email, role = 'admin' }) {
    const bcrypt = (await import('bcryptjs')).default;
    const unusablePassword = crypto.randomBytes(32).toString('hex');
    const passwordHash = await bcrypt.hash(unusablePassword, 12);

    const { data, error } = await supabaseAdmin
      .from('admins')
      .insert({ full_name: fullName, email: email.toLowerCase(), password_hash: passwordHash, role })
      .select()
      .single();
    if (error) throw new Error(error.message);

    const { rawToken } = await this.setResetToken(data.email);
    return { admin: data, rawToken };
  },

  async remove(id) {
    const { error } = await supabaseAdmin.from('admins').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // ---------- Password reset ----------

  /**
   * Generates a reset token for the given email, if an account with
   * that email exists. Returns null if not found — callers must
   * still show a generic "check your email" message either way, to
   * avoid leaking which emails have accounts (user enumeration).
   */
  async setResetToken(email) {
    const admin = await this.findByEmail(email);
    if (!admin) return null;

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString();

    const { error } = await supabaseAdmin
      .from('admins')
      .update({ reset_token_hash: tokenHash, reset_token_expires_at: expiresAt })
      .eq('id', admin.id);
    if (error) throw new Error(error.message);

    return { admin, rawToken };
  },

  /**
   * Looks up an admin by a RAW reset token from a URL — hashes it
   * the same way it was hashed on creation and checks expiry. The
   * raw token itself is never stored, only its hash (same principle
   * as password storage: a leaked database shouldn't hand out
   * usable credentials).
   */
  async findByValidResetToken(rawToken) {
    if (!rawToken || typeof rawToken !== 'string') return null;
    const tokenHash = hashToken(rawToken);

    const { data, error } = await supabaseAdmin
      .from('admins')
      .select('*')
      .eq('reset_token_hash', tokenHash)
      .gt('reset_token_expires_at', new Date().toISOString())
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  },

  async clearResetTokenAndSetPassword(id, passwordHash) {
    const { error } = await supabaseAdmin
      .from('admins')
      .update({ password_hash: passwordHash, reset_token_hash: null, reset_token_expires_at: null })
      .eq('id', id);
    if (error) throw new Error(error.message);
  },
};

export default Admin;
