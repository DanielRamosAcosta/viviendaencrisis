# syntax=docker/dockerfile:1.7
# Build context: repository root (docker build -f apps/api/Dockerfile .)
FROM node:24-alpine AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH CI=true
RUN npm install -g pnpm@10.30.1 --registry=https://registry.npmjs.org/
WORKDIR /repo

FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm fetch
COPY . .
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --offline --frozen-lockfile --filter "@viviendaencrisis/api..."
RUN pnpm --filter @viviendaencrisis/api build
# Production-only node_modules for the API (workspace packages are bundled by tsup)
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm --filter @viviendaencrisis/api deploy --legacy --prod /out \
 && rm -rf /out/dist && cp -r apps/api/dist /out/dist

FROM node:24-alpine AS runtime
ARG SENTRY_RELEASE=""
ENV NODE_ENV=production PORT=8080 SENTRY_RELEASE=$SENTRY_RELEASE
WORKDIR /app
COPY --from=build --chown=node:node /out/package.json ./package.json
COPY --from=build --chown=node:node /out/node_modules ./node_modules
COPY --from=build --chown=node:node /out/dist ./dist
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" >/dev/null || exit 1
CMD ["node", "--enable-source-maps", "dist/server.js"]
