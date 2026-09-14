-- ==========================================================
-- GRAHAM CONSTRUCTION — Supabase schema + Row Level Security
--
-- HOW TO RUN THIS:
-- Supabase deliberately does not let client libraries execute
-- arbitrary SQL (that would defeat the purpose of RLS). Run this
-- once, manually:
--   Supabase Dashboard → your project → SQL Editor → New Query
--   → paste this whole file → Run
--
-- Safe to re-run — every statement is idempotent
-- (CREATE TABLE IF NOT EXISTS / DROP POLICY IF EXISTS, etc.).
-- ==========================================================

-- ---------- contacts ----------
-- One row per quote request submitted through the public
-- contact form. This is the table the admin dashboard reads.
CREATE TABLE IF NOT EXISTS contacts (
  id            BIGSERIAL PRIMARY KEY,
  full_name     VARCHAR(120) NOT NULL,
  email         VARCHAR(160) NOT NULL,
  phone         VARCHAR(32)  NOT NULL,
  project_type  VARCHAR(40)  NOT NULL DEFAULT 'other',
  budget_range  VARCHAR(20)  NOT NULL DEFAULT 'not-sure',
  message       TEXT         NOT NULL,
  status        VARCHAR(20)  NOT NULL DEFAULT 'new',
  source        VARCHAR(60)  NOT NULL DEFAULT 'website-contact-form',
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT contacts_status_check
    CHECK (status IN ('new', 'contacted', 'quoted', 'closed'))
);

CREATE INDEX IF NOT EXISTS idx_contacts_created_at ON contacts (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contacts_status ON contacts (status);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_contacts_updated_at ON contacts;
CREATE TRIGGER trg_contacts_updated_at
  BEFORE UPDATE ON contacts
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- RLS: locked down by default. The admin dashboard uses the
-- service_role key, which bypasses RLS entirely — these policies
-- only matter for the public-facing anon key (used for the
-- contact form insert as defense-in-depth; see config/supabase.js).
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public can insert leads" ON contacts;
CREATE POLICY "public can insert leads"
  ON contacts FOR INSERT
  TO anon
  WITH CHECK (true);

-- Deliberately NO select/update/delete policy for `anon` — the
-- public key can create leads but never read or modify them.
-- The admin dashboard reads/writes via the service_role key,
-- which is unaffected by RLS.

-- ---------- admins ----------
-- Admin dashboard users. Passwords are bcrypt hashes — never
-- plaintext. Managed via `npm run seed` / `npm run reset-password`.
CREATE TABLE IF NOT EXISTS admins (
  id                       BIGSERIAL PRIMARY KEY,
  full_name                VARCHAR(120) NOT NULL,
  email                    VARCHAR(160) UNIQUE NOT NULL,
  password_hash            TEXT NOT NULL,
  role                     VARCHAR(20) NOT NULL DEFAULT 'admin',
  last_login_at            TIMESTAMPTZ,
  reset_token_hash         TEXT,
  reset_token_expires_at   TIMESTAMPTZ,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT admins_role_check CHECK (role IN ('owner', 'admin'))
);

CREATE INDEX IF NOT EXISTS idx_admins_reset_token ON admins (reset_token_hash);

-- RLS: no public access at all — not even INSERT. Only the
-- service_role key (server-side only) can touch this table.
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
-- (No policies created for `anon`/`authenticated` = fully locked
-- for those roles. service_role bypasses RLS regardless.)

-- ---------- sessions ----------
-- Backs express-session (see lib/supabase-session-store.js).
-- Supabase's REST API can't run a background TTL sweep for us,
-- so server.js runs a periodic cleanup DELETE on expired rows.
CREATE TABLE IF NOT EXISTS sessions (
  sid     TEXT PRIMARY KEY,
  sess    JSONB NOT NULL,
  expire  TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_expire ON sessions (expire);

ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
-- No policies = locked to service_role only, same as admins.
