---
name: cosqua-overview
description: >-
  Overview of the COSQUA repo (multi-organization quality audit app), quick start, stack and index of the project
  skills. Use at the start of any work on this repo or when product/architecture context is needed.
---

# COSQUA — Overview

Organizations audit their **projects** against quality **libraries** (accessibility, security, performance…),
criterion by criterion: each audit criterion gets a status, comments and an AI assistant; KPIs (completion,
compliance) are computed live. Libraries are per organization or global (super-admin), and can be imported
from CSV/XLSX.

**Language:** code, comments, tests, agent docs in **English**; UI text through next-intl (**FR default**, EN).

## Quick start

```bash
make setup   # .env + secrets, pnpm install, db (Docker, port 5433), migrations, seed
make dev     # http://localhost:3000 — admin@cosqua.local / admin1234 (SEED_ADMIN_*)
```

## Agent documentation

- `AGENTS.md` — stack, layout, commands, conventions (source of truth)
- `HARNESS.md` — delegation, git policy, hooks, end-of-task checklist
- `README.md` — setup, GitHub OAuth, Docker, CI/release

## Skills by area (`agents/skills/`, also `.claude/skills` and `.cursor/skills`)

| Skill                     | Area                                                                 |
| ------------------------- | -------------------------------------------------------------------- |
| `cosqua-nextjs`           | App Router, Server Actions, route handlers, org-scoped data access   |
| `cosqua-auth-permissions` | Auth.js (password + GitHub), current organization, role matrix       |
| `cosqua-data`             | Prisma 7 schema, migrations, partial indexes, seed, KPIs             |
| `cosqua-ui`               | shadcn « base-nova » (Base UI), shared components, responsive        |
| `cosqua-i18n`             | next-intl, `messages/fr.json` + `en.json`, typed keys, error codes   |
| `cosqua-ai`               | AI providers per organization, AI SDK registry, encrypted keys, chat |
| `cosqua-import`           | Library import CSV/XLSX: parse → validate → plan → apply, CSV export |
| `cosqua-testing`          | `pnpm verify`, Vitest, Playwright (desktop + mobile), hooks          |
| `delegate-tasks`          | Choosing a lighter model / subagent for bounded work                 |
| `harness-sync`            | Updating the harness after structural changes                        |
| `no-git-writes`           | Git/gh read-only policy                                              |

Load the skill that matches the task before implementing.

## Golden rules

1. Every Server Action / route handler: `requirePermission(action)` then **org-scoped** loading.
2. No hard-coded UI text: keys in `messages/fr.json` **and** `messages/en.json`.
3. Base UI, not Radix: `render={<Link/>}`, never `asChild`.
4. Mobile first: pages must work at 390px.
5. `pnpm verify` green before handing back (Stop hook); `make e2e` when a UI flow changed.
6. Never run git/gh write commands.
