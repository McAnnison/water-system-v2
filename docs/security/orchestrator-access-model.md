# Orchestrator Dashboard: Access and Account Lifecycle

**Status:** Proposed implementation baseline for issue #32. Business-owner approval is required before production use.

## Purpose

The Orchestrator is the restricted account-management area of SDK Digital Operations. It lets authorised administrators invite employees by work email, assign an approved role, manage account status, and inspect security-relevant account history.

It is not a public registration portal and it is not a substitute for server-side authorization.

## Role assignment authority

| Acting role | May create/invite | May change assigned roles | Restrictions |
|---|---|---|---|
| CEO | CEO, Admin, Factory Supervisor, Field Manager, Staff | All roles | Cannot remove, demote or suspend the last active CEO |
| Admin | Factory Supervisor, Field Manager, Staff | Factory Supervisor, Field Manager, Staff | Cannot create, promote, edit the role of, or suspend CEO/Admin accounts |
| Factory Supervisor | None | None | No Orchestrator access |
| Field Manager | None | None | No Orchestrator access |
| Staff | None | None | No Orchestrator access |

The API must derive the acting user's identity and permissions from the authenticated session. It must never trust a role, actor ID, or permission supplied by the browser.

## Initial operational permission matrix

This is a least-privilege starting point. Operational permissions must be reviewed with the process owner and refined as workflows are confirmed.

| Capability | CEO | Admin | Factory Supervisor | Field Manager | Staff |
|---|---:|---:|---:|---:|---:|
| View management dashboard and all reports | Yes | Yes | Scoped operational reports | Dispatch-related reports | No |
| Manage users and invitations | Yes | Yes, restricted | No | No | No |
| Assign CEO/Admin role | Yes | No | No | No | No |
| Assign operational roles | Yes | Yes | No | No | No |
| View all stock records | Yes | Yes | Yes | Read-only operational view | Own/site operational view |
| Record opening stock / production | Yes | Yes | Yes | No | Yes |
| Create dispatch records | Yes | Yes | Yes | Yes | Yes |
| Record physical counts | Yes | Yes | Yes | No | Yes, subject to confirmation |
| Approve stock corrections | Yes | Yes | Proposed: request only | No | No |
| View revenue and expenses | Yes | Yes | No by default | No by default | No |
| Create revenue/expense entries | Yes | Yes | No by default | No by default | No |
| Configure system settings | Yes | Restricted | No | No | No |
| View audit logs | Yes | Yes, security-relevant scope | No | No | No |

**Important:** The role names alone do not grant access. Implement granular permissions (for example, `users.invite`, `users.role.assign_operational`, `stock.dispatch.create`) and enforce them in API middleware/use cases. Row-level/site scoping must be added if the business confirms multiple locations.

## Invitation-based onboarding

Use an invitation link rather than emailing a temporary or permanent password.

1. An authorised CEO/Admin enters the employee's full name, work email, role and optional department.
2. The API normalises the email and checks uniqueness case-insensitively.
3. The API checks the inviter's authority to assign the requested role.
4. The API creates a pending account/invitation and records an audit event.
5. An email provider sends a link containing a cryptographically random, single-use token.
6. Store only a hash of the token. Set a short expiry (recommended: 24 hours) and rate-limit issuance/resends.
7. The invitee opens the link, proves possession of the invited email, and chooses their own password.
8. On successful activation, consume the token atomically, hash the password with Argon2id (or an approved equivalent), activate the account and record the event.
9. Expired, revoked, already-used, or email-mismatched tokens must fail safely. Resending revokes prior outstanding tokens.

Do not include passwords or raw invitation tokens in logs, analytics, database audit payloads, or support messages. Do not expose whether an arbitrary email address already has an account in unauthenticated flows.

## Account lifecycle

Account states:
- `invited`: invitation issued; user has not completed activation.
- `active`: user can authenticate subject to permissions.
- `suspended`: authentication and existing sessions are blocked/revoked.
- `deactivated`: account is retained for audit/history but cannot authenticate.

Invitation states:
- `pending`, `accepted`, `expired`, `revoked`.

Suspension/reactivation, role changes and invitation revocation require an audit event. Suspending or demoting the last active CEO must be rejected transactionally.

## Orchestrator dashboard information architecture

- **Overview:** user counts by status, pending invitations and recent access-management activity.
- **Users:** searchable directory; filter by role/status; inspect profile and assigned role.
- **Invite user:** full name, work email, role and optional department; role options are filtered by the actor's authority.
- **Invitations:** pending/accepted/expired/revoked state, expiry, resend and revoke actions.
- **Roles & permissions:** read-only permission matrix for the initial release; role editing is not a free-form permission editor.
- **Audit log:** actor, target, action, timestamp and relevant before/after values; never credentials or raw tokens.

## Minimum API surface (proposed)

- `GET /api/orchestrator/users`
- `POST /api/orchestrator/invitations`
- `GET /api/orchestrator/invitations`
- `POST /api/orchestrator/invitations/:id/resend`
- `POST /api/orchestrator/invitations/:id/revoke`
- `PATCH /api/orchestrator/users/:id` (permitted profile fields only)
- `PATCH /api/orchestrator/users/:id/role`
- `POST /api/orchestrator/users/:id/suspend`
- `POST /api/orchestrator/users/:id/reactivate`
- `GET /api/orchestrator/audit-events`
- Public activation endpoints must accept the invitation token and new password, not a caller-selected role.

Every route requires authenticated identity plus the specific permission. Validate input on the server and use transactions for invitation consumption, role changes and last-CEO protection.

## Acceptance and security tests

- Unauthenticated requests cannot read users or manage invitations.
- Staff, Field Manager and Factory Supervisor cannot access Orchestrator APIs.
- Admin cannot create/promote/edit/suspend CEO or Admin accounts, including through direct API calls.
- CEO can assign each approved role; last-active-CEO protection is enforced.
- Duplicate email detection is case-insensitive and race-safe.
- Invitation tokens are high-entropy, hashed at rest, single-use, expiring and revocable.
- Email mismatch, expired, revoked and replayed tokens are rejected.
- Activation sets a password hash; no password is emailed or stored in plaintext.
- Suspended users cannot log in and their active sessions are invalidated.
- Sensitive actions emit audit events without secrets.
- UI has responsive, accessible loading, empty, validation, error and success states.

## Decisions still requiring business confirmation

1. Whether Admin should see all finance records or only operational reports.
2. Whether Staff can record physical counts and whether Factory Supervisor must approve corrections.
3. Department/site scoping and whether the business has more than one stock location.
4. The approved company email domain(s) and email delivery provider.
5. Final session duration, MFA policy and invitation expiry policy.
