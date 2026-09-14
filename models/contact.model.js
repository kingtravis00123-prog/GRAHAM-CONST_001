// ==========================================================
// models/contact.model.js
// Data access for quote requests (leads), via Supabase.
//
// Two clients are used deliberately (see config/supabase.js):
// `create()` uses supabasePublic (anon key, RLS-restricted to
// INSERT only) since that's the one path reachable from the
// public contact form. Everything else uses supabaseAdmin
// (service role, admin-dashboard-only).
// ==========================================================

import { supabaseAdmin, supabasePublic } from '../config/supabase.js';

const VALID_STATUSES = ['new', 'contacted', 'quoted', 'closed'];

export const Contact = {
  async create({ fullName, email, phone, projectType, budgetRange, message }) {
    const { data, error } = await supabasePublic
      .from('contacts')
      .insert({
        full_name: fullName,
        email,
        phone,
        project_type: projectType,
        budget_range: budgetRange,
        message,
      })
      .select()
      .single();

    if (error) {
      // Keep Supabase's diagnostic fields (code/details/hint) instead of
      // collapsing to just a message — these are what actually tell you
      // WHY an insert failed (missing table, RLS policy, bad key, etc.)
      // rather than just that it did. See the console.error in
      // contact.controller.js, which logs all of this.
      const richError = new Error(error.message);
      richError.code = error.code;
      richError.details = error.details;
      richError.hint = error.hint;
      throw richError;
    }
    return data;
  },

  /**
   * Paginated, optionally filtered/searched list of leads — powers
   * the admin "All Leads" table.
   */
  async findAll({ status, search, limit = 20, offset = 0 } = {}) {
    let query = supabaseAdmin.from('contacts').select('*', { count: 'exact' });

    if (status && VALID_STATUSES.includes(status)) {
      query = query.eq('status', status);
    }

    if (search && search.trim()) {
      const term = search.trim();
      query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
    }

    query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);

    const { data, error, count } = await query;
    if (error) throw new Error(error.message);
    return { leads: data, total: count ?? 0 };
  },

  async findById(id) {
    const { data, error } = await supabaseAdmin.from('contacts').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  },

  async updateStatus(id, status) {
    if (!VALID_STATUSES.includes(status)) {
      throw new Error(`Invalid status: ${status}`);
    }
    const { data, error } = await supabaseAdmin
      .from('contacts')
      .update({ status })
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  },

  /**
   * Dashboard stat cards. Supabase's REST API doesn't expose
   * arbitrary aggregate SQL (no FILTER/GROUP BY over the client),
   * so this runs 6 cheap `count`-only queries in parallel instead
   * of one hand-written aggregate — simpler than maintaining a
   * Postgres function via the SQL Editor for a low-volume table.
   */
  async getStats() {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const countQuery = (filterFn) => {
      let q = supabaseAdmin.from('contacts').select('id', { count: 'exact', head: true });
      return filterFn ? filterFn(q) : q;
    };

    const [total, newCount, contacted, quoted, closed, today] = await Promise.all([
      countQuery(),
      countQuery((q) => q.eq('status', 'new')),
      countQuery((q) => q.eq('status', 'contacted')),
      countQuery((q) => q.eq('status', 'quoted')),
      countQuery((q) => q.eq('status', 'closed')),
      countQuery((q) => q.gte('created_at', startOfDay.toISOString())),
    ]);

    const errs = [total, newCount, contacted, quoted, closed, today].map((r) => r.error).filter(Boolean);
    if (errs.length) throw new Error(errs[0].message);

    return {
      total: total.count ?? 0,
      new_count: newCount.count ?? 0,
      contacted_count: contacted.count ?? 0,
      quoted_count: quoted.count ?? 0,
      closed_count: closed.count ?? 0,
      today_count: today.count ?? 0,
    };
  },

  /**
   * Lightweight count used by the dashboard's polling "new leads"
   * badge (see /admin/api/lead-count).
   */
  async countNew() {
    const { count, error } = await supabaseAdmin
      .from('contacts')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'new');
    if (error) throw new Error(error.message);
    return count ?? 0;
  },

  async recent(limit = 5) {
    const { data, error } = await supabaseAdmin
      .from('contacts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return data;
  },
};

export default Contact;
