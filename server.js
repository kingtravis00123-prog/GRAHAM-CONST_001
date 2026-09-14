// ==========================================================
// server.js
// Application entry point.
//
// Boot order matters here:
// 1. Load env vars
// 2. Connect to Supabase (fails loudly if unreachable/unmigrated)
// 3. Configure Express (security, sessions, CSRF, parsing, static, views)
// 4. Mount routes (public site, then admin)
// 5. 404 + 500 handlers (must be LAST)
// ==========================================================

import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import session from 'express-session';

import connectDB, { supabaseAdmin } from './config/supabase.js';
import { printPlaceholderReport } from './scripts/check-placeholder-content.mjs';
import { SupabaseSessionStore } from './lib/supabase-session-store.js';
import { company, navLinks } from './config/site.js';
import { attachCsrfToken } from './middleware/csrf.middleware.js';
import pagesRoutes from './routes/pages.routes.js';
import contactRoutes from './routes/contact.routes.js';
import adminRoutes from './routes/admin.routes.js';
import { render404, render500 } from './controllers/pages.controller.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

// --- 1. Database -------------------------------------------------
await connectDB();
printPlaceholderReport();

// Behind a reverse proxy (Render, Railway, Heroku, nginx, etc.) this
// is required for secure cookies and correct client IPs (used by
// the rate limiters) to work at all.
if (isProduction) {
  app.set('trust proxy', 1);
}

// --- 2. View engine ------------------------------------------------
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// --- 3. Security & performance middleware ---------------------------
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https://images.unsplash.com'],
        frameSrc: ["'self'", 'https://www.google.com'],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        connectSrc: ["'self'"],
      },
    },
  })
);
app.use(compression());
app.use(morgan(isProduction ? 'combined' : 'dev'));

// --- 4. Body parsing -------------------------------------------------
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- 5. Sessions (backed by Supabase, not memory) -------------------
// See lib/supabase-session-store.js — a hand-rolled express-session
// Store that talks to a `sessions` table over the Supabase client,
// since there's no raw Postgres connection in this setup anymore.
const sessionStore = new SupabaseSessionStore(supabaseAdmin, SESSION_TTL_MS);

app.use(
  session({
    store: sessionStore,
    name: 'graham.sid',
    secret: process.env.SESSION_SECRET || 'dev-only-insecure-secret-change-me',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: isProduction, // requires HTTPS in production (set trust proxy above)
      sameSite: 'lax',
      maxAge: SESSION_TTL_MS,
    },
  })
);

if (!process.env.SESSION_SECRET && isProduction) {
  console.warn('⚠️  SESSION_SECRET is not set. Using an insecure default — set this before going live.');
}

// Supabase's REST API has no background TTL sweep for us, so sweep
// expired session rows ourselves on an interval instead.
setInterval(() => sessionStore.clearExpired(), 1000 * 60 * 30).unref(); // every 30 minutes

// --- 6. CSRF protection ------------------------------------------------
// Must come after sessions (tokens live in req.session) and before
// any route that renders a form or accepts a POST.
app.use(attachCsrfToken);

// --- 7. Static assets ---------------------------------------------------
app.use(
  express.static(path.join(__dirname, 'public'), {
    maxAge: isProduction ? '30d' : 0,
  })
);

// --- 8. Global template locals ---------------------------------------
app.use((req, res, next) => {
  res.locals.company = company;
  res.locals.navLinks = navLinks;
  res.locals.currentPath = req.path;
  res.locals.currentYear = new Date().getFullYear();
  next();
});

// --- 9. Routes ---------------------------------------------------------
app.use('/', pagesRoutes);
app.use('/', contactRoutes);
app.use('/', adminRoutes);

app.get('/healthz', (req, res) => res.status(200).json({ status: 'ok' }));

app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${process.env.SITE_URL || ''}/sitemap.xml`
  );
});

app.get('/sitemap.xml', (req, res) => {
  const base = process.env.SITE_URL || `${req.protocol}://${req.get('host')}`;
  const pages = ['/', '/services', '/why-us', '/pricing', '/about', '/contact'];
  const urls = pages
    .map((p) => `  <url><loc>${base}${p}</loc><changefreq>weekly</changefreq></url>`)
    .join('\n');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
});

// --- 10. 404 handler (must come after all real routes) -------------------
app.use(render404);

// --- 11. Central error handler (500) ---------------------------------
// Distinct from 404 — a database outage or a bug should never say
// "Page Not Found," which sends users and future-you looking in the
// wrong place entirely.
app.use((err, req, res, next) => {
  console.error('🔥 Unhandled error:', err);
  render500(req, res);
});

app.listen(PORT, () => {
  console.log(`🚀 Graham Construction site running at http://localhost:${PORT}`);
  console.log(`🔐 Admin dashboard at http://localhost:${PORT}/admin/login`);
});

export default app;
