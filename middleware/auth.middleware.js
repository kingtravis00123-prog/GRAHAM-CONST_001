// ==========================================================
// middleware/auth.middleware.js
// Protects every /admin/* route except /admin/login itself.
//
// Session-based (not JWT) on purpose: sessions live in Supabase
// (see server.js — lib/supabase-session-store.js) so logging an
// admin out server-side (e.g. after a password reset) actually
// revokes access immediately, unlike a stateless JWT that stays
// valid until it expires.
// ==========================================================

export const requireAdminAuth = (req, res, next) => {
  if (req.session && req.session.adminId) {
    return next();
  }
  // Preserve where they were headed so login can redirect back.
  req.session.returnTo = req.originalUrl;
  return res.redirect('/admin/login');
};

/**
 * Opposite guard for the login page itself — if you're already
 * logged in, hitting /admin/login should bounce you to the
 * dashboard instead of showing the form again.
 */
export const redirectIfAuthenticated = (req, res, next) => {
  if (req.session && req.session.adminId) {
    return res.redirect('/admin');
  }
  next();
};
