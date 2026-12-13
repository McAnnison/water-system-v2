# Stock API

Backend contract for frontend PR #30.

## Endpoints

All stock routes require an authenticated actor:
- GET /api/stock/daily?date=YYYY-MM-DD
- PUT /api/stock/daily?date=YYYY-MM-DD — body: { "products": [{ "productId": "500ml", "opening": 100, "production": 20 }, { "productId": "16L", "opening": 20, "production": 5 }] }
- POST /api/stock/dispatches — header plus one or both product lines.
- PUT /api/stock/daily/:productId/count?date=YYYY-MM-DD — body: { "physicalCount": 90 }

## Local setup

Set DATABASE_URL to PostgreSQL. Apply the migration using:
psql "$DATABASE_URL" -f apps/api/db/migrations/001_stock_register.sql

For local development only, set DEV_AUTH_TOKEN to a long random value and optionally DEV_AUTH_ACTOR_ID. Run npm run dev:api.

The development token is not a production authentication system and is disabled when NODE_ENV=production. Production requests are denied until the real session/identity module is integrated.

## Integrity

- PostgreSQL constraints validate product IDs, integer/non-negative stock values and positive dispatch quantities.
- Daily stock writes and dispatch creation use transactions and row locks.
- Dispatch codes are unique per business date, case-insensitively.
- One dispatch header can include both products; product totals derive from dispatch lines.
- Physical counts remain separate from expected closing.
- Material writes create audit events using server timestamps and the authenticated actor identifier.

## Limitations

The schema assumes one stock location. 500ml is measured in packs; 16L is provisionally measured in units pending owner confirmation. Returns, transfers, damaged stock, adjustment approval and finance integration are not included. Audit append-only enforcement requires database privilege configuration. No production auth/session provider, RBAC matrix, backup/restore, deployed database or end-to-end integration test is included. Do not use as the production system of record until those controls are implemented and verified.
