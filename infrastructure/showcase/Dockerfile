FROM node:22.23.5-bookworm-slim AS build
WORKDIR /workspace
RUN npm install --global pnpm@10.34.9
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/showcase/package.json apps/showcase/tsconfig.json apps/showcase/vite.config.ts apps/showcase/metadata.ts apps/showcase/index.html apps/showcase/
COPY apps/showcase/en/ apps/showcase/en/
COPY apps/showcase/public/share/showcase.jpg apps/showcase/public/share/
COPY apps/showcase/demo/ apps/showcase/demo/
COPY apps/showcase/etude-de-cas/ apps/showcase/etude-de-cas/
COPY apps/showcase/src/ apps/showcase/src/
COPY packages/ui/package.json packages/ui/tsconfig.json packages/ui/
COPY packages/ui/src/ packages/ui/src/
COPY packages/simulation-sdk/package.json packages/simulation-sdk/tsconfig.json packages/simulation-sdk/
COPY packages/simulation-sdk/src/ packages/simulation-sdk/src/
COPY apps/web/src/campaign/use-chart-camera.ts apps/web/src/campaign/use-reduced-motion.ts apps/web/src/campaign/galaxy-model.ts apps/web/src/campaign/model.ts apps/web/src/campaign/voyage.tsx apps/web/src/campaign/voyage.css apps/web/src/campaign/system-model.ts apps/web/src/campaign/station-art.ts apps/web/src/campaign/station-instrument.tsx apps/web/src/campaign/boss-presentation.tsx apps/web/src/campaign/boss-presentation.css apps/web/src/campaign/quest-art.tsx apps/web/src/campaign/quest-art.css apps/web/src/campaign/quest-model.ts apps/web/src/campaign/
COPY apps/web/src/audio/ apps/web/src/audio/
COPY apps/web/src/settings/local-preferences.ts apps/web/src/settings/
COPY apps/web/public/visual/galaxy/survey.webp apps/web/public/visual/galaxy/
COPY apps/web/public/visual/planets/world-??-mobile.webp apps/web/public/visual/planets/world-07-portrait.webp apps/web/public/visual/planets/
COPY infrastructure/showcase/check-dist.mjs infrastructure/showcase/public-assets.json infrastructure/showcase/
RUN pnpm --filter '@simulation-academy/showcase...' install --frozen-lockfile \
    && pnpm --filter '@simulation-academy/simulation-sdk' build \
    && pnpm --filter '@simulation-academy/showcase' build
COPY infrastructure/showcase/404.html apps/showcase/dist/404.html
RUN node infrastructure/showcase/check-dist.mjs apps/showcase/dist

FROM nginx:1.30.8-alpine
COPY infrastructure/showcase/nginx.conf /etc/nginx/showcase.conf
COPY --from=build /workspace/apps/showcase/dist/ /srv/showcase/
USER 101:101
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=2s --start-period=2s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
ENTRYPOINT ["nginx", "-c", "/etc/nginx/showcase.conf", "-g", "daemon off;"]
