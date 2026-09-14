// ==========================================================
// routes/contact.routes.js
// POST route for the contact / quote-request form.
// Layered protection, cheapest checks first:
//   1. IP rate limit (express-rate-limit)
//   2. CSRF token (proves the request came from our own form)
//   3. Honeypot + timing trap (catches most bots — see
//      middleware/spam-protection.middleware.js)
//   4. express-validator field validation
// ==========================================================

import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { verifyCsrfToken } from '../middleware/csrf.middleware.js';
import { attachSpamTrapFields, detectSpam } from '../middleware/spam-protection.middleware.js';
import { contactValidationRules, submitContactForm } from '../controllers/contact.controller.js';

const router = Router();

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 submissions per IP per window
  message: 'Too many submissions from this device. Please try again in a few minutes.',
  standardHeaders: true,
  legacyHeaders: false,
});

router.post(
  '/contact',
  contactLimiter,
  verifyCsrfToken,
  attachSpamTrapFields, // fresh trap fields in case this request re-renders the form (validation failure)
  detectSpam, // checks the trap fields SUBMITTED with this request, not the fresh ones above
  contactValidationRules,
  submitContactForm
);

export default router;
