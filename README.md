# COSQUA

Audits qualité de projets, critère par critère : importez vos référentiels (accessibilité, sécurité,
performance…), auditez vos projets en équipe, suivez la complétion et la conformité en temps réel,
avec un assistant IA multi-provider configuré par organisation.

## Démarrage rapide

Prérequis : **Node 22** (`nvm use`), **pnpm** (`corepack enable`, version fixée par `packageManager` dans `package.json`), **Docker**, `make`, `openssl`.

```bash
make setup   # .env + secrets, pnpm install, PostgreSQL (Docker), migrations, seed
make dev     # http://localhost:3000
```

Connectez-vous avec le super-admin du seed (`admin@cosqua.local` / `admin1234`, modifiables dans
`.env` avant `make setup`) ou créez un compte. Le seed crée aussi une organisation de démo, un projet
audité et un référentiel global d'exemple.

Le dossier est autonome : copié ailleurs, `make setup && make dev` suffit.

### Tout en Docker

```bash
make docker-up     # base + migrations/seed + app de production sur :3000 (APP_PORT)
make docker-down
```

## Fonctionnalités

- **Organisations** multi-membres avec rôles : lecteur (lecture seule), contributeur (projets,
  ressources, audits, statuts, commentaires, assistant IA), administrateur (organisation, membres,
  référentiels, tags, providers IA). Les **super-admins** gèrent les référentiels globaux et les
  utilisateurs.
- **Projets** et **ressources** (dépôts, infrastructure, documentation).
- **Référentiels** et **critères** : création manuelle, **import CSV/XLSX** en trois temps (fichier,
  aperçu, confirmation ; mise à jour par identifiant), export CSV. Exemple :
  [`public/samples/referentiel-exemple.csv`](public/samples/referentiel-exemple.csv).
- **Audits** : statut par critère, KPI de complétion et de conformité, filtres, archivage.
- **Commentaires** et **assistant IA** par critère (historique des conversations).
- **Providers IA** par organisation via le Vercel AI SDK : Anthropic, OpenAI, Mistral, Google
  Gemini, ou tout point d'accès compatible OpenAI (Ollama, LM Studio, vLLM). Les clés API sont
  chiffrées (AES-256-GCM) et jamais renvoyées au navigateur.
- **Authentification** par mot de passe (avec réinitialisation par email) et **SSO GitHub**.
- Interface **responsive**, thème clair/sombre, **français / anglais**.

## Configuration

Tout est dans [`.env.example`](.env.example) :

| Variable                                | Rôle                                                                   |
| --------------------------------------- | ---------------------------------------------------------------------- |
| `DATABASE_URL`, `DB_PORT`, `POSTGRES_*` | Base PostgreSQL (port **5433** par défaut)                             |
| `AUTH_SECRET`, `ENCRYPTION_KEY`         | Générés par `make setup` ; ne changez pas `ENCRYPTION_KEY` après coup  |
| `AUTH_URL`                              | URL publique de l'app                                                  |
| `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`  | SSO GitHub (callback : `<AUTH_URL>/api/auth/callback/github`)          |
| `SMTP_*`                                | Emails de réinitialisation (sinon le lien est affiché dans la console) |
| `SEED_ADMIN_*`                          | Compte super-admin créé par le seed                                    |

## Développement

```bash
make help          # toutes les commandes
make check         # typecheck + format + lint + tests unitaires (= pnpm verify)
make fix           # corrige le formatage (prettier) et ce qu'ESLint sait corriger
make e2e-install   # une fois : navigateur Playwright
make e2e           # tests end-to-end (serveur de dev sur :3100)
make migrate-dev name=<nom>   # nouvelle migration après modification de prisma/schema.prisma
make db-reset      # réinitialise la base (destructif)
```

Stack : Next.js 16, TypeScript, Prisma 7 + PostgreSQL 17, Auth.js v5, Tailwind CSS v4 + shadcn/ui
(Base UI), next-intl, Vercel AI SDK, Vitest, Playwright.

Un hook git `pre-commit` (husky + lint-staged, installé par `pnpm install`) formate et lint les fichiers
indexés.

## CI et publication

- [`ci.yml`](.github/workflows/ci.yml) (push sur `main`, pull requests) : job `verify` (format, lint, typecheck,
  tests unitaires, audit des dépendances), puis job `e2e` sur Postgres 17 (migrations, détection de migration
  manquante, seed, Playwright).
- [`release.yml`](.github/workflows/release.yml) : après une CI verte sur `main` (ou à la main), construit et
  publie sur GHCR `ghcr.io/<owner>/cosqua`, taggée par SHA et `latest`. Au démarrage, le conteneur applique
  les migrations en attente (`prisma migrate deploy`) avant de lancer le serveur ; le seed n'y est pas. Si le secret `INFRA_DISPATCH_TOKEN` est défini, demande ensuite le déploiement à
  `kolok/kimsufi-infra` (événement `deploy-cosqua`).

Architecture, conventions et dépannage : [AGENTS.md](AGENTS.md). Harnais pour agents IA (Claude Code,
Cursor) : [HARNESS.md](HARNESS.md).
