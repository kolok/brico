# syntax=docker/dockerfile:1
# Production images (Next.js standalone output). Used by `docker compose --profile app up --build`
# and published to GHCR by .github/workflows/release.yml:
#   runner  -> ghcr.io/<owner>/cosqua          (default target)
#   migrate -> ghcr.io/<owner>/cosqua-migrate  (migrations + seed)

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

# Full toolchain: builds the app, and runs migrations + seed (`migrate` target).
FROM base AS builder
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build pnpm exec prisma generate \
 && DATABASE_URL=postgresql://build:build@localhost:5432/build pnpm build

FROM builder AS migrate
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && pnpm exec prisma db seed"]

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S nodejs -g 1001 && adduser -S nextjs -u 1001 -G nodejs
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
