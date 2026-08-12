// ==========================================================
// controllers/admin.controller.js
// Everything under /admin: login, logout, dashboard, and lead
// management. Server-rendered (no client-side framework) — the
// dashboard reads straight from PostgreSQL on every request, so
// a lead submitted on the public site is visible here the moment
// this page (or the polling endpoint) is next requested.
// ==========================================================

import { body, validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';
import Admin from '../models/admin.model.js';
import Contact from '../models/contact.model.js';
import { sendPasswordResetEmail, sendAdminInviteEmail } from '../services/email.service.js';

const PAGE_SIZE = 15;

// ----------------------------------------------------------
// Login
// ----------------------------------------------------------
export const loginValidationRules = [
  // NOTE: deliberately NOT using .normalizeEmail() here. That method
  // rewrites addresses (e.g. strips dots from Gmail addresses,
  // lowercases, etc.) — if the email stored in the database doesn't
  // happen to match the normalized form, login silently fails with
  // "Incorrect email or password" even though the password is right.
  // Admin.findByEmail() already does a case-insensitive match, so
  // normalization here only adds a way for logins to break.
  body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
  body('password').notEmpty().withMessage('Please enter your password.'),
];

export const renderLoginPage = (req, res) => {
  res.render('admin/login', {
    meta: { title: 'Admin Login | Graham Construction' },
    error: null,
    email: '',
  });
};

export const handleLogin = async (req, res) => {
  const errors = validationResult(req);
  const { email = '', password = '' } = req.body;

  if (!errors.isEmpty()) {
    return res.status(422).render('admin/login', {
      meta: { title: 'Admin Login | Graham Construction' },
      error: errors.array()[0].msg,
      email,
    });
  }

  try {
    const admin = await Admin.findByEmail(email);
    const genericError = 'Incorrect email or password.';

    if (!admin) {
      return res.status(401).render('admin/login', {
        meta: { title: 'Admin Login | Graham Construction' },
        error: genericError,
        email,
      });
    }

    const passwordMatches = await bcrypt.compare(password, admin.password_hash);
    if (!passwordMatches) {
      return res.status(401).render('admin/login', {
        meta: { title: 'Admin Login | Graham Construction' },
        error: genericError,
        email,
      });
    }

    // Regenerate the session on login — standard practice to prevent
    // session fixation (never reuse a pre-login session id post-auth).
    req.session.regenerate(async (err) => {
      if (err) {
        console.error('❌ Session regenerate failed:', err.message);
        return res.status(500).render('admin/login', {
          meta: { title: 'Admin Login | Graham Construction' },
          error: 'Something went wrong logging you in. Please try again.',
          email,
        });
      }

      req.session.adminId = admin.id;
      req.session.adminName = admin.full_name;
      req.session.adminEmail = admin.email;
      req.session.adminRole = admin.role;

      Admin.touchLastLogin(admin.id).catch((e) => console.error('⚠️  Failed to update last_login_at:', e.message));

      const redirectTo = req.session.returnTo || '/admin';
      delete req.session.returnTo;
      res.redirect(redirectTo);
    });
  } catch (err) {
    console.error('❌ Login error:', err.message);
    res.status(500).render('admin/login', {
      meta: { title: 'Admin Login | Graham Construction' },
      error: 'Something went wrong. Please try again.',
      email,
    });
  }
};

export const handleLogout = (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('graham.sid');
    res.redirect('/admin/login');
  });
};

// ----------------------------------------------------------
// Dashboard
// ----------------------------------------------------------
export const renderDashboard = async (req, res) => {
  try {
    const [stats, recentLeads] = await Promise.all([Contact.getStats(), Contact.recent(6)]);

    res.render('admin/dashboard', {
      meta: { title: 'Dashboard | Graham Construction Admin' },
      admin: { id: req.session.adminId, name: req.session.adminName, email: req.session.adminEmail, role: req.session.adminRole },
      stats,
      recentLeads,
    });
  } catch (err) {
    console.error('❌ Dashboard load failed:', err.message);
    res.status(500).render('admin/dashboard', {
      meta: { title: 'Dashboard | Graham Construction Admin' },
      admin: { id: req.session.adminId, name: req.session.adminName, email: req.session.adminEmail, role: req.session.adminRole },
      stats: { total: 0, new_count: 0, contacted_count: 0, quoted_count: 0, closed_count: 0, today_count: 0 },
      recentLeads: [],
      loadError: 'Could not load live data — check the database connection.',
    });
  }
};

