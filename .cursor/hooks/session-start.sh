#!/usr/bin/env bash
# Injects the harness context when a Cursor session starts.
set -euo pipefail

cat <<'JSON'
{
  "additional_context": "COSQUA harness: read HARNESS.md and AGENTS.md at the project root, then the cosqua-overview skill (index of per-area skills) (Next.js 16 + Prisma 7 + Auth.js v5 + next-intl + AI SDK). NEVER run git/gh write commands (no commit, push, add, rebase…) — read-only git only; the user commits (no-git-writes skill). Delegate simple/bounded work to faster models or subagents. Every Server Action: requirePermission + org-scoped loading. Add UI text to messages/fr.json AND messages/en.json. Finish with `make check` (= pnpm verify; `make fix` for formatting). After structural edits, apply harness-sync if the hook reminds you."
}
JSON
