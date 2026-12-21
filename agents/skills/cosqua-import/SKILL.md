---
name: cosqua-import
description: >-
  COSQUA quality library import from CSV/XLSX (papaparse, read-excel-file): parse, validate, dry-run plan, apply
  in a transaction, tags created on the fly, org or global scope, CSV export. Use for the import wizard,
  accepted columns, library export or sample files.
---

# COSQUA — Library import / export

## Pipeline

| Step                                   | Path                                                                           |
| -------------------------------------- | ------------------------------------------------------------------------------ |
| 1. Parse file → raw rows               | `src/lib/import/parse.ts` (`parseImportFile`, `detectKind`, `MAX_IMPORT_ROWS`) |
| 2. Validate rows (zod)                 | `src/lib/import/validate.ts` (`validateRows`, `splitTags`, `IMPORT_COLUMNS`)   |
| 3. Plan (dry run: new / updated)       | `src/server/import.ts` `planImport(scope, target, …)`                          |
| 4. Apply (transaction, upserts)        | `src/server/import.ts` `applyImport(scope, target, …)`                         |
| Server Actions                         | `src/server/actions/libraries.ts` (`previewImportAction`, `applyImportAction`) |
| Wizard UI (upload → preview → confirm) | `src/components/libraries/import-wizard.tsx`, `/libraries/import`              |
| CSV export                             | `src/lib/import/export.ts` + `src/app/api/libraries/…`                         |

## Format

- Columns (headers normalized, unknown ones ignored): `public_id`, `name`, `description`, `tags`
  (comma-separated), optional `audit_library` (name or slug; otherwise the target chosen in the UI).
- Upsert key: `(library, publicId)`. Tags are created in the scope (org, or global for the super-admin).
- Sample: `public/samples/referentiel-exemple.csv`; XLSX fixture `tests/fixtures/criteria.xlsx`.

## Rules

- Scope: `library:import` (org ADMIN) → `{ kind: "org", organizationId }`; super-admin `/admin` →
  `{ kind: "global" }`. Never let an org import into a global or foreign library.
- Parse/validate are **pure**: every change needs a test in `tests/unit/import.test.ts`.
- Row errors are codes `{ line, field, code }` translated with `validation.<code>` (FR + EN).
- Export must stay symmetrical with import (re-importing an export changes nothing).
