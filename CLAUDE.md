# CLAUDE.md

@AGENTS.md

Claude Code specifics:

- Harness: [HARNESS.md](./HARNESS.md) and [.claude/CLAUDE.md](./.claude/CLAUDE.md). Cursor hooks do not run in
  Claude Code: apply the `harness-sync` skill manually after structural edits.
- **Never run git/gh write commands** (no commit, push, add…). Skill `agents/skills/no-git-writes`.
- Before finishing a task: `make check` (and `make e2e` when UI flows changed).
