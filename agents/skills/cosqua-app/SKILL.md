---
name: cosqua-app
description: Development workflow for the COSQUA Next.js app (App Router, Server Actions, Prisma, Auth.js, next-intl, AI SDK, Vitest/Playwright). Use for any code change in src/, prisma/, messages/ or tests/.
---

# COSQUA app

## Before coding

1. Read [AGENTS.md](../../../AGENTS.md) (stack, layout, conventions). Next.js 16 differs from older
   versions: check `node_modules/next/dist/docs/` before using an unfamiliar API.
2. Simple tasks (grep, one test, format, translations): delegate — see [delegate-tasks](../delegate-tasks/SKILL.md).

## Recipes

**New mutation**

1. Add a Server Action in `src/server/actions/<domain>.ts` wrapped in `runAction()`.
2. First line: `const ctx = await requirePermission("<domain>:<verb>")` (add the action to
   `src/lib/permissions.ts` and the role matrix if new — update `tests/unit/permissions.test.ts`).
3. Load records with the org-scoped helpers in `src/server/data/scoped.ts`.
4. Validate with zod; error messages are translation keys. `revalidatePath()` what changed.
5. Client: `useActionState` / `useTransition` + `useActionToast()` / `useFieldError()`.

**New page** under `src/app/(app)/…`: `requireOrgContext()` or `requirePagePermission(action)`,
`PageHeader` with breadcrumbs, translated `generateMetadata`. Check it at 390px wide.

**Schema change**: edit `prisma/schema.prisma` → `make migrate-dev name=<name>` → `make generate`
→ adapt seed if needed. Never edit an applied migration.

**Text**: add keys to `messages/fr.json` and `messages/en.json` (same keys).

## Commands

| Action        | Command                                    |
| ------------- | ------------------------------------------ |
| Dev           | `make dev`                                 |
| Quality gate  | `make check`                               |
| One unit test | `npx vitest run tests/unit/<file>.test.ts` |
| E2E           | `make e2e` (`make e2e-install` once)       |
| Format        | `make format`                              |

## After the change

- Structural file touched (package.json, Makefile, schema, auth, permissions, docker) → [harness-sync](../harness-sync/SKILL.md).
- No git writes ([no-git-writes](../no-git-writes/SKILL.md)).
