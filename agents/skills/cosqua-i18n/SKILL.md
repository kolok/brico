---
name: cosqua-i18n
description: >-
  COSQUA internationalization with next-intl (FR default, EN, no locale prefix, NEXT_LOCALE cookie), typed
  message keys, translated action error and validation codes. Use whenever UI text, error codes, metadata or
  emails change.
---

# COSQUA — i18n (next-intl)

## Setup

- Locales `fr` (default) and `en` — `src/i18n/config.ts`. **No locale prefix** in URLs.
- Locale = cookie `NEXT_LOCALE` (language switcher) → `Accept-Language` → `fr` (`src/i18n/request.ts`).
- Messages: `messages/fr.json` (**source of the types**, `src/types/next-intl.d.ts`) and `messages/en.json`.

## Rules

1. No hard-coded UI string: `useTranslations("ns")` (client) / `getTranslations("ns")` (server, metadata).
2. Add every key to **both** files, same nesting. `pnpm typecheck` fails on a key missing from `fr.json`;
   `tests/unit/messages.test.ts` fails when `fr` and `en` keys differ.
3. Reuse existing namespaces: `common`, `errors`, `validation`, `nav`, `roles`, `status`, then one per domain
   (`projects`, `audits`, `criteria`, `libraries`, `import`, `aiProviders`, `admin`…).
4. ICU syntax for plurals/variables: `"{count, plural, one {# critère} other {# critères}}"`.

## Error codes

- Server Actions throw `ActionError("<code>")`; zod schemas use codes as messages (`"required"`, `"too_long"`).
- Client translates with `useErrorMessage()` → `errors.<code>` and `useFieldError()` → `validation.<code>`.
- New code ⇒ add `errors.<code>` / `validation.<code>` in FR and EN (unknown codes fall back to
  `errors.unexpected`).

## E2E

Tests run with locale `fr-FR`: selectors use the **French** labels from `messages/fr.json`.
