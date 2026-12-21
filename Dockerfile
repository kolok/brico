# syntax=docker/dockerfile:1
# Production images (Next.js standalone output). Used by `docker compose --profile app up --build`:
#   runner  -> the app; applies pending migrations at startup, then serves on :3000.
#              Published to GHCR as ghcr.io/<owner>/cosqua by .github/workflows/release.yml.
#   migrate -> migrations + seed, for the local compose stack only (never published).

FROM node:22-alpine AS base
# pnpm through Corepack, at the version pinned by "packageManager" in package.json.
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    HUSKY=0
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY prisma ./prisma
COPY prisma.config.ts ./
# postinstall runs `prisma generate`, which only needs the schema.
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    DATABASE_URL=postgresql://build:build@localhost:5432/build pnpm install --frozen-lockfile

# Full toolchain: builds the app, and runs migrations + seed (`migrate` target, local only).
FROM base AS builder
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build pnpm exec prisma generate \
 && DATABASE_URL=postgresql://build:build@localhost:5432/build pnpm build

FROM builder AS migrate
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && pnpm exec prisma db seed"]

# Prisma CLI alone (+ dotenv, imported by prisma.config.ts) at the locked versions, with
# the schema and migrations: the standalone output does not ship it. The seed is not
# included (it needs tsx and app sources): run it from the `migrate` target if needed.
FROM deps AS prisma-cli
WORKDIR /prisma-cli
RUN PRISMA_VERSION=$(node -p "require('/app/node_modules/prisma/package.json').version") \
 && DOTENV_VERSION=$(node -p "require('/app/node_modules/dotenv/package.json').version") \
 && echo '{"private":true}' > package.json \
 && npm install --no-audit --no-fund "prisma@$PRISMA_VERSION" "dotenv@$DOTENV_VERSION"
COPY prisma.config.ts ./
COPY prisma/schema.prisma ./prisma/
COPY prisma/migrations ./prisma/migrations

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S nodejs -g 1001 && adduser -S nextjs -u 1001 -G nodejs
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=prisma-cli /prisma-cli /prisma-cli
USER nextjs
EXPOSE 3000
# Pending migrations first (no-op when up to date; Prisma takes an advisory lock, so
# concurrent starts are safe). If they fail, the container exits and the app never serves.
CMD ["sh", "-c", "cd /prisma-cli && node_modules/.bin/prisma migrate deploy && cd /app && exec node server.js"]
