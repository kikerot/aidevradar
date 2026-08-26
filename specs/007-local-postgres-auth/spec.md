# Feature Specification: Local Postgres Auth (Private Access)

**Feature Branch**: `[007-local-postgres-auth]`

**Created**: 2026-08-26

**Status**: Draft

**Input**: User description: "Mover todo el tema de autenticacion de usuarios a postgre en local, acceso privado sobre postgre."

## Clarifications

### Session 2026-08-26

- Q: How are the first and additional operators onboarded? → A: Manual account creation in a private panel by the first **owner** operator (UI mínima de usuarios ops); not open public registration and not invite-email as the primary path.
- Q: What happens to public `/auth/sign-up`? → A: Keep the path but **hidden/disabled** for visitors (404 or clear “unavailable” message)—no consumer self-registration product.

## Personas

### Owner operator (primary for onboarding)
The first privileged private account that can create additional operator accounts inside the private surface. Bootstrapped once via secure seed/runbook so the UI of alta has someone to use it.

### Radar operator (primary)
A trusted maintainer who signs in to private operator surfaces (especially the Tools ops panel) using credentials stored and verified against the project’s own local database—not a third-party auth cloud. May be created by the owner.

### Site visitor (non-actor for auth)
Browses the public radar catalog without an account. Public browsing does not require sign-in.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Sign in with local credentials (Priority: P1)

An operator opens the sign-in page, enters email and password for an account that exists in the local private user store, and reaches the ops panel (or the private area they requested). Wrong credentials fail without revealing whether the email exists beyond a generic error. Signed-out visitors cannot open private routes.

**Why this priority**: Without local sign-in, private access still depends on the old external auth path; this is the cutover MVP.

**Independent Test**: With a seeded operator account in local storage, sign in succeeds and `/ops/tools` loads; the same email/password against the old external auth is irrelevant.

**Acceptance Scenarios**:

1. **Given** an active local operator account and correct password, **When** the operator submits sign-in, **Then** they receive an authenticated private session and can open the ops panel.
2. **Given** incorrect password or unknown email, **When** they submit sign-in, **Then** access is denied with a generic failure message and no private UI is shown.
3. **Given** no session, **When** they request a private ops URL, **Then** they are sent to sign-in and never see mutation controls.
4. **Given** a signed-in operator, **When** they sign out, **Then** subsequent private requests require sign-in again.

---

### User Story 2 - Remember me / lasting private session (Priority: P1)

An operator can choose to stay signed in across browser restarts for a longer period, or use a shorter session when they do not opt in. Session end (expiry, sign-out, or revocation) always blocks private access until they sign in again.

**Why this priority**: Operators manage the catalog intermittently; lasting sessions reduce friction without opening public accounts.

**Independent Test**: Sign in with “remember me” checked, close the browser, reopen—still authenticated within the lasting window; without the option, session expires sooner as defined by product rules.

**Acceptance Scenarios**:

1. **Given** the operator signs in with “remember me” enabled, **When** they return within the lasting window, **Then** they remain authenticated without re-entering the password.
2. **Given** the operator signs in without “remember me”, **When** the short session ends, **Then** private routes require sign-in again.
3. **Given** an expired or revoked session, **When** they open a private URL, **Then** they are treated as signed out.

---

### User Story 3 - Forgot password with email reset (Priority: P1)

An operator who forgot their password requests a reset from the sign-in area. The system sends a time-limited reset message to the email on the local account (when outbound mail is configured). Completing the link/flow sets a new password; the old one no longer works. Requests for unknown emails do not disclose whether an account exists (same generic confirmation).

**Why this priority**: Required for private ops without depending on external auth’s reset flow.

**Independent Test**: Request reset for a known local operator email, complete the link within validity, sign in with the new password; an expired link fails safely.

**Acceptance Scenarios**:

