# Claude Code — COSQUA

Ce dépôt utilise le même harnais agent que Cursor.

**Lire en priorité** : [../HARNESS.md](../HARNESS.md) puis [../AGENTS.md](../AGENTS.md).

- **Délégation** : tâches simples → modèle rapide / exploration ciblée ; architecture → modèle principal. Voir `agents/skills/delegate-tasks/SKILL.md`.
- **Skills projet** : `agents/skills/` (`cosqua-app`, `delegate-tasks`, `harness-sync`, `no-git-writes`).
- **Hooks** : les hooks Cursor (`.cursor/hooks.json`) ne s'exécutent pas dans Claude Code — appliquer manuellement `harness-sync` après changements structurants.
- **Git** : **jamais** de `commit`, `push`, `add` ni autre écriture git/gh — skill `no-git-writes`.
