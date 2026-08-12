// ==========================================================
// middleware/csrf.middleware.js
// Hand-rolled CSRF protection (synchronizer token pattern), not
// the `csurf` package — csurf has been deprecated/unmaintained
// for years and has known issues; this is ~40 lines and does
// exactly what's needed, using the session store we already have.
//
// How it works:
// 1. attachCsrfToken runs on every request. If the session doesn't
//    have a token yet, it generates one and stores it server-side
//    in the session. The token is exposed to views as
//    `res.locals.csrfToken` so forms can embed it in a hidden
//    input.
// 2. verifyCsrfToken runs on state-changing routes (POST/PUT/
//    PATCH/DELETE) and rejects the request unless the token in
//    the submitted body matches the one in the session — proving
//    the request came from a page this server actually rendered,
//    not a malicious third-party site tricking a logged-in
//    browser into submitting a form.
// ==========================================================

import crypto from 'node:crypto';

export const attachCsrfToken = (req, res, next) => {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }
  res.locals.csrfToken = req.session.csrfToken;
  next();
};

export const verifyCsrfToken = (req, res, next) => {
  const submitted = req.body?._csrf;
  const expected = req.session?.csrfToken;

  const valid =
    typeof submitted === 'string' &&
    typeof expected === 'string' &&
    submitted.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(submitted), Buffer.from(expected));

  if (!valid) {
    console.warn(`⚠️  CSRF check failed on ${req.method} ${req.originalUrl} from ${req.ip}`);
    return res.status(403).send('Form expired or invalid. Please go back, refresh the page, and try again.');
  }

  next();
};