1. **Given** an active local account and working outbound mail, **When** the operator requests password reset, **Then** they receive a time-limited reset message at that email and can set a new password before expiry.
2. **Given** an expired or already-used reset link, **When** they try to set a password, **Then** the change is rejected and they can request a new reset.
3. **Given** an email with no local account, **When** they request reset, **Then** the UI shows the same generic “if an account exists…” outcome without confirming existence.
4. **Given** outbound mail is not configured, **When** reset is requested, **Then** the operator sees a clear failure that reset email cannot be sent (no silent success that implies delivery).

---

### User Story 4 - Owner creates additional operators (Priority: P2)

After the first owner account exists (from secure bootstrap), that owner opens a minimal private user-management UI and creates another operator (email + initial password or force-reset). The new operator can sign in locally and use private ops. Non-owners cannot create accounts. Public visitors never see this UI.

**Why this priority**: Matches chosen onboarding model without opening public registration; needed once the first owner can sign in.

**Independent Test**: Owner creates a second operator; that account signs in and opens `/ops/tools`; a non-owner operator cannot open the create-user controls.

**Acceptance Scenarios**:

1. **Given** a signed-in owner, **When** they create an active operator with a valid email, **Then** that account can sign in locally and access private ops.
2. **Given** a signed-in non-owner operator, **When** they attempt to open or use account-creation controls, **Then** they are denied.
3. **Given** no owner yet (empty store), **When** only bootstrap/runbook creates the first owner, **Then** private UI for creating users remains unavailable until that owner exists.

---

### User Story 5 - Cut over off external auth (Priority: P2)

After cutover, private access no longer depends on the previous cloud auth provider for sign-in, session, or password reset. Public catalog pages keep working without accounts. Only authorized private operator accounts can mutate the catalog. Public sign-up URLs no longer offer consumer registration (disabled/hidden).

**Why this priority**: Completes the migration intent; can follow immediately after P1 stories work.

**Independent Test**: With cloud auth credentials/env disabled or unused, local sign-in still gates `/ops`; public home/tools/news still load anonymously; `/auth/sign-up` is unavailable or clearly disabled.

**Acceptance Scenarios**:

1. **Given** cutover is complete, **When** an operator uses only local credentials, **Then** they can access private ops without a cloud-auth session.
2. **Given** cutover is complete, **When** a visitor browses public pages, **Then** no account is required.
3. **Given** a person who is not an authorized private operator, **When** they remain signed out or lack operator rights, **Then** they cannot perform ops mutations.
4. **Given** a visitor opens the old public sign-up URL, **When** the page loads, **Then** registration is not offered (404 or clear unavailable message).

---

### Edge Cases

