// ==========================================================
// controllers/contact.controller.js
// Handles quote-request submissions from the public contact form.
//
// Defensive by design:
// - Works with or without RESEND_API_KEY configured — falls back
//   to console logging so nothing ever silently fails in dev.
// - Returns validation errors back to the same view instead of
//   a blank error page, so the user never loses their input.
// - A saved lead is IMMEDIATELY visible in the admin dashboard on
//   its next page load/poll — the dashboard reads live from the
//   same `contacts` table this controller writes to.
// ==========================================================

import { body, validationResult } from 'express-validator';
import Contact from '../models/contact.model.js';
import { sendNewLeadNotification } from '../services/email.service.js';

// express-validator's error-object shape changed between major
// versions: v6 and earlier used `.param` for the field name, v7+
// uses `.path`. Relying on only one silently breaks per-field error
// display if a different version ever resolves (lockfile drift,
// caret-range resolution, etc.) — the generic "fix the highlighted
// fields" banner would still show (since that only checks "are there
// any errors"), but no field would actually get flagged, since the
// lookup key wouldn't exist on the error objects. Normalizing once,
// here, means the view never has to care which version is installed.
const normalizeValidationErrors = (errors) =>
  errors.array().map((e) => ({ path: e.path ?? e.param ?? 'form', msg: e.msg }));

// ----------------------------------------------------------
// Validation rules — reused by the route as middleware.
// ----------------------------------------------------------
export const contactValidationRules = [
  body('fullName').trim().notEmpty().withMessage('Please enter your full name.').isLength({ max: 120 }),
  body('email').trim().isEmail().withMessage('Please enter a valid email address.').normalizeEmail(),
  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Please enter a phone number.')
    .matches(/^[0-9+()\-\s]{7,20}$/)
    .withMessage('Please enter a valid phone number.'),
  body('projectType').trim().notEmpty().withMessage('Please select a project type.'),
  body('budgetRange').trim().notEmpty().withMessage('Please select a budget range.'),
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Please tell us a little about your project.')
    .isLength({ max: 4000 })
    .withMessage('Message is too long.'),
];

export const submitContactForm = async (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(422).render('pages/contact', {
      meta: {
        title: 'Get a Free Quote | Graham Construction',
        description: 'Request a free, no-obligation quote for your next construction project.',
        path: '/contact',
      },
      formData: req.body,
      errors: normalizeValidationErrors(errors),
      success: false,
    });
  }

  const { fullName, email, phone, projectType, budgetRange, message } = req.body;

  // 1. Persist to Supabase. This is the row the admin dashboard
  //    will show — a failure here is the only failure we treat as
  //    fatal, since it means the lead is genuinely lost.
  try {
    await Contact.create({ fullName, email, phone, projectType, budgetRange, message });
  } catch (err) {
    // Log everything Supabase gave us — err.code is almost always the
    // fastest way to know exactly what's wrong:
    //   42P01 = the "contacts" table doesn't exist (schema not run yet)
    //   42501 = RLS policy is blocking this insert
    //   PGRST301 / "Invalid API key" = wrong SUPABASE_URL/key in .env
    console.error('❌ Failed to save contact submission:', {
      message: err.message,
      code: err.code,
      details: err.details,
      hint: err.hint,
    });
    return res.status(500).render('pages/contact', {
      meta: {
        title: 'Get a Free Quote | Graham Construction',
        description: 'Request a free, no-obligation quote for your next construction project.',
        path: '/contact',
      },
      formData: req.body,
      errors: [{ path: 'form', msg: 'Something went wrong saving your request. Please try again or call us directly.' }],
      success: false,
    });
  }

  // 2. Email the team. Non-fatal — the lead is already safely in
  //    the database at this point, so a failed notification email
  //    should never make the visitor think their request failed.
  try {
    await sendNewLeadNotification({ fullName, email, phone, projectType, budgetRange, message });
  } catch (err) {
    console.error('❌ Failed to send new-lead notification email:', err.message);
  }

  return res.status(200).render('pages/contact', {
    meta: {
      title: 'Get a Free Quote | Graham Construction',
      description: 'Request a free, no-obligation quote for your next construction project.',
      path: '/contact',
    },
    formData: {},
    errors: [],
    success: true,
  });
};