// ----------------------------------------------------------
// Leads list
// ----------------------------------------------------------
export const renderLeadsList = async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const status = ['new', 'contacted', 'quoted', 'closed'].includes(req.query.status) ? req.query.status : null;
  const search = typeof req.query.q === 'string' ? req.query.q : '';

  try {
    const { leads, total } = await Contact.findAll({
      status,
      search,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    });

    res.render('admin/leads', {
      meta: { title: 'All Leads | Graham Construction Admin' },
      admin: { id: req.session.adminId, name: req.session.adminName, email: req.session.adminEmail, role: req.session.adminRole },
      leads,
      total,
      page,
      pageSize: PAGE_SIZE,
      totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      activeStatus: status,
      search,
      notice: req.query.notice || null,
    });
  } catch (err) {
    console.error('❌ Leads list load failed:', err.message);
    res.render('admin/leads', {
      meta: { title: 'All Leads | Graham Construction Admin' },
      admin: { id: req.session.adminId, name: req.session.adminName, email: req.session.adminEmail, role: req.session.adminRole },
      leads: [],
      total: 0,
      page: 1,
      pageSize: PAGE_SIZE,
      totalPages: 1,
      activeStatus: status,
      search,
      notice: null,
      loadError: 'Could not load leads — check the database connection.',
    });
  }
};

// ----------------------------------------------------------
// Lead detail
// ----------------------------------------------------------
export const renderLeadDetail = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) {
    return res.redirect('/admin/leads?notice=invalid-id');
  }

  try {
    const lead = await Contact.findById(id);
    if (!lead) {
      return res.redirect('/admin/leads?notice=not-found');
    }

    res.render('admin/lead-detail', {
      meta: { title: `${lead.full_name} | Graham Construction Admin` },
      admin: { id: req.session.adminId, name: req.session.adminName, email: req.session.adminEmail, role: req.session.adminRole },
      lead,
      notice: req.query.notice || null,
    });
  } catch (err) {
    console.error('❌ Lead detail load failed:', err.message);
    res.redirect('/admin/leads?notice=load-error');
  }
};

export const updateLeadStatus = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { status } = req.body;
  const validStatuses = ['new', 'contacted', 'quoted', 'closed'];

  if (!Number.isInteger(id) || !validStatuses.includes(status)) {
    return res.redirect('/admin/leads?notice=invalid-update');
  }

  try {
    await Contact.updateStatus(id, status);
    res.redirect(`/admin/leads/${id}?notice=updated`);
  } catch (err) {
    console.error('❌ Status update failed:', err.message);
    res.redirect(`/admin/leads/${id}?notice=update-failed`);
  }
};

// ----------------------------------------------------------
// Polling endpoint for the sidebar "new leads" badge — cheap,
// JSON-only, called every ~20s from public/js/admin.js.
// ----------------------------------------------------------
export const apiLeadCount = async (req, res) => {
  try {
    const count = await Contact.countNew();
    res.json({ newCount: count });
  } catch (err) {
    res.status(500).json({ error: 'Could not fetch lead count.' });
  }
};

// ==========================================================
// Password reset
// ==========================================================

export const forgotPasswordValidationRules = [
  body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
];

export const renderForgotPassword = (req, res) => {
  res.render('admin/forgot-password', {
    meta: { title: 'Reset Password | Graham Construction Admin' },
    error: null,
    sent: false,
    email: '',
  });
};

export const handleForgotPassword = async (req, res) => {
  const errors = validationResult(req);
  const { email = '' } = req.body;

  if (!errors.isEmpty()) {
    return res.status(422).render('admin/forgot-password', {
      meta: { title: 'Reset Password | Graham Construction Admin' },
      error: errors.array()[0].msg,
      sent: false,
      email,
    });
  }

  // Always show the same "check your email" result whether or not the
  // account exists — telling a visitor "that email isn't registered"
  // is a user-enumeration leak (it tells an attacker which emails to
  // target). The actual email only goes out if the account is real.
  try {
    const result = await Admin.setResetToken(email);
    if (result) {
      const resetUrl = `${process.env.SITE_URL || ''}/admin/reset-password/${result.rawToken}`;
      await sendPasswordResetEmail({ to: result.admin.email, resetUrl, fullName: result.admin.full_name });
    }
  } catch (err) {
    console.error('❌ Forgot-password error:', err.message);
    // Still show the generic success screen — don't leak internal errors either.
  }

  res.render('admin/forgot-password', {
    meta: { title: 'Reset Password | Graham Construction Admin' },
    error: null,
    sent: true,
    email,
  });
};

