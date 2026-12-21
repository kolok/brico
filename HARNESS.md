# Harnais agent COSQUA (Cursor + Claude)

Ce dépôt embarque un **harnais** : règles, skills et hooks qui orientent les agents IA (Cursor Agent, Claude Code, CI) vers les mêmes conventions, sans dupliquer la documentation technique de [AGENTS.md](./AGENTS.md).

Le harnais est **autonome** : tous les chemins sont relatifs à ce dossier, qui peut être copié ailleurs tel quel.

## Objectifs

1. **Un seul référentiel** pour les workflows agent (skills, manifeste, hooks).
2. **Compatibilité Cursor et Claude** : les skills vivent sous `agents/skills/` ; Cursor les charge via `.cursor/skills` (lien symbolique).
3. **Délégation aux modèles adaptés** : les tâches simples ne consomment pas le modèle le plus capable.
4. **Maintenance automatique** : après modification d'un fichier « structurant », l'agent vérifie si le harnais doit suivre (hook + skill `harness-sync`).
5. **Git en lecture seule** : l'agent **ne lance jamais** de commande git ou `gh` qui modifie le dépôt — **pas de `commit`, pas de `push`**, pas de `add`, rebase, merge, etc.

## Git : lecture seule (obligatoire)

| Autorisé (exemples)                                                   | Interdit                                                                |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `git status`, `git diff`, `git log`, `git show`, `git branch` (liste) | `git commit`, `git push`, `git add`                                     |
| `git rev-parse`, `git merge-base`, `git blame`                        | `git reset`, `git rebase`, `git merge`, `git cherry-pick`, `git revert` |
| `gh pr view`, `gh run list`                                           | `gh pr create`, `gh repo create`, `gh release create`                   |

- **Cursor** : le hook `beforeShellExecution` (`.cursor/hooks/git-no-write.sh`) bloque ces commandes.
- **Claude Code** : `.claude/settings.json` les refuse ; la règle s'applique aussi sans hook — ne pas la contourner.

Si l'utilisateur veut versionner : proposer le message de commit et les commandes à lancer **lui-même**. Voir [agents/skills/no-git-writes/SKILL.md](agents/skills/no-git-writes/SKILL.md).

## Arborescence

```
cosqua/
├── HARNESS.md                    # Ce fichier — point d'entrée du harnais
├── AGENTS.md                     # Doc technique pour agents (stack, commandes, conventions)
├── CLAUDE.md                     # Point d'entrée Claude Code (importe AGENTS.md)
├── .claude/                      # CLAUDE.md (rappels) + settings.json (permissions)
├── agents/
│   ├── harness-manifest.json     # Fichiers du harnais + déclencheurs de mise à jour
│   └── skills/                   # Skills projet (source unique)
└── .cursor/
    ├── hooks.json                # Hooks Cursor (session, post-édition, sous-agents, git)
    ├── hooks/                    # Scripts de hook (bash + python3)
    ├── rules/*.mdc               # Règles Cursor persistantes
    └── skills → ../agents/skills # Lien symbolique
```

## Délégation : modèles et sous-agents

Réserver le modèle principal aux décisions d'architecture, aux changements transverses et aux bugs ambigus. Déléguer le reste à des **modèles plus légers** ou à des **sous-agents** dès que la tâche est bornée et peu risquée.

| Type de tâche                                                  | Délégation recommandée                                 |
| -------------------------------------------------------------- | ------------------------------------------------------ |
| Recherche de fichiers, « où est X ? », cartographie rapide     | Sous-agent `explore` (rapide)                          |
| Lint, format, typecheck, un fichier de test, commandes Make    | Shell direct / modèle rapide, sans refactor au passage |
| Ajout de traductions FR/EN, composant UI isolé                 | Modèle rapide, puis `make check`                       |
| Investigation CI                                               | Sous-agent dédié                                       |
| Schéma Prisma + migration, auth, permissions, import, IA, perf | **Modèle principal** + lecture d'`AGENTS.md`           |

**Anti-patterns** : le modèle le plus puissant pour renommer une variable ou reformater ; 50 lectures de fichiers sans sous-agent d'exploration.

Voir [agents/skills/delegate-tasks/SKILL.md](agents/skills/delegate-tasks/SKILL.md).

## Skills projet

| Skill            | Quand l'utiliser                                                                       |
| ---------------- | -------------------------------------------------------------------------------------- |
| `cosqua-app`     | Tout travail de code dans l'application (Next.js, Prisma, auth, i18n, tests)           |
| `delegate-tasks` | Avant un gros travail — choisir modèle / sous-agent                                    |
| `harness-sync`   | Après changement de `package.json`, Makefile, schéma Prisma, docker, auth, permissions |
| `no-git-writes`  | Avant toute commande `git` / `gh` — lecture seule uniquement                           |

## Hooks Cursor

Configurés dans [.cursor/hooks.json](.cursor/hooks.json) :

| Événement                              | Rôle                                                            |
| -------------------------------------- | --------------------------------------------------------------- |
| `sessionStart`                         | Rappel : lire `HARNESS.md` / `AGENTS.md`, délégation, git       |
| `postToolUse` (`Write` / `StrReplace`) | Vérifie si le fichier modifié impose une mise à jour du harnais |
| `subagentStart`                        | Rappel de délégation selon le type de sous-agent                |
| `beforeShellExecution` (`git` / `gh`)  | Refuse commit, push, add et autres écritures git/gh             |

Claude Code n'exécute pas ces hooks : les mêmes règles sont dans ce fichier, dans `.claude/` et dans la règle Cursor `harness-governance.mdc` — **à appliquer manuellement**.

## Quand mettre à jour le harnais

Dès qu'un changement touche :

- `package.json`, `Makefile`, `docker-compose.yml`, `Dockerfile`, `.env.example`
- `prisma/schema.prisma` ou les migrations
- `src/auth.ts`, `src/proxy.ts`, `src/lib/permissions.ts`, `src/lib/session.ts`
- les conventions décrites dans `AGENTS.md`

Mettre alors à jour `agents/harness-manifest.json`, le skill concerné, `.cursor/rules/*.mdc` et les sections pertinentes d'`AGENTS.md`. Le hook `harness-sync-check` renvoie un rappel ; l'agent doit **proposer** les mises à jour, pas les ignorer.

## Checklist agent (fin de tâche)

- [ ] `make check` (lint + typecheck + tests unitaires) ; `make e2e` si un parcours UI a changé
- [ ] Clés de traduction ajoutées en FR **et** EN
- [ ] Toute nouvelle Server Action passe par `requirePermission` + chargement filtré par organisation
- [ ] Fichier structurant modifié : harnais à jour, ou « non nécessaire » justifié
- [ ] Diff minimal, code en anglais
- [ ] Aucune commande git/gh en écriture exécutée par l'agent

## Évolution du harnais

Nouveau skill : `agents/skills/<nom>/SKILL.md`. Nouvelle règle Cursor : `.cursor/rules/<nom>.mdc`. Enregistrer les nouveaux chemins dans `agents/harness-manifest.json`.
