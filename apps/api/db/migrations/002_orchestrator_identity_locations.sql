CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- One current site is seeded, but all operational data is location-scoped.
CREATE TABLE locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  is_primary boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT locations_code_nonempty CHECK (length(trim(code)) > 0),
  CONSTRAINT locations_name_nonempty CHECK (length(trim(name)) > 0)
);
CREATE UNIQUE INDEX locations_one_primary_idx ON locations (is_primary) WHERE is_primary = true;
INSERT INTO locations (code, name, is_primary)
VALUES ('PRIMARY', 'Primary Factory', true)
ON CONFLICT (code) DO NOTHING;

-- Identity records are separate from operational records. Invited users have no password hash yet.
CREATE TABLE app_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL CHECK (length(trim(full_name)) > 0),
  email text NOT NULL CHECK (length(trim(email)) > 3),
  password_hash text,
  status text NOT NULL DEFAULT 'invited'
    CHECK (status IN ('invited', 'active', 'suspended', 'deactivated')),
  email_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz
);
CREATE UNIQUE INDEX app_users_email_ci_uq ON app_users (lower(trim(email)));
CREATE INDEX app_users_status_idx ON app_users (status);

CREATE TABLE app_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code IN ('CEO', 'ADMIN', 'FACTORY_SUPERVISOR', 'FIELD_MANAGER', 'STAFF')),
  display_name text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO app_roles (code, display_name) VALUES
  ('CEO', 'CEO'),
  ('ADMIN', 'Admin'),
  ('FACTORY_SUPERVISOR', 'Factory Supervisor'),
  ('FIELD_MANAGER', 'Field Manager'),
  ('STAFF', 'Staff')
ON CONFLICT (code) DO NOTHING;

CREATE TABLE app_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  description text NOT NULL
);
INSERT INTO app_permissions (code, description) VALUES
  ('users.read', 'View user directory'),
  ('users.invite.operational', 'Invite operational-role users'),
  ('users.invite.privileged', 'Invite CEO and Admin users'),
  ('users.role.assign.operational', 'Assign operational roles'),
  ('users.role.assign.privileged', 'Assign CEO and Admin roles'),
  ('users.account.manage.operational', 'Edit, suspend and reactivate operational accounts'),
  ('finance.read', 'View revenue, expenses and finance reports'),
  ('finance.write', 'Create and update revenue and expense entries'),
  ('stock.read', 'Read stock records in authorised locations'),
  ('stock.opening.write', 'Record opening stock and production'),
  ('stock.count.write', 'Record physical stock counts'),
  ('stock.correction.approve', 'Make and approve stock corrections'),
  ('dispatch.write', 'Create and manage dispatch records'),
  ('reports.read', 'View authorised operational reports'),
  ('audit.read', 'Read permitted audit events'),
  ('locations.manage', 'Manage locations and location assignments')
ON CONFLICT (code) DO NOTHING;