export const renderResetPassword = async (req, res) => {
  try {
    const admin = await Admin.findByValidResetToken(req.params.token);
    if (!admin) {
      return res.render('admin/reset-password', {
        meta: { title: 'Reset Password | Graham Construction Admin' },
        error: 'This reset link is invalid or has expired. Please request a new one.',
        token: null,
      });
    }
    res.render('admin/reset-password', {
      meta: { title: 'Reset Password | Graham Construction Admin' },
      error: null,
      token: req.params.token,
    });
  } catch (err) {
    console.error('❌ Reset-password page error:', err.message);
    res.render('admin/reset-password', {
      meta: { title: 'Reset Password | Graham Construction Admin' },
      error: 'Something went wrong. Please try again.',
      token: null,
    });
  }
};

export const resetPasswordValidationRules = [
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters.'),
  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error('Passwords do not match.');
    }
    return true;
  }),
];

export const handleResetPassword = async (req, res) => {
  const { token } = req.params;
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(422).render('admin/reset-password', {
      meta: { title: 'Reset Password | Graham Construction Admin' },
      error: errors.array()[0].msg,
      token,
    });
  }

  try {
    const admin = await Admin.findByValidResetToken(token);
    if (!admin) {
      return res.render('admin/reset-password', {
        meta: { title: 'Reset Password | Graham Construction Admin' },
        error: 'This reset link is invalid or has expired. Please request a new one.',
        token: null,
      });
    }

    const passwordHash = await bcrypt.hash(req.body.password, 12);
    await Admin.clearResetTokenAndSetPassword(admin.id, passwordHash);

    res.render('admin/login', {
      meta: { title: 'Admin Login | Graham Construction' },
      error: null,
      email: admin.email,
      notice: 'Password updated. You can now log in.',
    });
  } catch (err) {
    console.error('❌ Reset-password submit error:', err.message);
    res.status(500).render('admin/reset-password', {
      meta: { title: 'Reset Password | Graham Construction Admin' },
      error: 'Something went wrong. Please try again.',
      token,
    });
  }
};

// ==========================================================
// Team management (owner-only invite/remove; any admin can view)
// ==========================================================

export const renderTeam = async (req, res) => {
  try {
    const admins = await Admin.list();
    res.render('admin/team', {
      meta: { title: 'Team | Graham Construction Admin' },
      admin: { id: req.session.adminId, name: req.session.adminName, email: req.session.adminEmail, role: req.session.adminRole },
      admins,
      notice: req.query.notice || null,
      error: null,
    });
  } catch (err) {
    console.error('❌ Team list load failed:', err.message);
    res.render('admin/team', {
      meta: { title: 'Team | Graham Construction Admin' },
      admin: { id: req.session.adminId, name: req.session.adminName, email: req.session.adminEmail, role: req.session.adminRole },
      admins: [],
      notice: null,
      error: 'Could not load the team list — check the database connection.',
    });
  }
};

export const inviteValidationRules = [
  body('fullName').trim().notEmpty().withMessage('Please enter a name.').isLength({ max: 120 }),
  body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
  body('role').isIn(['owner', 'admin']).withMessage('Invalid role.'),
];

export const handleInviteAdmin = async (req, res) => {
  // Only owners can grow the team — an 'admin' role can view the
  // team page but not add or remove anyone from it.
  if (req.session.adminRole !== 'owner') {
    return res.redirect('/admin/team?notice=forbidden');
  }

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.redirect('/admin/team?notice=invalid-invite');
  }

  const { fullName, email, role } = req.body;

  try {
    const existing = await Admin.findByEmail(email);
    if (existing) {
      return res.redirect('/admin/team?notice=already-exists');
    }

    const { admin, rawToken } = await Admin.invite({ fullName, email, role });
    const resetUrl = `${process.env.SITE_URL || ''}/admin/reset-password/${rawToken}`;
    await sendAdminInviteEmail({
      to: admin.email,
      resetUrl,
      fullName: admin.full_name,
      invitedByName: req.session.adminName,
    });

    res.redirect('/admin/team?notice=invited');
  } catch (err) {
    console.error('❌ Invite admin failed:', err.message);
    res.redirect('/admin/team?notice=invite-failed');
  }
};

export const handleRemoveAdmin = async (req, res) => {
  if (req.session.adminRole !== 'owner') {
    return res.redirect('/admin/team?notice=forbidden');
  }

  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) {
    return res.redirect('/admin/team?notice=invalid-id');
  }

  if (id === req.session.adminId) {
    return res.redirect('/admin/team?notice=cannot-remove-self');
  }

  try {
    const total = await Admin.count();
    if (total <= 1) {
      return res.redirect('/admin/team?notice=last-admin');
    }
    await Admin.remove(id);
    res.redirect('/admin/team?notice=removed');
  } catch (err) {
    console.error('❌ Remove admin failed:', err.message);
    res.redirect('/admin/team?notice=remove-failed');
  }
};
