# AGENTS.md — COSQUA

Guidance for AI agents (Claude Code, Cursor, CI) working in this repository.
Agent harness (delegation, git policy, skills, hooks): **[HARNESS.md](./HARNESS.md)**.

## What COSQUA is

A multi-organization **quality audit** web app: organizations audit their projects against quality
libraries (accessibility, security, performance…), criterion by criterion, with live KPIs, comments
and an AI assistant (multi-provider, configured per organization).

## Stack

| Layer     | Choice                                                                                                 |
| --------- | ------------------------------------------------------------------------------------------------------ |
| Framework | **Next.js 16** (App Router, Server Components, Server Actions, Turbopack) — see block below            |
| Language  | TypeScript (strict), Node 22 (`.nvmrc`), **pnpm** (`packageManager` in `package.json`)                 |
| Database  | PostgreSQL 17 (Docker, port **5433**) + **Prisma 7** (`prisma-client` generator, `@prisma/adapter-pg`) |
| Auth      | **Auth.js v5** (`next-auth@beta`): credentials (bcrypt) + GitHub OAuth, JWT sessions                   |
| UI        | Tailwind CSS v4, **shadcn/ui “base-nova” (Base UI, not Radix)**, lucide-react, next-themes, sonner     |
| i18n      | **next-intl**, no locale prefix in URLs; FR default, EN; cookie `NEXT_LOCALE`                          |
| AI        | **Vercel AI SDK** (`ai`, `@ai-sdk/*`): Anthropic, OpenAI, Mistral, Google, OpenAI-compatible           |
| Import    | papaparse (CSV), read-excel-file (XLSX)                                                                |
| Tests     | Vitest (unit), Playwright (e2e)                                                                        |

## Commands (`make help` lists everything)

| Task                       | Command                                                                           |
| -------------------------- | --------------------------------------------------------------------------------- |
| First-time setup           | `make setup` (.env + secrets, pnpm install, db, migrate, seed)                    |
| Dev server (starts the db) | `make dev` → http://localhost:3000                                                |
| Full quality gate          | `make check` (= `pnpm verify`: typecheck + format check + lint + unit tests)      |
| Auto-fix format + lint     | `make fix`                                                                        |
| Unit tests                 | `make test` (or `pnpm exec vitest run tests/unit/<file>`)                         |
| E2E tests                  | `make e2e-install` once, then `make e2e`                                          |
| New migration              | edit `prisma/schema.prisma`, `make migrate-dev name=<name>`, then `make generate` |
| Reset db (destructive)     | `make db-reset`                                                                   |
| Production in Docker       | `make docker-up` / `make docker-down`                                             |

CI (`.github/workflows/ci.yml`): `verify` (format, lint, typecheck, unit tests, audit) then `e2e` (Postgres 17,
migrations + drift check, seed, Playwright). `release.yml` publishes the `cosqua` image to
GHCR after a green CI on `main`; it applies pending migrations at startup (no seed). Dependabot groups updates by stack (`.github/dependabot.yml`).

Project skills (`agents/skills/`, exposed as `.claude/skills` and `.cursor/skills`): start with
`cosqua-overview`, which indexes one skill per area (Next.js, auth/permissions, data, UI, i18n, AI, import,
testing).

Seeded super-admin: `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from `.env` (defaults `admin@cosqua.local` / `admin1234`).

## Layout

```
src/
├── app/
│   ├── (public)/      landing, login, signup, forgot/reset password
│   ├── (bare)/        onboarding (first organization), forbidden
│   ├── (app)/         authenticated app: dashboard, projects, libraries, settings, admin
│   └── api/           auth, AI chat stream (/api/ai/criteria/[id]), library CSV export
├── server/
│   ├── actions/       Server Actions, one file per domain ("use server")
│   ├── data/          org-scoped loaders (getProjectForOrg, …) and KPI queries
│   └── import.ts      library import: plan (dry run) + apply (transaction)
├── lib/               pure or shared modules: permissions, kpi, slug, crypto, session, action, import/, ai/
├── components/        ui/ (shadcn, generated), layout/, common/, and one folder per domain
├── i18n/              locale negotiation + next-intl request config
├── auth.ts            Auth.js configuration
└── proxy.ts           Next 16 "proxy" (ex-middleware): optimistic session check
messages/              fr.json (source of the message types), en.json
prisma/                schema.prisma, migrations/, seed.ts
tests/unit, tests/e2e
```

## Conventions (must follow)

- **Authorization**: every Server Action / route handler starts with `requirePermission(action)` (or
  `requirePagePermission` in pages) from `src/lib/session.ts`, then loads records **scoped to the
  current organization** (`src/server/data/scoped.ts`). Never trust an id from the client without the
  org filter. The role matrix lives in `src/lib/permissions.ts` (READER ⊂ WRITER ⊂ ADMIN; `isSuperAdmin`
  for global libraries and users). UI hides what `can(role, action)` denies, but the server decides.
- **Server Actions** return `ActionResult` via `runAction()` (`src/lib/action.ts`); throw
  `ActionError(code)` for business errors. Codes are translated client-side (`errors.*`,
  `validation.*`). Validate inputs with **zod**; schema messages are translation keys.
- **i18n**: no hard-coded UI text. Add keys to **both** `messages/fr.json` and `messages/en.json`
  (a unit test checks parity; `pnpm typecheck` checks keys).
- **Base UI, not Radix**: use `render={<Link …/>}` instead of `asChild`; `DropdownMenuLabel` must be
  inside `DropdownMenuGroup`; never mount a dialog inside a dropdown menu — use controlled dialogs
  (`ConfirmDialog`, `ResourceDialog`) rendered outside the menu.
- **Responsive**: mobile first; check pages at 390px (e2e `mobile` project).
- **Secrets**: AI keys are encrypted with AES-256-GCM (`src/lib/crypto.ts`, `ENCRYPTION_KEY`) and
  only exposed as `AIProviderDTO` (no key, masked hint).
- **Prisma**: import the client from `@/lib/db` (server only). Generated client is in
  `src/generated/prisma` (git-ignored; `pnpm install` / `make generate` recreate it). Partial unique
  indexes (one default membership per user, one default provider per org, global slugs) are declared
  with the `partialIndexes` preview feature.
- **pnpm only** (no npm/yarn, no `package-lock.json`). Dependencies allowed to run install scripts and
  overrides live in `pnpm-workspace.yaml`.
- Code, comments and commit messages in **English**. Never commit `.env`, `src/generated/`, `.next/`.

## Troubleshooting

- `Can't reach database server` → `make db-up` (port `DB_PORT`, default 5433; check `.env` `DATABASE_URL`).
- `Cannot find module '@/generated/prisma/client'` → `make generate`.
- Type errors on `PageProps` / `RouteContext` → `rm -rf .next && pnpm exec next typegen`.
- Login redirects to the wrong port → `AUTH_URL` in `.env` must match the URL you browse.
- GitHub button missing → set `AUTH_GITHUB_ID` and `AUTH_GITHUB_SECRET` (callback `<AUTH_URL>/api/auth/callback/github`).
- Password-reset emails print to the server console when `SMTP_HOST` is empty.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
