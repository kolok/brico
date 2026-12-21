---
name: cosqua-ui
description: >-
  COSQUA UI: shadcn "base-nova" on Base UI (not Radix), render= composition, controlled dialogs, shared
  components, Tailwind v4, dark mode, responsive (390px). Use for new components, forms, menus, dialogs, tables
  or layout changes.
---

# COSQUA — UI (shadcn / Base UI)

## Stack

- shadcn/ui **"base-nova"** on **`@base-ui/react`** — **not Radix**. Generated components in
  `src/components/ui/` (add with `pnpm dlx shadcn@latest add <name>`; keep local edits minimal).
- Tailwind CSS v4 (`src/app/globals.css`, no tailwind.config), `cn()` / `cva()`, lucide-react,
  next-themes (light/dark), sonner toasts.

## Required patterns

| Situation                         | Pattern                                                                    |
| --------------------------------- | -------------------------------------------------------------------------- |
| Link styled as a button/menu item | `render={<Link href="…" />}` — **never** `asChild`                         |
| Trigger that is not a `<button>`  | `nativeButton={false}`                                                     |
| `DropdownMenuLabel`               | Inside a `DropdownMenuGroup`                                               |
| Dialog opened from a menu         | Controlled dialog rendered **outside** the menu (`open` / `onOpenChange`)  |
| Delete / destructive confirmation | `ConfirmDialog` / `ConfirmButton` (`src/components/common/confirm-button`) |

## Shared components (`src/components/common/`)

`PageHeader` (title + breadcrumbs + actions) · `FormField` (label + error) · `SubmitButton` (pending state) ·
`SearchInput` (URL `?q=`) · `Markdown` · `use-action-feedback` (`useActionToast`, `useFieldError`,
`useErrorMessage`). Layout: `src/components/layout/` (sidebar, org switcher, user menu, language/theme).

Domain folders: `projects/`, `audit/`, `criteria/`, `libraries/`, `settings/`, `admin/`, `org/`, `auth/`.

## Responsive & accessibility

- Mobile first; check every page at **390px** (e2e project `mobile`, Pixel 7). Cards on mobile, tables from `md`.
- Sidebar: `Sheet` on mobile, collapsible on desktop. One `<main>` per page (the app shell owns it).
- Every icon-only button has a translated `aria-label`; form fields use `<Label htmlFor>`.
- No hard-coded text: see `cosqua-i18n`.
