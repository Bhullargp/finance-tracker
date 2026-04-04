-- Finance schema for masterdb
-- Run: psql -h 127.0.0.1 -U dispatch_user masterdb -f scripts/create-finance-schema.sql

CREATE SCHEMA IF NOT EXISTS finance;
SET search_path = finance;

-- ─── accounts ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS accounts (
  id          TEXT PRIMARY KEY,
  bank        TEXT NOT NULL,
  name        TEXT NOT NULL,
  type        TEXT NOT NULL,
  scope       TEXT NOT NULL DEFAULT 'personal',
  description TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─── bank_transactions ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS bank_transactions (
  id                 SERIAL PRIMARY KEY,
  account_id         TEXT REFERENCES accounts(id) ON DELETE SET NULL,
  date               TEXT NOT NULL,
  description        TEXT NOT NULL,
  debit              NUMERIC(12,2) DEFAULT 0,
  credit             NUMERIC(12,2) DEFAULT 0,
  balance            NUMERIC(12,2),
  category           TEXT,
  scope              TEXT DEFAULT 'uncategorized',
  hst_eligible       INTEGER DEFAULT 0,
  hst_amount         NUMERIC(12,2) DEFAULT 0,
  status             TEXT DEFAULT 'needs_review',
  notes              TEXT,
  uploaded_by        TEXT,
  receipt_path       TEXT,
  matched_expense_id TEXT,
  vendor             TEXT,
  created_at         TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (account_id, date, description, debit, credit)
);

CREATE INDEX IF NOT EXISTS idx_bt_date     ON bank_transactions(date);
CREATE INDEX IF NOT EXISTS idx_bt_account  ON bank_transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_bt_status   ON bank_transactions(status);
CREATE INDEX IF NOT EXISTS idx_bt_category ON bank_transactions(category);

-- ─── expenses ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS expenses (
  id               SERIAL PRIMARY KEY,
  date             TEXT NOT NULL,
  vendor           TEXT,
  amount           NUMERIC(12,2),
  category         TEXT,
  business_personal TEXT DEFAULT 'business',
  hst_amount       NUMERIC(12,2) DEFAULT 0,
  hst_claimable    INTEGER DEFAULT 0,
  t2125_line       INTEGER,
  flagged          INTEGER DEFAULT 0,
  flag_reason      TEXT,
  notes            TEXT,
  receipt_path     TEXT,
  source           TEXT DEFAULT 'manual',
  year             INTEGER,
  uploaded_by      TEXT DEFAULT 'OpenClaw',
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exp_date     ON expenses(date);
CREATE INDEX IF NOT EXISTS idx_exp_category ON expenses(category);
CREATE INDEX IF NOT EXISTS idx_exp_scope    ON expenses(business_personal);

-- ─── documents ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS documents (
  id           SERIAL PRIMARY KEY,
  name         TEXT NOT NULL,
  file_key     TEXT NOT NULL,
  file_url     TEXT,
  file_type    TEXT,
  file_size    INTEGER,
  storage      TEXT DEFAULT 'local',
  uploaded_by  TEXT DEFAULT 'Gurneet',
  uploaded_at  TIMESTAMPTZ DEFAULT NOW(),
  linked_tx_id INTEGER,
  doc_type     TEXT DEFAULT 'other',
  notes        TEXT
);

-- ─── subscriptions ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS subscriptions (
  id           SERIAL PRIMARY KEY,
  name         TEXT NOT NULL,
  amount       NUMERIC(12,2) NOT NULL,
  currency     TEXT DEFAULT 'CAD',
  frequency    TEXT DEFAULT 'monthly',
  next_billing TEXT,
  category     TEXT,
  scope        TEXT DEFAULT 'personal',
  hst_eligible INTEGER DEFAULT 0,
  active       INTEGER DEFAULT 1,
  vendor       TEXT,
  notes        TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ─── users ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL UNIQUE,
  color      TEXT DEFAULT '#6366F1',
  emoji      TEXT DEFAULT '👤',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── vendor_learning ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vendor_learning (
  id             SERIAL PRIMARY KEY,
  vendor_pattern TEXT NOT NULL,
  vendor_name    TEXT,
  category       TEXT NOT NULL,
  scope          TEXT DEFAULT 'business',
  t2125_line     INTEGER,
  hst_claimable  INTEGER DEFAULT 0,
  times_seen     INTEGER DEFAULT 1,
  confidence     NUMERIC(4,2) DEFAULT 1.0,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ─── hst_ledger ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS hst_ledger (
  id          SERIAL PRIMARY KEY,
  date        TEXT NOT NULL,
  type        TEXT NOT NULL,
  hst_amount  NUMERIC(12,2) NOT NULL,
  expense_id  INTEGER,
  description TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Seed default data ────────────────────────────────────────────────────────
INSERT INTO users (name, color, emoji) VALUES
  ('Gurneet', '#6366F1', '👨'),
  ('Family',  '#EC4899', '👩')
ON CONFLICT (name) DO NOTHING;

INSERT INTO accounts (id, bank, name, type, scope, description) VALUES
  ('rogers-mc',       'Rogers',     'Rogers Mastercard',    'credit_card', 'mixed',    'Rogers Red Mastercard'),
  ('td-biz-visa',     'TD',         'TD Business Visa',     'credit_card', 'business', 'TD Business Visa card'),
  ('td-personal-visa','TD',         'TD Personal Visa',     'credit_card', 'personal', 'TD Personal Visa card'),
  ('td-personal-chq', 'TD',         'TD Personal Chequing', 'chequing',    'personal', 'TD personal day-to-day'),
  ('td-biz-chq',      'TD',         'TD Business Chequing', 'chequing',    'business', 'DM Transport operating'),
  ('scotiabank-chq',  'Scotiabank', 'Scotiabank Chequing',  'chequing',    'personal', 'Scotiabank account'),
  ('biz-operating',   'TD',         'Business Operating',   'chequing',    'business', 'Main business account'),
  ('fuel-card',       'TD',         'Fuel Card',            'fuel_card',   'business', 'Truck fuel card'),
  ('personal-chq',    'TD',         'Personal Chequing',    'chequing',    'personal', 'Personal day-to-day'),
  ('personal-sav',    'TD',         'Personal Savings',     'savings',     'personal', 'Emergency fund'),
  ('visa-mc',         'TD',         'Visa/Mastercard',      'credit_card', 'mixed',    'Various purchases'),
  ('amex',            'Scotiabank', 'American Express',     'credit_card', 'business', 'Business expenses')
ON CONFLICT (id) DO NOTHING;

-- Seed vendor auto-categorization rules
INSERT INTO vendor_learning (vendor_pattern, vendor_name, category, scope, hst_claimable, confidence) VALUES
  ('PETRO-CANADA',   'Petro-Canada',       'truck_fuel',        'business', 1, 1.0),
  ('PETRO CANADA',   'Petro-Canada',       'truck_fuel',        'business', 1, 1.0),
  ('ESSO',           'Esso',               'truck_fuel',        'business', 1, 1.0),
  ('SHELL',          'Shell',              'truck_fuel',        'business', 1, 1.0),
  ('IRVING',         'Irving Oil',         'truck_fuel',        'business', 1, 1.0),
  ('PILOT FLYING',   'Pilot Flying J',     'truck_fuel',        'business', 1, 1.0),
  ('LOVES',          'Love''s Travel',      'truck_fuel',        'business', 1, 1.0),
  ('TA TRAVEL',      'TA Travel Centers',  'truck_fuel',        'business', 1, 1.0),
  ('ROGERS',         'Rogers',             'phone_internet',    'business', 1, 1.0),
  ('TIM HORTONS',    'Tim Hortons',        'business_meal',     'business', 1, 0.9),
  ('MCDONALD',       'McDonald''s',        'business_meal',     'business', 1, 0.9),
  ('WALMART',        'Walmart',            'office_supplies',   'business', 1, 0.8),
  ('AMAZON',         'Amazon',             'office_supplies',   'business', 1, 0.8),
  ('VISCO',          'Visco Industrial',   'truck_maintenance', 'business', 1, 1.0),
  ('407 ETR',        '407 ETR',            'tolls_parking',     'business', 1, 1.0),
  ('PAYMENT',        'Credit Card Payment','credit_payment',    'personal', 0, 1.0),
  ('TRANSFER',       'Bank Transfer',      'bank_transfer',     'personal', 0, 1.0)
ON CONFLICT DO NOTHING;
