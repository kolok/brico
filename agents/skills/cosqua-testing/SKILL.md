---
name: cosqua-testing
description: >-
  COSQUA verification and tests: pnpm verify / make check, Vitest unit tests, Playwright e2e (desktop + mobile
  projects, French labels, helpers), agent hooks and CI. Use before finishing any change, when adding tests or
  when CI fails.
---

# COSQUA — Tests & verification

## Standard verification

```bash
make check       # = pnpm verify: typecheck + format:check + lint + vitest (what CI's verify job runs)
make fix         # prettier --write + eslint --fix
make e2e         # Playwright (db must be up; starts `next dev` on :3100, or E2E_PORT)
make e2e-install # once: Chromium for Playwright
```

## Agent hooks (Claude Code, `.claude/settings.json`)

| Hook                     | Effect                                                                                  |
| ------------------------ | --------------------------------------------------------------------------------------- |
| `PreToolUse` Bash        | `git-guard.mjs`: refuses git/gh write commands                                          |
| `PostToolUse` Edit/Write | `post-edit.mjs`: prettier + eslint --fix on the file, harness-sync reminder             |
| `Stop`                   | `verify.mjs`: `pnpm verify` must pass (skipped if nothing changed since last green run) |

Husky `pre-commit` runs `lint-staged` (prettier + eslint --fix on staged files) for humans.

## Unit tests (Vitest, `tests/unit/`)

- Pure modules only: permissions, KPIs, text/slug/natural sort, import parse/validate, AI registry/crypto,
  FR/EN message parity. `server-only` is stubbed (`vitest.config.mts`).
- Any change in `src/lib/{permissions,kpi,import,ai,crypto}` ⇒ a test.
- Run one file: `pnpm exec vitest run tests/unit/<file>.test.ts`.

## E2E (Playwright, `tests/e2e/`)

- Projects: `desktop` (all specs but `mobile.spec.ts`) and `mobile` (Pixel 7, `mobile.spec.ts`).
- Locale `fr-FR`: select by role + **French** label (`getByRole("button", { name: "Créer le projet" })`), use
  `exact: true` when a label is a prefix of another.
- Isolation: each test signs up its own user/org with `unique()` names — helpers in `tests/e2e/helpers.ts`
  (`signUp`, `createOrganization`, `createProject`, `newUserWithOrg`). The seeded super-admin is also usable.
- New visible feature ⇒ a scenario; new restriction ⇒ a refusal check in `access.spec.ts`.
- A dev server already running in this folder: reuse it with `E2E_PORT=3000 make e2e`.

## CI (`.github/workflows/ci.yml`)

`verify` (format-check, lint, typecheck, unit tests, audit) → `e2e` (Postgres 17, migrations, drift check,
seed, Playwright; traces uploaded on failure). `release.yml` publishes the images to GHCR after a green CI on
`main`.
