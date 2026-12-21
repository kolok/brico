# COSQUA — development commands. Run `make help` for the list.
SHELL := /bin/sh
.DEFAULT_GOAL := help

.PHONY: help setup env install db-up db-down db-logs db-reset wait-db migrate migrate-dev generate seed dev build start test test-watch e2e e2e-install docker-up docker-down lint format typecheck check clean

help: ## Show this help
	@grep -hE '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'

setup: env install db-up wait-db migrate seed ## First-time setup: .env, deps, database, migrations, seed
	@echo "\n✅ Setup done. Run 'make dev' then open http://localhost:3000"

env: ## Create .env from .env.example and generate secrets
	@./scripts/init-env.sh

install: ## Install npm dependencies and generate the Prisma client
	npm ci
	npx prisma generate

db-up: ## Start PostgreSQL (docker compose)
	docker compose up -d db

wait-db:
	@./scripts/wait-db.sh

db-down: ## Stop PostgreSQL
	docker compose down

db-logs: ## Stream database logs
	docker compose logs -f db

db-reset: ## Drop the database, re-apply migrations and seed (destructive)
	npx prisma migrate reset --force

migrate: ## Apply migrations (production-safe)
	npx prisma migrate deploy

migrate-dev: ## Create a new migration from schema changes (name=<migration_name>)
	npx prisma migrate dev $(if $(name),--name $(name),)

generate: ## Regenerate the Prisma client
	npx prisma generate

seed: ## Seed the super-admin, demo organization and sample library
	npx prisma db seed

dev: db-up wait-db ## Start the database and the Next.js dev server
	npm run dev

build: ## Production build
	npm run build

start: ## Start the production server (after build)
	npm run start

test: ## Unit tests (Vitest)
	npm run test

test-watch: ## Unit tests in watch mode
	npm run test:watch

e2e-install: ## Download the Playwright browser (once)
	npx playwright install chromium

e2e: db-up wait-db ## End-to-end tests (Playwright; starts its own dev server on :3100)
	npm run e2e

docker-up: env ## Run the whole app in Docker (db + migrations/seed + app on :3000)
	docker compose --profile app up --build -d

docker-down: ## Stop the Docker app and database
	docker compose --profile app down

lint: ## ESLint
	npm run lint

format: ## Prettier
	npm run format

typecheck: ## TypeScript
	npm run typecheck

check: lint typecheck test ## Lint + typecheck + unit tests

clean: ## Remove build artefacts
	rm -rf .next coverage test-results playwright-report tsconfig.tsbuildinfo