- Concurrent sign-in from multiple devices: all valid sessions work until expiry or sign-out on that session; password change/reset invalidates outstanding reset tokens and SHOULD require re-auth on next sensitive action (at minimum: reset tokens invalidated).
- Rate limiting / lockout: repeated failed sign-ins are throttled or temporarily blocked without locking out unrelated public browsing.
- Email delivery delay: reset link remains usable until its expiry window ends.
- Operator email change: out of scope for v1 unless already supported; v1 assumes email is the stable account identifier.
- Empty operator store: private routes stay closed (fail closed); the first **owner** is created only via secure bootstrap/runbook, then uses the private UI to add operators.
- Duplicate email on create: owner create is rejected without creating a second account.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST authenticate private operators using credentials stored and verified against the project’s local private user store (same operational database environment used for radar data), not a third-party hosted auth service for session establishment.
- **FR-002**: Unauthenticated users MUST NOT access private operator surfaces (including the Tools ops panel) or perform catalog mutations.
- **FR-003**: Only authorized private operator accounts MUST access the ops panel and mutations (same security intent as today’s allowlisted operators).
- **FR-004**: Operators MUST be able to sign in with email and password.
- **FR-005**: Operators MUST be able to sign out and end the private session.
- **FR-006**: Operators MUST be able to opt into a longer-lived session (“remember me”) at sign-in; without it, sessions MUST be shorter-lived.
- **FR-007**: Operators MUST be able to request a password reset that delivers a time-limited reset path by email when outbound mail is configured.
- **FR-008**: Completing a valid reset MUST replace the password; invalid/expired/used reset paths MUST NOT change the password.
- **FR-009**: Sign-in and reset flows MUST NOT disclose whether an email is registered (generic errors/confirmations).
- **FR-010**: Public catalog browsing MUST remain available without an account.
- **FR-011**: After cutover, private sign-in, session, and password reset MUST NOT require the previous cloud auth provider to be available.
- **FR-012**: Password material MUST never be stored or logged in recoverable plaintext; only secure one-way secrets and opaque session/reset tokens as needed for the flows above.
- **FR-013**: Account creation in v1 MUST NOT be open public self-registration. The first **owner** MUST be created only via secure bootstrap/runbook. Additional operators MUST be creatable only by a signed-in owner through a minimal private user-management UI (email + credential setup). Non-owners MUST NOT create accounts.
- **FR-014**: Public consumer self-registration MUST NOT be offered. Existing public sign-up URLs MUST remain reachable as a path but MUST be disabled/hidden (404 or clear unavailable message)—not a working general “create account” product.
- **FR-015**: Sign-in, forgot-password, and reset-completion pages MUST remain available for private operators.

### Key Entities

- **Private operator account**: Email identity, active/disabled state, credential secret, owner vs operator privilege, timestamps for security events (e.g. password updated).
- **Owner**: Privileged private account that may create other operators; exactly the bootstrap path establishes the first owner.
- **Private session**: Ties a browser to an operator for a duration; longer if “remember me”; ends on sign-out or expiry.
- **Password reset request**: Time-limited, single-use capability bound to an account, delivered by email.
- **Authorization for ops**: Whether the account may use the Tools ops panel (authorized private operators only).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An authorized operator can complete local sign-in and open the ops panel in under 1 minute from the sign-in page (happy path).
- **SC-002**: 100% of spot-checks of private ops URLs without a session result in sign-in challenge and zero successful mutations.
- **SC-003**: Password reset for a known operator email can be completed end-to-end (request → email → new password → sign-in) in under 10 minutes when mail delivery is working.
- **SC-004**: After cutover, private access works with the previous cloud auth provider turned off or unused in a staging/production spot-check.
- **SC-005**: Public home and catalog pages remain usable without any account in the same spot-check.
- **SC-006**: Failed sign-in attempts do not expose whether the email exists (reviewer check on copy and responses).

## Assumptions

- “Postgre local” means the project’s own Postgres already used for radar data on the VPS/local stack—not a separate consumer identity cloud.
- v1 targets **private operator access**, not a public member area or multi-tenant SaaS accounts.
- Outbound email for reset is configured via project secrets (provider/SMTP as chosen in planning); without it, reset is explicitly unavailable.
- The Tools ops panel (feature 006) remains the primary private surface gated by this auth; owner user-management is a small adjacent private UI.
- Migrating historical cloud-auth user rows is not required if operators are re-bootstrapped locally; no promise to import every prior cloud account.
- Spanish/English UI copy can follow existing locale patterns; exact strings are planning/UI work.
- Env allowlist (`OPS_OPERATOR_EMAILS`) may be replaced or reduced once local authorized operators exist; product intent stays “only authorized operators mutate.”

## Out of Scope

- Social login (Google, GitHub, etc.)
- Public consumer profiles, billing, or community accounts
- Multi-factor authentication (may be a later feature)
- Invite-by-email as the primary onboarding path (owner UI create is required instead)
- Full RBAC product beyond owner vs operator for private access
- Keeping dual active auth systems (cloud + local) indefinitely after cutover

## Dependencies

- Existing private ops panel and operator allowlist intent (006)
- Working outbound email for password reset in environments where reset is required
- Local Postgres already serving the application data plane
