# syntax=docker/dockerfile:1.7

# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /build

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile

COPY . .

ARG ROLLBAR_CODE_VERSION
ENV NEXT_PUBLIC_ROLLBAR_CODE_VERSION=$ROLLBAR_CODE_VERSION

RUN --mount=type=secret,id=frontend_env,target=/build/.env.production \
    pnpm build && rm -rf .next/cache

FROM node:20-alpine AS sourcemaps

WORKDIR /sourcemaps

COPY --from=builder /build/.next/static static

# New Relic loads instrumentation dynamically, so it needs complete production
# packages in addition to the standalone server files.
FROM builder AS runtime-assets
RUN CI=true pnpm install --offline --frozen-lockfile --prod \
    && rm -rf .next/standalone/node_modules \
    && rm -f .next/standalone/.env* \
    && find .next/standalone .next/static -type f -name '*.map' -delete \
    && ! grep -R "sourceMappingURL=.*\\.map" .next/static

FROM node:20-alpine AS runner
WORKDIR /app

COPY --from=runtime-assets /build/node_modules node_modules
COPY --from=runtime-assets /build/.next/standalone ./
COPY --from=runtime-assets /build/.next/static .next/static
COPY --from=builder /build/public public
COPY --from=builder /build/newrelic.js newrelic.js

ENV NODE_ENV=production HOSTNAME=0.0.0.0
EXPOSE 3000
CMD ["node", "-r", "newrelic", "server.js"]
