// ==========================================================
// lib/supabase-session-store.js
// A minimal express-session Store backed by a Supabase table
// (`sessions`), used instead of connect-pg-simple since there's
// no raw Postgres connection anymore — just the Supabase client.
//
// This keeps the same architecture decision as before (sessions
// live in the database, not memory or a stateless JWT, so access
// can be revoked server-side) while only ever talking to Supabase
// over its REST API.
// ==========================================================

import session from 'express-session';

const { Store } = session;

export class SupabaseSessionStore extends Store {
  /**
   * @param {import('@supabase/supabase-js').SupabaseClient} client - must be the
   *   service-role client; the `sessions` table has no RLS policies for anon/authenticated.
   * @param {number} ttlMs - session lifetime in milliseconds, used to compute `expire`.
   */
  constructor(client, ttlMs = 1000 * 60 * 60 * 8) {
    super();
    this.client = client;
    this.ttlMs = ttlMs;
  }

  async get(sid, callback) {
    try {
      const { data, error } = await this.client
        .from('sessions')
        .select('sess, expire')
        .eq('sid', sid)
        .maybeSingle();

      if (error) return callback(error);
      if (!data) return callback(null, null);

      if (new Date(data.expire).getTime() < Date.now()) {
        // Expired — clean it up lazily and report "no session".
        this.destroy(sid, () => {});
        return callback(null, null);
      }

      return callback(null, data.sess);
    } catch (err) {
      callback(err);
    }
  }

  async set(sid, sessionData, callback = () => {}) {
    try {
      const expire = new Date(Date.now() + this.ttlMs).toISOString();
      const { error } = await this.client
        .from('sessions')
        .upsert({ sid, sess: sessionData, expire }, { onConflict: 'sid' });
      callback(error || null);
    } catch (err) {
      callback(err);
    }
  }

  async destroy(sid, callback = () => {}) {
    try {
      const { error } = await this.client.from('sessions').delete().eq('sid', sid);
      callback(error || null);
    } catch (err) {
      callback(err);
    }
  }

  async touch(sid, sessionData, callback = () => {}) {
    // Refresh expiry without rewriting the session body.
    try {
      const expire = new Date(Date.now() + this.ttlMs).toISOString();
      const { error } = await this.client.from('sessions').update({ expire }).eq('sid', sid);
      callback(error || null);
    } catch (err) {
      callback(err);
    }
  }

  /**
   * Not part of the express-session Store interface — called on an
   * interval from server.js to sweep expired rows, since Supabase's
   * REST API has no built-in TTL/cron for us to lean on.
   */
  async clearExpired() {
    try {
      await this.client.from('sessions').delete().lt('expire', new Date().toISOString());
    } catch (err) {
      console.error('⚠️  Session cleanup failed:', err.message);
    }
  }
}

export default SupabaseSessionStore;
