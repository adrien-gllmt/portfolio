# syntax=docker/dockerfile:1

FROM node:24.24.0-alpine AS build
WORKDIR /repo
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
COPY apps/cms/package.json apps/cms/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
# npm ci runs the root's prepare script, which does nothing without Git
COPY scripts/hooks.mjs scripts/
RUN --mount=type=cache,target=/root/.npm npm ci --workspace @portfolio/cms --no-audit --no-fund
COPY packages/shared packages/shared
COPY apps/cms apps/cms
RUN npm run build -w @portfolio/cms

FROM node:24.24.0-alpine
# For deploy/deploy.sh's clean-up
LABEL portfolio.app=cms
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    MEDIA_DIR=/data/media
# Owned by root: the server can only write its cache and the uploads
COPY --from=build /repo/apps/cms/.next/standalone ./
COPY --from=build /repo/apps/cms/.next/static ./apps/cms/.next/static
COPY --from=build /repo/apps/cms/src/firstContent/pictures ./apps/cms/src/firstContent/pictures
RUN mkdir -p apps/cms/.next/cache /data/media && chown node:node apps/cms/.next/cache /data/media
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD wget -qO /dev/null http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "apps/cms/server.js"]
