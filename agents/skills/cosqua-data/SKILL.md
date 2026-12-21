---
name: cosqua-data
description: >-
  COSQUA data layer: Prisma 7 schema (prisma-client generator, adapter-pg, partialIndexes), migrations, seed,
  KPI computation and natural sorting. Use for schema changes, migrations, queries, seed data or audit KPIs.
---

# COSQUA — Data (Prisma 7 + PostgreSQL 17)

## Setup

- Schema `prisma/schema.prisma`; generator `prisma-client` → `src/generated/prisma` (git-ignored, recreated by
  `pnpm install` / `make generate`). Import types from `@/generated/prisma/{client,enums}`.
- Runtime client: `import { prisma } from "@/lib/db"` (server only, `@prisma/adapter-pg`).
- `prisma.config.ts`: datasource from `DATABASE_URL`, seed command (`tsx prisma/seed.ts`).
- Local db: Docker `db` service, port **5433** (`make db-up`).

## Model (main entities)

`User` · `Organization` · `Membership(role, isDefault)` · `Project` · `Resource` · `Tag` (org or global) ·
`AuditLibrary` (org or global, `organizationId = null`) · `Criterion(publicId)` · `ProjectAudit` ·
`ProjectAuditCriterion(status)` · `Comment` · `AIProvider` · `AiSession` / `AiMessage`.

Partial unique indexes (`previewFeatures = ["partialIndexes"]`, `@@unique(..., where: {...})`): one default
membership per user, one default AI provider per org, global tag/library slugs and names.

## Schema change workflow

1. Edit `prisma/schema.prisma`.
2. `make migrate-dev name=<snake_case_name>` (creates + applies the migration), then `make generate`.
3. Adapt `prisma/seed.ts` (idempotent: upserts) if needed.
4. CI checks drift: `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code`.

**Never edit an applied migration**; add a new one. `make db-reset` is destructive (ask first).

## Queries

- Always filter by `organizationId` (directly or through the parent: `project: { organizationId }`).
  Usable libraries = org's + global: `usableLibrariesWhere(orgId)` in `src/server/data/scoped.ts`.
- Multi-step writes: `prisma.$transaction(async (tx) => …)`.

## KPIs & sorting

- Pure logic in `src/lib/kpi.ts` (`countsFromGroups`, `completionPercentage`, `compliancePercentage`,
  `computeKpis`) — every change needs a test in `tests/unit/kpi.test.ts`.
- DB aggregation (`groupBy` on status) in `src/server/data/kpis.ts`.
- Criteria sort naturally by `publicId` (`src/lib/natural-sort.ts`: `1.2` < `1.10`).

## Seed

`make seed`: super-admin (`SEED_ADMIN_*`), global « Référentiel d'exemple » from
`public/samples/referentiel-exemple.csv`, « Organisation de démo » with a project and an audit.
