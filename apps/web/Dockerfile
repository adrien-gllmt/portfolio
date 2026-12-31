# syntax=docker/dockerfile:1

FROM node:24.24.0-alpine AS deps
WORKDIR /repo
ENV ASTRO_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
COPY apps/cms/package.json apps/cms/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
# npm ci runs the root's prepare script, which does nothing without Git
COPY scripts/hooks.mjs scripts/
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

FROM deps AS source
COPY apps/cms/src apps/cms/src
COPY packages/shared packages/shared
COPY apps/web apps/web
ARG CMS_URL
ARG CMS_PUBLIC_URL
ARG SITE_URL
ARG NOINDEX=false
ARG STATISTICS_ID
RUN test -n "$CMS_URL" && test -n "$SITE_URL" || { echo 'The build needs CMS_URL and SITE_URL.' >&2; exit 1; }
ENV CMS_URL=${CMS_URL} \
    CMS_PUBLIC_URL=${CMS_PUBLIC_URL:-${CMS_URL}} \
    SITE_URL=${SITE_URL} \
    NOINDEX=${NOINDEX} \
    STATISTICS_ID=${STATISTICS_ID}

FROM source AS build
ARG CONTENT_VERSION
RUN echo "content: ${CONTENT_VERSION:-unversioned}" && npm run build -w @portfolio/web

FROM source AS preview-build
RUN npm run build:preview -w @portfolio/web

# npm installs every workspace's packages: only the preview server's stay
FROM node:24.24.0-alpine AS preview-deps
WORKDIR /repo
COPY package.json package-lock.json ./
COPY apps/cms/package.json apps/cms/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
# npm ci runs the root's prepare script, which does nothing without Git
COPY scripts/hooks.mjs scripts/
COPY apps/web/scripts/keep-only.mjs /tmp/
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --no-audit --no-fund \
 && npm ls --omit=dev --all --parseable --workspace @portfolio/web > /tmp/keep \
 && node /tmp/keep-only.mjs /tmp/keep /repo/node_modules

FROM node:24.24.0-alpine AS preview
# For deploy/deploy.sh's clean-up
LABEL portfolio.app=preview
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4322
COPY --from=preview-deps /repo/node_modules ./node_modules
COPY --from=preview-build /repo/apps/web/dist-preview ./apps/web/dist-preview
USER node
EXPOSE 4322
# Any answer will do: without a preview session, pages answer 401
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4322/preview/').then(() => process.exit(0), () => process.exit(1))"
CMD ["node", "apps/web/dist-preview/server/entry.mjs"]

# The published site: static files behind nginx, run as an unprivileged user
FROM nginxinc/nginx-unprivileged:1.31-alpine AS site
LABEL portfolio.app=site
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web/dist-nginx/redirects.conf /etc/nginx/redirects.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO /dev/null http://127.0.0.1:8080/robots.txt || exit 1
