# syntax=docker/dockerfile:1
#
# One image for the whole app: the Fastify API serves /api/* and the React build
# (copied into the API's dist/public). Built for linux/arm64 (Fargate Graviton):
#   docker buildx build --platform linux/arm64 -t <repo>:<tag> .

ARG NODE_VERSION=24
ARG PNPM_VERSION=12.9.1

FROM node:${NODE_VERSION}-alpine AS base
ARG PNPM_VERSION
RUN npm install --global --no-fund --no-audit pnpm@${PNPM_VERSION}
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

# All dependencies, for building.
FROM base AS build
RUN pnpm install --frozen-lockfile
COPY apps ./apps
RUN pnpm --filter @equipment-platform/web build \
 && pnpm --filter @equipment-platform/api build

# Production dependencies of the API only.
FROM base AS prod-deps
RUN pnpm install --frozen-lockfile --prod --filter @equipment-platform/api

FROM node:${NODE_VERSION}-alpine AS runtime
ENV NODE_ENV=production \
    PORT=8080 \
    DB_SSL_CA_PATH=/app/certs/rds-global-bundle.pem
WORKDIR /app
# CA bundle used to verify TLS connections to RDS.
ADD --chmod=444 https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem /app/certs/rds-global-bundle.pem
COPY --from=prod-deps /repo/node_modules ./node_modules
COPY --from=prod-deps /repo/apps/api/node_modules ./apps/api/node_modules
COPY --from=build /repo/apps/api/package.json ./apps/api/package.json
COPY --from=build /repo/apps/api/dist ./apps/api/dist
COPY --from=build /repo/apps/web/dist ./apps/api/dist/public
WORKDIR /app/apps/api
USER node
EXPOSE 8080
CMD ["node", "dist/server.js"]
