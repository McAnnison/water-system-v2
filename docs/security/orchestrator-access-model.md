# Orchestrator Dashboard: Access and Account Lifecycle

**Status:** Confirmed implementation baseline — business decisions recorded 13 December 2026.

## Purpose
The Orchestrator is the restricted account-management area of SDK Digital Operations. Authorised CEO/Admin users invite employees, assign approved roles and locations, manage account status, and review security activity. It is not public self-registration and it is not a substitute for server-side authorization.

## Confirmed business decisions
- **Finance:** Admin and CEO have full access to revenue and expense records, including entry and reporting.
- **Stock corrections:** Factory Supervisor can make and approve stock corrections. Every correction must record reason, actor, timestamp, before/after values and location. CEO/Admin retain oversight through reports and audit history.
- **Locations:** SDK has one operating location today, but multiple factories/warehouses/distribution locations are planned. Design for multiple locations now; seed one primary location for current operations.
- **Invitation email policy:** Any valid email address may be invited by an authorised administrator. No company-domain allowlist. Activation verifies control of the exact invited email.

## Role assignment authority
| Acting role | May invite/assign | Restrictions |
|---|---|---|
| CEO | CEO, Admin, Factory Supervisor, Field Manager, Staff | Cannot remove, demote or suspend the last active CEO |
| Admin | Factory Supervisor, Field Manager, Staff | Cannot create, promote, edit privileges of, or suspend CEO/Admin accounts |
| Factory Supervisor | None | No Orchestrator access |
| Field Manager | None | No Orchestrator access |
| Staff | None | No Orchestrator access |

The API derives actor identity and permissions from the authenticated session. Never trust actor ID, role or permission supplied by the browser.

## Initial operational permission matrix
| Capability | CEO | Admin | Factory Supervisor | Field Manager | Staff |
|---|---:|---:|---:|---:|---:|
| Manage users/invitations | Full | Operational roles only | No | No | No |
| Assign CEO/Admin | Yes | No | No | No | No |
| Finance records and reports | Full | Full | No | No | No |
| View stock | All locations | All locations | Assigned locations | Assigned locations | Assigned locations |
| Opening stock / production | Yes | Yes | Yes | No | Yes |
| Create dispatch | Yes | Yes | Yes | Yes | Yes |
| Physical counts | Yes | Yes | Yes | No | As authorised |
| Make and approve stock corrections | Yes | Yes | Yes | No | No |
| Management reports | All | All | Operational scope | Dispatch scope | No |
| Audit log | Yes | Yes | Own/related correction events | Own/related dispatch events | Own actions |

This is the approved starting policy, subject to process-owner UAT. Implement granular permissions (e.g. `users.invite`, `finance.entry.create`, `stock.correction.approve`) and server-side checks, not role-name conditionals.

## Multi-location architecture
Create location records and user-to-location assignments from the initial schema, even though there is one current location. Stock, production, dispatch, physical counts, corrections and operational reports carry a location identifier. API queries and mutations enforce location scope. CEO/Admin can access all locations; operational roles are scoped to assigned locations. Client-supplied location IDs never override server-authorised scope. Current deployment seeds one primary location.

## Invitation-based onboarding
1. CEO/Admin enters full name, any valid email, role and location/department assignments.
2. API normalises email and enforces case-insensitive uniqueness.
3. API validates inviter's authority and creates a pending account/invitation.
4. Send a cryptographically random, single-use activation link to the exact invited email.
5. Store only a token hash; recommended 24-hour expiry; rate-limit issuance and resends.
6. Invitee opens link and sets their own password. Possession of the link verifies the invited address; do not permit email substitution.
7. Consume token atomically, hash password with Argon2id (or approved equivalent), activate account and record audit event.
8. Resend revokes prior outstanding tokens. Expired, revoked, reused or mismatched invitations fail safely.

Never email passwords or store plaintext passwords/raw invitation tokens. Never log secrets. No public self-registration.

## Account and invitation lifecycle
Account states: `invited`, `active`, `suspended`, `deactivated`.
Invitation states: `pending`, `accepted`, `expired`, `revoked`.
Suspension blocks authentication and revokes active sessions. Role/location changes, invitation actions, suspension/reactivation and stock corrections are audited. Last-active-CEO protection is transactional.

## Orchestrator information architecture
- **Overview:** user counts, pending invitations and recent access activity.
- **Users:** searchable directory filtered by role, status and location.
- **Invite user:** full name, any valid email, role and location assignments; role options filtered by inviter authority.
- **Invitations:** pending/accepted/expired/revoked; resend/revoke.
- **Roles & permissions:** read-only policy matrix.
- **Audit log:** actor, target, action, timestamp, location and before/after values; no secrets.

## Proposed API surface
- `GET /api/orchestrator/users`
- `POST /api/orchestrator/invitations`
- `GET /api/orchestrator/invitations`
- `POST /api/orchestrator/invitations/:id/resend`
- `POST /api/orchestrator/invitations/:id/revoke`
- `PATCH /api/orchestrator/users/:id`
- `PATCH /api/orchestrator/users/:id/role`
- `PATCH /api/orchestrator/users/:id/locations`
- `POST /api/orchestrator/users/:id/suspend`
- `POST /api/orchestrator/users/:id/reactivate`
- `GET /api/orchestrator/audit-events`
- Public activation endpoint accepts invitation token and new password only; email and role are derived from the invitation.

## Acceptance criteria
- Only authenticated CEO/Admin access Orchestrator APIs.
- Admin cannot create/promote/edit/suspend CEO/Admin, including direct API calls.
- CEO/Admin have full finance access.
- Factory Supervisor can create and approve stock corrections with immutable audit history.
- Multi-location schema and server-side location scoping exist; one primary location is seeded.
- Any valid email can be invited; activation verifies exact invited address.
- Duplicate email detection is case-insensitive and race-safe.
- Tokens are random, hashed at rest, single-use, expiring and revocable.
- Password is securely hashed, never emailed or stored plaintext.
- Suspended users cannot authenticate or retain active sessions.
- Last active CEO cannot be removed/demoted/suspended.
- Audit events cover user, role, invitation, location and stock-correction actions.
- Tests cover role boundaries, location isolation, invitation lifecycle, duplicate email, CEO protection and correction auditability.
- UI has responsive accessible loading, empty, validation, error and success states.

## Delivery notes
Build on issue #14 and the monorepo web/API foundation. Deliver in reviewable vertical slices. The dashboard prototype is not a production identity system. Production readiness requires persistent database migrations, verified authentication/session integration, configured email delivery, server-side authorization, CI and security tests.