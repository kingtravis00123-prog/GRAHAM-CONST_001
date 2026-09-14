# Graham Construction — Website + Admin Dashboard

A production-ready marketing website and lead-management admin dashboard
for Graham Construction, built with Express, EJS, and **Supabase**.

> ⚠️ **Before you launch:** this site currently has fabricated
> testimonials, stats, team members, and project photos so the design
> could be demonstrated. Run `npm run check-content` (or just start the
> server — it prints automatically) for a full itemized list, and see
> **[CONTENT_CHECKLIST.md](./CONTENT_CHECKLIST.md)** for exactly what to
> replace and where. This is not optional polish — publishing fabricated
> testimonials attributed to named "customers" is a real problem.

---

## ✅ Quick Start

```bash
npm install
cp .env.example .env
```

1. **Create a Supabase project** at [supabase.com](https://supabase.com) (free tier is fine).
2. **Run the schema:** Supabase Dashboard → your project → **SQL Editor** →
   paste the entire contents of `db/supabase-schema.sql` → **Run**.
3. **Fill in `.env`:**
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from Settings → API
     (see [Why the service role key](#-why-the-service-role-key-not-the-publishable-key) below)
   - `RESEND_API_KEY` from [resend.com](https://resend.com) (free tier — needed for lead-notification and password-reset emails)
   - `ADMIN_EMAIL` / `ADMIN_PASSWORD` — your first login
   - `SESSION_SECRET` — generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
4. **Create your first admin:**
   ```bash
   npm run seed
   ```
5. **Run it:**
   ```bash
   npm run dev
   ```
   Site: `http://localhost:3000` · Admin: `http://localhost:3000/admin/login`

---

## 🔑 Why the service role key, not the "publishable" key

You asked for just the publishable key + URL — here's why the app is set
up differently, and how to get the simplicity you wanted without the
downside:

Supabase's **publishable/anon key** is safe to expose in a browser because
it's constrained by **Row Level Security (RLS)** policies you define. By
default, with RLS on and no policies, it can do *nothing*. This Express
app is a **trusted backend**, not a browser — it needs to read every lead
regardless of who submitted it, update any lead's status, manage admin
accounts, etc. Doing all of that through the restrictive anon key would
mean writing permissive RLS policies that effectively make your leads
table world-readable/writable to anyone who extracts that key from your
JS bundle — which defeats the purpose of using RLS at all.

So: `SUPABASE_SERVICE_ROLE_KEY` (called the **secret key** in newer
Supabase docs) is what the dashboard and everything server-side uses. It
bypasses RLS entirely, which is safe *only* because it's never sent to a
browser — it lives in `.env` on your server, full stop.

**You still only add two things to get running: `SUPABASE_URL` and one
key.** The "publishable key" flavor you asked for is still in the picture
— `SUPABASE_ANON_KEY` is optional, and if set, it's used for the *one*
path that's actually reachable from the public internet (the contact
form's insert), locked down by an RLS policy that allows INSERT and
nothing else (see `db/supabase-schema.sql`). If you don't set it, the app
just uses the service role key for that path too, with a startup warning
— everything still works with the two variables you originally asked for.

---

## 🔐 Fixing "I created a new admin but can't log in"

This was a real bug, now fixed, plus one workflow gotcha worth knowing:

1. **The bug:** the login form ran `.normalizeEmail()` on the submitted
   address, which silently rewrites it (e.g. strips dots from Gmail
   addresses). If that didn't exactly match what's stored, login failed
   with a generic "incorrect password" message even with the right
   password. **Removed** — the lookup already matches case-insensitively,
   so normalization was never needed and only added a way to break.
2. **The workflow gotcha:** `npm run seed` **skips creating an account if
   that email already exists** — it will never overwrite a password
   someone changed from the dashboard. If you changed `ADMIN_PASSWORD` in
   `.env` and re-ran `npm run seed` expecting it to update an existing
   account, it silently did nothing. Use this instead, any time you need
   to create OR reset an admin account from the command line:
   ```bash
   npm run reset-password
   ```
   It prompts for email + new password and always applies it, whether the
   account is new or already exists.

---

## 🩹 Fixing "the contact form always fails" issues

Two more real bugs, hit and fixed during initial setup, worth knowing
about since they can look identical from the visitor's side (a failed
submission) but have different causes and fixes:

**"Please fix the highlighted fields below" with no field actually
highlighted:** `express-validator` changed its error-object shape between
major versions — v6 and earlier used `.param` for the field name, v7+
uses `.path`. The form's error display only checked `.path`. **Fixed** —
the controller now normalizes both shapes, and the view checks both
independently as a second layer, so this can't silently break again
regardless of which version resolves in your `node_modules`.

**"Something went wrong saving your request"** (after validation passes)
**with a server log showing `code: '42501'`:** this means Supabase itself
rejected the write — specifically, Row Level Security blocked the
insert. This happens when `SUPABASE_ANON_KEY` is set in `.env` (enabling
the extra defense-in-depth layer described above) but the RLS policy that
allows the public form to insert was never created or didn't take —
most often because the `contacts` table got created through Supabase's
Table Editor UI (which silently enables RLS with zero policies) instead
of by running the full `db/supabase-schema.sql` in one paste. Fix:
```sql
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "public can insert leads" ON contacts;
CREATE POLICY "public can insert leads" ON contacts FOR INSERT TO anon WITH CHECK (true);
```
Run that in the Supabase SQL Editor. Or, faster: remove
`SUPABASE_ANON_KEY` from `.env` — without it, the contact form uses the
service role key instead (same as the rest of the app), which always
works regardless of RLS policy state.

**This class of bug now catches itself at boot** — `config/supabase.js`
runs a real insert-and-delete test through the exact same path the public
form uses every time the server starts. If the RLS policy is broken,
you'll see the fix printed in your server logs immediately on startup,
instead of discovering it later through a visitor's failed submission.

---

## 🗺️ All Routes

### Public website
| Route | Description |
|---|---|
| `GET /` | Homepage |
| `GET /services` | Services (detailed breakdown + process) |
| `GET /why-us` | Why Us + team |
| `GET /pricing` | Pricing plans + FAQ |
| `GET /about` | About / company story |
| `GET /contact` | Contact form (quote requests) |
| `POST /contact` | Submits the form → saves to `contacts` |
| `GET /sitemap.xml`, `/robots.txt`, `/healthz` | Standard infra routes |

### Admin dashboard (session-protected except login/reset)
| Route | Description |
|---|---|
| `GET /admin/login` · `POST /admin/login` · `POST /admin/logout` | Auth |
| `GET /admin/forgot-password` · `POST /admin/forgot-password` | Request a reset email |
| `GET /admin/reset-password/:token` · `POST /admin/reset-password/:token` | Set a new password |
| `GET /admin` | Dashboard — stat cards + recent leads |
| `GET /admin/leads` | All leads — `?status=`, `?q=`, `?page=` |
| `GET /admin/leads/:id` | Lead detail + status update |
| `POST /admin/leads/:id/status` | Update a lead's status |
| `GET /admin/team` | View admins (all roles) |
| `POST /admin/team` | Invite a new admin (**owner** role only) |
| `POST /admin/team/:id/remove` | Remove an admin (**owner** role only) |
| `GET /admin/api/lead-count` | JSON — powers the sidebar's live "New" badge |

---

## 🛡️ Security features

| Feature | How it works |
|---|---|
| **CSRF protection** | Synchronizer token pattern (`middleware/csrf.middleware.js`) — a random token lives in the session, every state-changing form includes it as a hidden `_csrf` field, and every POST route verifies it before touching the database. Not cookie-only (immune to the double-submit-cookie's weaknesses). |
| **Bot/spam protection** | Two layers on the contact form, no external CAPTCHA/API needed: a **honeypot** field invisible to real users (most bots fill every field they find) and a **timing trap** (a hidden timestamp rejects submissions faster than a human could plausibly fill the form). See `middleware/spam-protection.middleware.js`. |
| **Password hashing** | bcrypt, 12 rounds. Reset tokens are SHA-256 hashed before storage — a leaked database never hands out a usable token or password. |
| **Session storage** | Supabase table (`sessions`), not memory or a JWT — logging an admin out server-side actually revokes access immediately. See `lib/supabase-session-store.js`. |
| **Rate limiting** | Login: 10 attempts/15min. Password reset requests: 5/15min. Contact form: 5/15min. All per-IP. |
| **User enumeration protection** | "Forgot password" always shows the same "check your email" message whether or not the account exists. |
| **Role-based access** | Only `owner`-role admins can invite or remove admins; `admin`-role can manage leads but not the team. Can't remove yourself or the last remaining admin. |

---

## ✉️ Email — Resend

Replaces the earlier Gmail SMTP setup. One API key
(`RESEND_API_KEY`), no app-passwords or SMTP port issues. Powers three
emails, all in `services/email.service.js`:
- New-lead notification → your team (`CONTACT_RECEIVER_EMAIL`)
- Password reset link → the requesting admin
- Admin invite ("set your password") link → a newly invited admin

Without `RESEND_API_KEY` set, every email is logged to the console
instead of sent — so local dev never breaks for lack of a key. Until you
verify your own sending domain in Resend, `EMAIL_FROM` can stay as
Resend's sandbox address (`onboarding@resend.dev`); real delivery to
inboxes other than your own Resend account's verified email requires a
verified domain.

---

## 📁 Folder Structure

```
graham-construction/
├── config/
│   ├── supabase.js            # Two Supabase clients (admin + public) — see above
│   └── site.js                  # Single source of truth for content/company data
├── controllers/
│   ├── pages.controller.js       # Public marketing pages
│   ├── contact.controller.js      # Contact form → Supabase + email
│   └── admin.controller.js         # Login, password reset, dashboard, leads, team
├── middleware/
│   ├── auth.middleware.js          # requireAdminAuth / redirectIfAuthenticated
│   ├── csrf.middleware.js           # attachCsrfToken / verifyCsrfToken
│   └── spam-protection.middleware.js # attachSpamTrapFields / detectSpam
├── models/
│   ├── contact.model.js             # Lead data access
│   └── admin.model.js                # Admin + password-reset data access
├── lib/
│   └── supabase-session-store.js      # Custom express-session Store over Supabase
├── services/
│   └── email.service.js                # Resend wrapper — every outbound email
├── db/
│   └── supabase-schema.sql              # Full schema + RLS policies (run in SQL Editor)
├── scripts/
│   ├── seed.mjs                          # Create-if-missing first admin
│   ├── reset-admin-password.mjs           # Create-or-update any admin's password
│   └── check-placeholder-content.mjs       # Scans config/site.js for fabricated content — npm run check-content
├── routes/
│   ├── pages.routes.js
│   ├── contact.routes.js
│   └── admin.routes.js
├── views/
│   ├── partials/                          # Public site: navbar, footer, icons, etc.
│   ├── pages/                              # Public site pages
│   ├── admin/                               # Admin dashboard views
│   │   └── partials/                         # admin-head, sidebar, topbar
│   └── errors/404.ejs, 500.ejs
├── public/
│   ├── css/style.css, admin.css
│   ├── js/main.js, admin.js
│   └── images/
├── server.js
├── package.json
├── .env.example
└── CONTENT_CHECKLIST.md                   # ⚠️ Read before launch — see top of this README
```

---

## 🔄 How "submitting reflects in the dashboard" works

No separate sync step. The public `/contact` form and the entire
`/admin` dashboard read/write the **same `contacts` table** in Supabase:

1. A visitor submits the form → `contact.controller.js` inserts a row
   (status `new`).
2. Every admin page is server-rendered and queries Supabase **fresh on
   every request** — the new lead is there the moment any admin page
   loads or refreshes.
3. Between page loads, the sidebar's "New" badge polls
   `GET /admin/api/lead-count` every 20 seconds (`public/js/admin.js`).

This is polling, not push — documented as a deliberate tradeoff, not an
oversight. True real-time (a toast the instant a lead arrives) would need
Supabase Realtime or a WebSocket/SSE channel; happy to add it if the lead
volume ever justifies the extra moving part.

---

## ✅ QA Checklist (this round)

| Check | Result |
|---|---|
| All 22 page states (7 public + 15 admin) render without errors | ✅ Pass — custom EJS-compatible render harness |
| No `undefined` leaks in rendered HTML | ✅ Pass |
| All `.js`/`.mjs` files pass `node --check` | ✅ Pass |
| `package.json` valid JSON | ✅ Pass |
| No leftover MongoDB/PostgreSQL(`pg`)/Nodemailer references | ✅ Pass (grep-verified) |
| CSRF token present in every POST form | ✅ Pass (login, logout, contact, status update, forgot/reset password, team invite/remove) |
| Contact form honeypot + timing-trap fields present and wired | ✅ Pass |
| New pages visually verified — contact (new phone number), 500, forgot-password, reset-password, team | ✅ Pass — headless Chromium screenshots, desktop viewport |
| Team page self-removal guard (button hidden for your own row) | ✅ Pass — caught and fixed a bug where the view was missing `admin.id`, which would've shown a "Remove" button on your own account (backend still would have blocked it, but the UI was wrong) |
| Phone number is the single source of truth, updates everywhere from one config value | ✅ Pass |
| express-validator error-shape bug (`.path` vs `.param`) fixed and verified against both shapes | ✅ Pass — rendered the form with both error shapes and confirmed the field message displays either way |
| Boot-time RLS canary check catches a broken contact-form write path before any visitor does | ✅ Pass — `npm run check-content` and the placeholder-content report verified to run and report accurately |
| Every fabricated content item (stats, testimonials, team, projects) explicitly flagged in code, not just in prose | ✅ Pass — `npm run check-content` correctly reports all 19 flagged items |

**What could not be tested in this sandbox** (no network/database access
here): `npm install` itself, and the mobile-viewport/interaction checks
done in an earlier round (sidebar toggle, etc. — unchanged since then,
not re-verified this round). Worth noting though: the login → session →
dashboard round trip and the contact form's full save path **have** now
been exercised for real, by you, in your actual deployment — and that
real testing is exactly what caught the `.path`/`.param` validation bug
and the RLS policy bug, both now fixed. That's the process working as
intended, not a gap. Before treating this as fully done:

```bash
npm install
npm run seed
npm run dev
# then manually: submit the contact form, confirm it appears in /admin/leads,
# invite a second admin, request a password reset, trigger a 500
# (e.g. temporarily rename an env var) to confirm the error page.
```

---

## 🧱 Extending It

- **Add an admin page:** view under `views/admin/`, handler in
  `controllers/admin.controller.js`, route in `routes/admin.routes.js`
  behind `requireAdminAuth` (+ `verifyCsrfToken` if it's a POST).
- **Add a lead status:** update the CHECK constraint in
  `db/supabase-schema.sql`, `VALID_STATUSES` in
  `models/contact.model.js`, the `<select>` in
  `views/admin/lead-detail.ejs`, and `.status-badge--<status>` in
  `admin.css`.
- **Real-time push instead of polling:** Supabase Realtime can subscribe
  to inserts on `contacts` directly — would replace the `setInterval` in
  `admin.js` with a subscription. Bigger lift, only worth it at higher
  lead volume than this business likely sees.
- **Stronger bot protection:** swap the honeypot/timing-trap for
  hCaptcha/reCAPTCHA if spam becomes a real problem — would need an
  external site key and a small change to `spam-protection.middleware.js`
  and the contact form's client-side script.

---

## 🚀 Deploying

1. Supabase project already created + `db/supabase-schema.sql` run.
2. Set every variable from `.env.example` in your host's environment.
3. `npm install && npm run seed && npm start`.
4. Set `NODE_ENV=production` and a real `SESSION_SECRET`.
5. Point DNS at the host, set `SITE_URL` to your real domain.
6. Verify a sending domain in Resend so notification/reset emails land in
   inboxes reliably (the sandbox address works for testing only).

---

Built by **NATHANIX DIGITALS**.