CREATE TABLE app_role_permissions (
  role_id uuid NOT NULL REFERENCES app_roles(id) ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES app_permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

-- CEO and Admin receive full management and finance permissions.
INSERT INTO app_role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM app_roles r CROSS JOIN app_permissions p
WHERE r.code IN ('CEO', 'ADMIN')
ON CONFLICT DO NOTHING;

-- Factory Supervisor is explicitly allowed to make and approve stock corrections.
INSERT INTO app_role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM app_roles r
JOIN app_permissions p ON p.code IN (
  'stock.read', 'stock.opening.write', 'stock.count.write',
  'stock.correction.approve', 'dispatch.write', 'reports.read'
)
WHERE r.code = 'FACTORY_SUPERVISOR'
ON CONFLICT DO NOTHING;

INSERT INTO app_role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM app_roles r
JOIN app_permissions p ON p.code IN ('stock.read', 'dispatch.write', 'reports.read')
WHERE r.code = 'FIELD_MANAGER'
ON CONFLICT DO NOTHING;

INSERT INTO app_role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM app_roles r
JOIN app_permissions p ON p.code IN ('stock.read', 'stock.opening.write', 'stock.count.write', 'dispatch.write')
WHERE r.code = 'STAFF'
ON CONFLICT DO NOTHING;

-- A user has one primary application role in the initial release.
CREATE TABLE app_user_roles (
  user_id uuid PRIMARY KEY REFERENCES app_users(id) ON DELETE RESTRICT,
  role_id uuid NOT NULL REFERENCES app_roles(id) ON DELETE RESTRICT,
  assigned_by uuid REFERENCES app_users(id) ON DELETE RESTRICT,
  assigned_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE app_user_locations (
  user_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  location_id uuid NOT NULL REFERENCES locations(id) ON DELETE RESTRICT,
  assigned_by uuid REFERENCES app_users(id) ON DELETE RESTRICT,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, location_id)
);

CREATE TABLE app_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES app_users(id) ON DELETE RESTRICT,
  invited_by uuid NOT NULL REFERENCES app_users(id) ON DELETE RESTRICT,
  token_hash text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  accepted_at timestamptz,
  revoked_at timestamptz,
  CHECK (expires_at > created_at)
);
CREATE INDEX app_invitations_pending_idx ON app_invitations (expires_at) WHERE status = 'pending';
CREATE UNIQUE INDEX app_invitations_one_pending_per_user_idx
  ON app_invitations (user_id) WHERE status = 'pending';

CREATE TABLE app_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  last_seen_at timestamptz,
  revoked_at timestamptz,
  user_agent text,
  ip_address inet
);
CREATE INDEX app_sessions_user_active_idx ON app_sessions (user_id, expires_at) WHERE revoked_at IS NULL;

CREATE TABLE identity_audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES app_users(id) ON DELETE SET NULL,
  target_user_id uuid REFERENCES app_users(id) ON DELETE SET NULL,
  location_id uuid REFERENCES locations(id) ON DELETE SET NULL,
  action text NOT NULL,
  before_state jsonb,
  after_state jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX identity_audit_events_actor_idx ON identity_audit_events (actor_id, occurred_at DESC);
CREATE INDEX identity_audit_events_target_idx ON identity_audit_events (target_user_id, occurred_at DESC);

-- Add location scope to existing stock tables. The initial primary location backfills legacy rows.
ALTER TABLE daily_stock_entries ADD COLUMN location_id uuid REFERENCES locations(id) ON DELETE RESTRICT;
ALTER TABLE dispatches ADD COLUMN location_id uuid REFERENCES locations(id) ON DELETE RESTRICT;
UPDATE daily_stock_entries SET location_id = (SELECT id FROM locations WHERE code = 'PRIMARY');
UPDATE dispatches SET location_id = (SELECT id FROM locations WHERE code = 'PRIMARY');
ALTER TABLE daily_stock_entries ALTER COLUMN location_id SET NOT NULL;
ALTER TABLE dispatches ALTER COLUMN location_id SET NOT NULL;

ALTER TABLE daily_stock_entries DROP CONSTRAINT IF EXISTS daily_stock_entries_business_date_product_id_key;
ALTER TABLE daily_stock_entries ADD CONSTRAINT daily_stock_entries_location_date_product_uq
  UNIQUE (location_id, business_date, product_id);

DROP INDEX IF EXISTS dispatches_daily_code_ci;
ALTER TABLE dispatches DROP CONSTRAINT IF EXISTS dispatches_business_date_dispatch_code_key;
CREATE UNIQUE INDEX dispatches_location_date_code_ci
  ON dispatches (location_id, business_date, lower(dispatch_code));

CREATE INDEX daily_stock_entries_location_date_idx ON daily_stock_entries (location_id, business_date);
CREATE INDEX dispatches_location_date_idx ON dispatches (location_id, business_date);

-- Keep audit history append-only for application roles; deployment must grant only INSERT/SELECT.
