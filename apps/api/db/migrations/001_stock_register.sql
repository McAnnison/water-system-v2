CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS products (
  id text PRIMARY KEY CHECK (id IN ('500ml', '16L')),
  name text NOT NULL,
  base_unit text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO products (id, name, base_unit) VALUES
  ('500ml', '500ml bottled water', 'pack'),
  ('16L', '16L dispenser water', 'unit')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS daily_stock_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_date date NOT NULL,
  product_id text NOT NULL REFERENCES products(id),
  opening_quantity integer NOT NULL CHECK (opening_quantity >= 0),
  production_quantity integer NOT NULL CHECK (production_quantity >= 0),
  physical_count integer CHECK (physical_count IS NULL OR physical_count >= 0),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  created_by text NOT NULL,
  updated_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_date, product_id)
);
CREATE TABLE IF NOT EXISTS dispatches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_date date NOT NULL,
  dispatch_code text NOT NULL,
  customer text NOT NULL CHECK (length(trim(customer)) > 0),
  driver text NOT NULL DEFAULT '',
  vehicle text NOT NULL DEFAULT '',
  destination text NOT NULL DEFAULT '',
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_date, dispatch_code)
);
CREATE UNIQUE INDEX IF NOT EXISTS dispatches_daily_code_ci ON dispatches (business_date, lower(dispatch_code));
CREATE TABLE IF NOT EXISTS dispatch_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dispatch_id uuid NOT NULL REFERENCES dispatches(id) ON DELETE RESTRICT,
  product_id text NOT NULL REFERENCES products(id),
  quantity integer NOT NULL CHECK (quantity > 0),
  UNIQUE (dispatch_id, product_id)
);
CREATE TABLE IF NOT EXISTS audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id text NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS daily_stock_entries_date_idx ON daily_stock_entries (business_date);
CREATE INDEX IF NOT EXISTS dispatches_date_idx ON dispatches (business_date);
CREATE INDEX IF NOT EXISTS audit_events_entity_idx ON audit_events (entity_type, entity_id, occurred_at DESC);
-- Restrict UPDATE/DELETE on audit_events to the database owner/maintenance role.
