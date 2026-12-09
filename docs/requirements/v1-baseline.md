# V1 Requirements Baseline

**Status:** Draft for process-owner and sponsor review; not approved for build.
**Scope source:** Issue #2, M0 Requirements and scope baseline.
**Version:** 0.1

This document turns the M0 scope into a reviewable, traceable starting point.
It does not represent stakeholder confirmation. Items marked **TBD** or
**proposed** require an accountable owner to confirm before implementation.

## 1. Product scope

### Included in V1

- Stock management across approved stock locations.
- Dispatch management from request through issue and delivery/return.
- Revenue and expense recording and review.
- Operational and management reports/analytics.
- Authentication, authorization, and auditable actions.
- Replacement of approved printed operational forms.
- Authorized remote management, subject to security and connectivity decisions.

### Explicitly excluded

- Attendance management. It is deferred and must not be inferred from user
  activity, dispatches, or other operational records.
- Payroll, statutory accounting/tax filing, payment processing, ecommerce,
  GPS tracking, and external integrations unless separately approved.

### Goals and constraints

- Preserve a traceable history; corrections must not silently overwrite events.
- Enforce access on the server for every protected operation.
- Record actor, timestamp, and reason for material actions and corrections.
- Support remote access only for authenticated, authorized users over an
  approved secure deployment. Offline behavior, devices, and hosting remain TBD.

## 2. Roles and approvals

The roles below are a **proposed** starting point, not an approved permission
matrix. Assign named process owners and approve or revise each row before
building authorization rules. Apply least privilege and deny access by default.

| Role (proposed) | Stock | Dispatch | Revenue/expenses | Reports | Users and roles | Audit |
|---|---|---|---|---|---|---|
| Executive / sponsor | Read | Read | Read | Read | None | Read |
| System administrator | No business approval | No business approval | No business approval | Operational support only | Manage accounts; role changes require approval | Read security events |
| Stock controller | Record and correct by reason | Read | None | Stock reports | None | Read relevant events |
| Dispatch operator | Read availability | Prepare and record dispatch/return | None | Dispatch reports | None | Read relevant events |
| Finance officer | Read relevant stock/dispatch | Read | Record and submit | Finance reports | None | Read relevant events |
| Finance approver | Read | Read | Approve/reject; cannot approve own entry (proposed) | Finance reports | None | Read relevant events |
| Auditor / reviewer | Read | Read | Read | Read | None | Read; no mutation |

**Approval rules proposed for review:** separate entry from approval for financial
records; prohibit self-approval; require a reason for rejection, reversal, or
correction; and require a second authorized person for adjustments above a
threshold. Thresholds, delegation, emergency access, and role ownership are
TBD. No amount limit is assumed by this baseline.

## 3. Stock requirements

### Core workflow

1. An authorized user selects a product, unit, location, quantity, event time,
   and source/reference; the system validates required fields and permissions.
2. A receipt, production intake, transfer, return, dispatch issue, count
   adjustment, damage, or approved loss is recorded as a stock movement.
3. The system updates the location balance atomically and preserves the
   movement, actor, timestamp, and reference in the audit history.
4. A correction is a linked reversal or adjustment with a reason and approver;
   the original movement remains visible.
5. A user with count permission records a physical count. The system compares
   it with the book balance and routes a variance for review/approval.

### Proposed book-balance calculation

For each product, unit, and location:

`closing = opening + receipts + production_in + returns_accepted + transfers_in - dispatch_issued - approved_losses - transfers_out`

A count adjustment changes the book balance only after approval and is recorded
as its own movement. Quantities must use the product's configured base unit;
conversion rules, fractional quantities, negative stock policy, and treatment
of in-transit stock are TBD. No movement may make a balance negative unless an
explicit policy is approved.

### Exceptions requiring supported outcomes

- Insufficient stock: block or route for an authorized override (policy TBD).
- Partial receipt, partial dispatch, and partial return: record actual and
  outstanding quantities separately.
- Damaged, rejected, expired, or lost goods: place in a distinct disposition
  and require reason/evidence; prevent saleable stock inclusion until resolved.
- Duplicate or mistaken movement: reject duplicate reference where possible;
  reverse/correct with a linked reason, never delete silently.
- Count variance: retain expected and counted values; require review and record
  the disposition and approver.
- Transfer: record source and destination; decide when stock leaves/arrives and
  how in-transit stock is represented (TBD).
- Concurrent updates: prevent lost updates and reject or retry stale changes.

**Open stock decisions:** product catalogue/variants, units and conversions,
locations, lot/expiry tracking, opening-balance migration, negative-stock rule,
transfer handoff, adjustment thresholds, required evidence, count frequency,
and retention period.

## 4. Dispatch requirements

### Core workflow

1. An authorized requester creates a dispatch request with destination,
   requested items/quantities, requested date, and business reference.
2. An authorized preparer checks available stock and records quantities
   prepared. Approval/segregation requirements are TBD.
3. An authorized issuer confirms actual quantities and dispatch time. Stock is
   reduced exactly once when the issue is committed.
