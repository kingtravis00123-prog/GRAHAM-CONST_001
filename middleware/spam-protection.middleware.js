// ==========================================================
// middleware/spam-protection.middleware.js
// Two lightweight, dependency-free anti-spam checks for the
// public contact form. Combined with the existing IP rate limit
// (routes/contact.routes.js), this catches the overwhelming
// majority of automated form spam without adding a reCAPTCHA/
// hCaptcha dependency or API key — see README for how to add
// one later if spam gets more sophisticated than this stops.
//
// 1. Honeypot field: a form field that's invisible to real users
//    (see .visually-hidden-field in style.css) but visible to
//    most bots, which fill in every field they find. A human
//    will never populate it; anything that does is a bot.
//
// 2. Timing trap: a hidden timestamp set when the form was
//    rendered. Bots frequently submit within milliseconds of
//    fetching the page — no human reads and fills a multi-field
//    form that fast. Real users get generous slack (2 seconds).
//
// Both checks fail "closed but quiet": a detected bot gets the
// same success screen a real submission would (see
// contact.controller.js) rather than an error — this avoids
// teaching the bot what tripped the filter, and avoids retries
// that would just hit the rate limiter instead.
// ==========================================================

const MIN_SUBMIT_TIME_MS = 2000;

export const attachSpamTrapFields = (req, res, next) => {
  res.locals.spamTrap = {
    honeypotFieldName: 'company_site', // deliberately generic/plausible-looking name
    formRenderedAt: Date.now(),
  };
  next();
};

export const detectSpam = (req, res, next) => {
  const honeypotValue = req.body.company_site;
  const renderedAt = Number(req.body.formRenderedAt);
  const elapsed = Number.isFinite(renderedAt) ? Date.now() - renderedAt : null;

  const honeypotTripped = typeof honeypotValue === 'string' && honeypotValue.trim().length > 0;
  const submittedTooFast = elapsed === null || elapsed < MIN_SUBMIT_TIME_MS;

  if (honeypotTripped || submittedTooFast) {
    console.warn(
      `🛑 Blocked likely-bot contact submission from ${req.ip} ` +
      `(honeypot: ${honeypotTripped}, elapsed: ${elapsed === null ? 'missing' : `${elapsed}ms`})`
    );
    // Pretend success — see file header for why.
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
  }

  next();
};
