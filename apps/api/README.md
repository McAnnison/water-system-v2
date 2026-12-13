# Stock API

Backend implementation for stock-register frontend PR #30.

## Endpoints

All stock endpoints require an authenticated actor:
- GET /api/stock/daily?date=YYYY-MM-DD
- PUT /api/stock/daily?date=YYYY-MM-DD with a products array containing one 500ml and one 16L entry.
- POST /api/stock/dispatches with a dispatch header and one or both product lines.
- PUT /api/stock/daily/:productId/count?date=YYYY-MM-DD with a physicalCount.

Daily responses expose product balances under products and individual dispatches under dispatches. Dispatch line fields use product and quantity to match the frontend register model.

## Local setup

1. Set DATABASE_URL to a PostgreSQL connection string.
2. Apply apps/api/db/migrations/001_stock_register.sql with psql.
3. For local development only, set DEV_AUTH_TOKEN to a long random value and optionally DEV_AUTH_ACTOR_ID.
4. Run npm install and npm run dev:api from the repository root.

The development token is not production authentication and is disabled when NODE_ENV=production. Production stock requests are denied until the real session/identity provider is integrated.

## Integrity controls

- PostgreSQL constraints enforce known product IDs and integer/non-negative stock values.
- Daily stock saves and dispatch creation use transactions and stable product-row lock ordering.
- Dispatch codes are unique per business date, case-insensitively.
- One dispatch header can contain both products; dispatched totals derive from line items.
- Physical counts remain separate from expected closing. Changing opening/production clears the previous count and requires a fresh count.
- Material writes record actor ID, server timestamp, action and event metadata in audit_events.

## Limitations

The schema assumes one stock location. 500ml is measured in packs; 16L is provisionally measured in units pending process-owner confirmation. Returns, transfers, damage/loss dispositions, approved stock adjustments, and finance integration are not included. Audit immutability depends on production database-role privileges. Production login/session management and the approved RBAC matrix are not included; the development token is only a local integration shim. There is no deployed PostgreSQL instance or verified migration/build/integration test run. Do not use this as the production system of record until those controls are implemented and verified.