4. The receiver/delivery outcome is recorded, including delivered, partial,
   refused, or failed quantities and evidence where required.
5. Returned goods are inspected and classified as saleable, damaged, or
   unresolved. Accepted saleable returns create stock-in movements; other
   dispositions do not increase saleable stock.
6. Corrections and cancellations use linked reversals and reasons. A dispatched
   transaction is not deleted or silently edited.

### Dispatch exceptions

- Requested quantity exceeds available stock: permit a partial fulfilment or
  hold/reject with reason; exact policy TBD.
- Partial fulfilment/delivery: keep requested, issued, delivered, and outstanding
  quantities distinct.
- Refusal, failed delivery, or cancellation before issue: do not decrement stock.
  After issue, use a return/reversal workflow.
- Return mismatch, damage, or missing goods: record quantities and disposition;
  route variance for review.
- Duplicate request/reference: warn or block according to an approved uniqueness
  rule (TBD).
- Remote operation without connectivity: behavior is TBD; do not claim offline
  support until conflict, identity, and audit behavior are specified.

**Open dispatch decisions:** who can request/prepare/approve/issue/receive,
required approvals, destinations and customer records, delivery evidence,
numbering, cancellation limits, cash collection (in or out of scope), and
whether dispatch triggers revenue recognition.

## 5. Revenue, expenses, and approval

Each financial record must include type, category, amount, currency, business
date, description, creator, status, and a source/reference. The system retains
submission, approval/rejection, and correction events. Currency, tax handling,
period close, and accounting-system integration are TBD; statutory accounting
and tax filing are out of scope.

**Proposed revenue categories for confirmation:** product sales, delivery
charges, and other operating receipts. **Proposed expense categories for
confirmation:** production inputs, packaging, transport/distribution, utilities,
maintenance, and other operating expenses. These are examples for stakeholder
review, not an approved chart of accounts.

Proposed states: `draft -> submitted -> approved` or `rejected`; approved records
are corrected through a linked reversal/adjustment. A submitter cannot approve
their own record (proposed). Approval limits, approver roles, evidence
requirements, and exception handling are TBD and require finance-owner approval.
Revenue recognition event (dispatch, delivery, or receipt of payment) is TBD;
this baseline does not prescribe an accounting policy.

## 6. Reports and analytics

V1 report candidates:

- Stock on hand by product, unit, and location, with movement history.
- Stock adjustments, count variances, damage, losses, and pending approvals.
- Dispatch requested/issued/delivered/returned quantities and status.
- Revenue and expenses by approved category and business date/period.
- Pending approvals, rejected items, and audit activity.

Every report must show its filters, period, units/currency, generation time, and
whether it includes drafts or only approved/posted records. Access must follow
row/data permissions. Export formats, time zone, retention, reconciliation,
performance targets, and exact metric definitions are TBD. Reports are not a
substitute for an approved accounting ledger.

## 7. Authentication, authorization, and audit

- Users authenticate with individually assigned accounts; shared accounts are
  prohibited. Authentication method, recovery, session duration, MFA, and
  account lockout policy are TBD.
- Enforce role and action permissions server-side on every protected request.
  A hidden UI control is not authorization.
- Grant only the minimum permissions required. Account creation, disabling,
  role assignment, and privilege changes must be attributable and audited.
- Audit material actions with actor, timestamp, action, affected record,
  outcome, and reason where applicable. Do not log passwords, tokens, or secrets.
- Audit history is append-only to application users; retention, tamper evidence,
  administrator access, and export are TBD.
- Remote access requires an approved secure transport, deployment, backup, and
  incident-response approach. Exact controls must be reviewed before release.

## 8. Acceptance criteria

The following are draft, testable criteria. Stakeholders must review and approve
before they become a release commitment.

| ID | Acceptance criterion | Related requirement |
|---|---|---|
| AC-01 | Given an authorized stock user and valid receipt, when it is committed, then the location balance increases by the accepted quantity and one attributable movement is recorded. | STK-01 |
| AC-02 | Given insufficient available stock, when a dispatch is issued, then it is blocked or follows the explicitly approved override policy and records the outcome. | DSP-03 |
| AC-03 | Given a committed dispatch, when actual issue quantities are recorded, then stock decreases once by those quantities; retries do not duplicate the movement. | STK-02, DSP-03 |
| AC-04 | Given a partial delivery or return, when it is recorded, then requested, issued, delivered, returned, and outstanding quantities remain distinguishable. | DSP-04, DSP-05 |
| AC-05 | Given a count variance, when submitted, then expected/count quantities and disposition are retained and only an authorized approval can post an adjustment. | STK-04 |
| AC-06 | Given a submitted financial record, when the same user attempts approval, then approval is denied under the proposed segregation rule and the attempt is audited. | FIN-02, IAM-02 |
| AC-07 | Given an unauthorized role, when it calls a protected operation directly, then the server denies the request and records the security outcome without exposing protected data. | IAM-02 |
| AC-08 | Given a correction to a posted record, when an authorized correction is approved, then the original remains visible and the linked correction is auditable. | AUD-01 |
| AC-09 | Given a report request, when generated, then it applies authorized scope and displays period, filters, units/currency, and inclusion status. | RPT-01 |
| AC-10 | Given attendance-related data or a request, when V1 behavior is evaluated, then no attendance feature or attendance tracking is implemented. | SCOPE-02 |

