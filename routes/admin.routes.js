// ==========================================================
// routes/admin.routes.js
// All /admin/* routes. Every route except login/forgot/reset-
// password is protected by requireAdminAuth. Login and password-
// reset requests are both rate-limited to blunt brute-force and
// email-bombing respectively.
// ==========================================================

import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAdminAuth, redirectIfAuthenticated } from '../middleware/auth.middleware.js';
import { verifyCsrfToken } from '../middleware/csrf.middleware.js';
import {
  loginValidationRules,
  renderLoginPage,
  handleLogin,
  handleLogout,
  renderDashboard,
  renderLeadsList,
  renderLeadDetail,
  updateLeadStatus,
  apiLeadCount,
  forgotPasswordValidationRules,
  renderForgotPassword,
  handleForgotPassword,
  renderResetPassword,
  resetPasswordValidationRules,
  handleResetPassword,
  renderTeam,
  inviteValidationRules,
  handleInviteAdmin,
  handleRemoveAdmin,
} from '../controllers/admin.controller.js';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many login attempts. Please try again in a few minutes.',
  standardHeaders: true,
  legacyHeaders: false,
});

const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5, // prevents using the reset form to spam an inbox
  message: 'Too many reset requests. Please try again in a few minutes.',
  standardHeaders: true,
  legacyHeaders: false,
});

// ---------- Auth ----------
router.get('/admin/login', redirectIfAuthenticated, renderLoginPage);
router.post('/admin/login', loginLimiter, redirectIfAuthenticated, verifyCsrfToken, loginValidationRules, handleLogin);
router.post('/admin/logout', requireAdminAuth, verifyCsrfToken, handleLogout);

// ---------- Password reset ----------
router.get('/admin/forgot-password', redirectIfAuthenticated, renderForgotPassword);
router.post(
  '/admin/forgot-password',
  forgotPasswordLimiter,
  redirectIfAuthenticated,
  verifyCsrfToken,
  forgotPasswordValidationRules,
  handleForgotPassword
);
router.get('/admin/reset-password/:token', redirectIfAuthenticated, renderResetPassword);
router.post(
  '/admin/reset-password/:token',
  redirectIfAuthenticated,
  verifyCsrfToken,
  resetPasswordValidationRules,
  handleResetPassword
);

// ---------- Dashboard ----------
router.get('/admin', requireAdminAuth, renderDashboard);

// ---------- Leads ----------
router.get('/admin/leads', requireAdminAuth, renderLeadsList);
router.get('/admin/leads/:id', requireAdminAuth, renderLeadDetail);
router.post('/admin/leads/:id/status', requireAdminAuth, verifyCsrfToken, updateLeadStatus);

// ---------- Team management ----------
router.get('/admin/team', requireAdminAuth, renderTeam);
router.post('/admin/team', requireAdminAuth, verifyCsrfToken, inviteValidationRules, handleInviteAdmin);
router.post('/admin/team/:id/remove', requireAdminAuth, verifyCsrfToken, handleRemoveAdmin);

// ---------- Polling API (used by the sidebar "new leads" badge) ----------
router.get('/admin/api/lead-count', requireAdminAuth, apiLeadCount);

export default router;
