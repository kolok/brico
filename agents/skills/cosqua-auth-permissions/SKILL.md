---
name: cosqua-auth-permissions
description: >-
  COSQUA authentication (Auth.js v5: email/password + GitHub OAuth, JWT sessions, password reset), current
  organization and role-based permissions (READER ⊂ WRITER ⊂ ADMIN, super-admin). Use for login, signup,
  sessions, OAuth, memberships, roles or any new permission.
---

# COSQUA — Auth & permissions

## Authentication (`src/auth.ts`)

- **next-auth 5 (beta)**, Prisma adapter, **JWT** sessions (required by Credentials), `trustHost: true`.
- Credentials: bcrypt hash in `User.passwordHash` (`src/lib/passwords.ts`); signup/reset actions in
  `src/server/actions/auth.ts`. Reset tokens are hashed and expire; mail via SMTP, or printed to the server
  console when `SMTP_HOST` is empty.
- GitHub: enabled only when `AUTH_GITHUB_ID` + `AUTH_GITHUB_SECRET` are set (`githubEnabled`); callback
  `<AUTH_URL>/api/auth/callback/github`; links to an existing account with the same (verified) email.
- `AUTH_URL` must match the URL you browse (dev 3000, e2e 3100). Never print `.env` secrets.

## Current organization (`src/lib/session.ts`)

- Cookie `cosqua_org` (`CURRENT_ORG_COOKIE`), always re-validated against the user's memberships; falls back to
  the default membership, then the first; none → `/onboarding`.
- Guards: `requireUser()`, `requireSuperAdmin()`, `requireOrgContext()`, `requirePermission(action)`
  (actions/route handlers), `requirePagePermission(action)` (pages → `/forbidden`).

## Permission matrix (`src/lib/permissions.ts`)

- `ACTIONS` lists `<domain>:<verb>`; `READER` (view), `WRITER` (+ projects, resources, audits, criterion
  status, comments, `ai:use`), `ADMIN` (+ org, members, AI providers, libraries, import, tags, moderation).
- `can(role, action)` is pure and used by the UI to **hide** controls; the server check is what protects.
- `isSuperAdmin` (user flag): global libraries/tags, global import, `/admin` (users).

## Adding a permission

1. Add the action to `ACTIONS` and to the right role list (lowest role that needs it).
2. Update `tests/unit/permissions.test.ts` (matrix expectations).
3. Use it in the action/page (`requirePermission`) and in the UI (`can`).
4. Add an e2e check in `tests/e2e/access.spec.ts` if a role must be refused something.

## Invariants

- Cannot remove/demote the last ADMIN of an organization.
- One default membership per user (partial unique index, see `cosqua-data`).
- A record from another organization is **404**, never 403 (no existence leak).