## 9. Traceability baseline

| Requirement | Requirement statement | Acceptance coverage | Approval / evidence |
|---|---|---|---|
| STK-01 | Record authorized receipts and stock movements by product, unit, and location. | AC-01 | Process owner TBD |
| STK-02 | Calculate and update balances atomically from recorded movements. | AC-03 | Process owner TBD |
| STK-03 | Support corrections through linked, reasoned reversals/adjustments. | AC-08 | Process owner TBD |
| STK-04 | Record physical counts, variances, review, and approved adjustments. | AC-05 | Process owner TBD |
| DSP-01 | Track dispatch request, preparation, issue, delivery, and return states. | AC-04 | Process owner TBD |
| DSP-02 | Preserve partial, failed, refused, and cancelled outcomes distinctly. | AC-04 | Process owner TBD |
| DSP-03 | Decrement stock once for actual committed issue quantities. | AC-02, AC-03 | Process owner TBD |
| DSP-04 | Record delivery quantities and outstanding quantities. | AC-04 | Process owner TBD |
| DSP-05 | Classify returns before saleable stock is increased. | AC-04 | Process owner TBD |
| FIN-01 | Record revenue/expense category, amount, date, source, creator, and state. | AC-06 | Finance owner TBD |
| FIN-02 | Apply approved segregation and approval rules to financial records. | AC-06 | Finance owner TBD |
| RPT-01 | Produce scoped stock, dispatch, finance, and approval reports. | AC-09 | Sponsor/owners TBD |
| IAM-01 | Authenticate individual accounts and manage access securely. | AC-07 | Security owner TBD |
| IAM-02 | Enforce least-privilege authorization server-side and audit outcomes. | AC-06, AC-07 | Security owner TBD |
| AUD-01 | Retain attributable, append-only material actions and linked corrections. | AC-08 | Sponsor/security owner TBD |
| SCOPE-01 | Support authorized remote management subject to approved controls. | AC-07 | Sponsor/security owner TBD |
| SCOPE-02 | Exclude attendance management from V1. | AC-10 | Sponsor TBD |

## 10. Open assumptions and decisions

| ID | Open item | Decision owner | Status / next action |
|---|---|---|---|
| O-01 | Product catalogue, units, conversions, and quantity precision | Stock owner | TBD; validate against forms and physical stock |
| O-02 | Locations, opening balances, and migration/reconciliation | Stock owner | TBD; inventory source records |
| O-03 | Negative stock, in-transit transfers, and adjustment thresholds | Operations sponsor | TBD; approve policy and limits |
| O-04 | Dispatch roles, approval points, numbering, and delivery evidence | Dispatch owner | TBD; walk through normal and exception cases |
| O-05 | Return and damage disposition; handling of shortages and cash collection | Dispatch/finance owners | TBD; confirm in/out of scope and controls |
| O-06 | Revenue/expense categories, currencies, evidence, and recognition event | Finance owner | Proposed categories only; confirm before build |
| O-07 | Approval limits, delegation, self-approval, and period close | Finance owner | Proposed no-self-approval; approve thresholds and exceptions |
| O-08 | Named stakeholder roles and permission matrix | Sponsor and process owners | Proposed matrix; review, amend, and approve |
| O-09 | User authentication, MFA, recovery, session, and remote-access controls | Security/technical owner | TBD; security review required |
| O-10 | Audit retention, tamper evidence, and authorized audit access | Sponsor/security owner | TBD; define policy |
| O-11 | Report definitions, time zone, export, and retention | Report consumers | TBD; approve examples and reconciliation |
| O-12 | Devices, connectivity, hosting, backup, recovery, and support targets | Technical/operations owner | TBD; validate operating environment |
| O-13 | Attendance is deferred from V1 | Sponsor | Explicitly out of scope; revisit only via new approval |
| O-14 | Product terms and examples in this baseline reflect actual operations | All process owners | Validate against printed forms and walkthroughs |

## 11. Review and approval record

This baseline is ready for review, not approved for implementation. Record
named approvers and evidence here; do not mark the M0 approval criteria complete
until each accountable owner has confirmed the relevant workflows, categories,
permissions, acceptance criteria, and open decisions.

| Review area | Required approver | Status | Date / evidence |
|---|---|---|---|
| Stock workflow and calculations | Stock process owner | Pending | TBD |
| Dispatch workflow and exceptions | Dispatch process owner | Pending | TBD |
| Revenue/expense categories and approvals | Finance process owner | Pending | TBD |
| Roles and permission matrix | Sponsor and process owners | Pending | TBD |
| SRS, acceptance criteria, and traceability | Product owner / sponsor | Pending | TBD |
| Open assumptions and decisions | Relevant decision owners | Pending | TBD |
