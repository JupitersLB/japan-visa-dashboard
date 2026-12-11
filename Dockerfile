# Stage 1: Build
FROM mirror.gcr.io/library/node:20-alpine AS builder

WORKDIR /build

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile

COPY . .

ARG ROLLBAR_CODE_VERSION
ENV NEXT_PUBLIC_ROLLBAR_CODE_VERSION=$ROLLBAR_CODE_VERSION

RUN --mount=type=secret,id=frontend_env,target=/build/.env.production \
    pnpm build && rm -rf .next/cache

FROM mirror.gcr.io/library/node:20-alpine AS sourcemaps

WORKDIR /sourcemaps

COPY --from=builder /build/.next/static static

# New Relic loads instrumentation dynamically, so it needs complete production
# packages in addition to the standalone server files.
FROM builder AS runtime-assets
RUN node scripts/standalone-agent.mjs \
    && rm -f .next/standalone/.env* \
    && find .next/standalone .next/static -type f -name '*.map' -delete \
    && find .next/standalone/node_modules -type f \( -name '*.d.ts' -o -name '*.d.mts' -o -name '*.d.cts' \) -delete \
    && ! grep -R "sourceMappingURL=.*\\.map" .next/static

FROM mirror.gcr.io/library/node:20-alpine AS runner
WORKDIR /app

COPY --from=runtime-assets /build/.next/standalone ./
COPY --from=runtime-assets /build/.next/static .next/static
COPY --from=builder /build/public public
COPY --from=builder /build/newrelic.js newrelic.js
COPY --from=builder /build/scripts/start-server.mjs scripts/start-server.mjs

ENV NODE_ENV=production HOSTNAME=0.0.0.0
EXPOSE 3000
CMD ["node", "scripts/start-server.mjs", "server.js"]
