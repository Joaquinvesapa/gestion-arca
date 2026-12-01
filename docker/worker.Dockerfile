# syntax=docker/dockerfile:1
# Worker + one-shot migrate image. Build context: repo root.
#   docker build -f docker/worker.Dockerfile -t gestion-arca-worker .                    (worker, default)
#   docker build -f docker/worker.Dockerfile --target migrate -t gestion-arca-migrate .  (prisma migrate deploy)
#
# Why node:26-slim + `playwright install --with-deps chromium` instead of the
# official mcr.microsoft.com/playwright image: that image pins its own Node
# (not 26), and the worker runs TypeScript with Node 26 native type stripping.
# Installing Chromium on top of node:26-slim keeps the runtime at Node 26.
ARG NODE_IMAGE=node:26-slim

FROM ${NODE_IMAGE} AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH CI=true
RUN npm install -g pnpm@12.15.0 turbo@2.11.13 && npm cache clean --force
WORKDIR /repo

# 1. Prune the monorepo down to the worker and its workspace dependencies.
FROM base AS prune
COPY . .
RUN turbo prune @gestion-arca/worker --docker

# 2. Install dependencies and generate the Prisma client.
FROM base AS deps
COPY --from=prune --chmod=a+rX /repo/out/json/ .
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --store-dir /pnpm/store
COPY --from=prune --chmod=a+rX /repo/out/full/ .
RUN pnpm --filter @gestion-arca/db db:generate

# 3. One-shot migration job: `pnpm --filter @gestion-arca/db migrate:deploy`.
#    Needs DATABASE_URL at run time. Exits 0 when the schema is up to date.
FROM deps AS migrate
ENV NODE_ENV=production
USER node
CMD ["pnpm", "--filter", "@gestion-arca/db", "migrate:deploy"]

# 4. Worker runtime (default target): Node 26 + Chromium system libs, non-root.
FROM deps AS runtime
ENV NODE_ENV=production \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
    STORAGE_DIR=/data/storage
RUN pnpm --filter @gestion-arca/worker exec playwright install --with-deps chromium \
 && rm -rf /var/lib/apt/lists/* \
 && mkdir -p /data/storage \
 && chown -R node:node /data
USER node
WORKDIR /repo/apps/worker
VOLUME ["/data/storage"]
CMD ["node", "src/index.ts"]
