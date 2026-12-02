FROM node:22.23.5-bookworm-slim AS build
WORKDIR /workspace
RUN npm install --global pnpm@10.34.9
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/web/ apps/web/
COPY packages/domain/ packages/domain/
COPY packages/content-schema/ packages/content-schema/
COPY packages/ui/ packages/ui/
COPY packages/simulation-sdk/ packages/simulation-sdk/
RUN pnpm --filter '@simulation-academy/web...' install --frozen-lockfile \
    && pnpm --filter '@simulation-academy/web...' run build

FROM nginx:1.30.8-alpine
ENV SIMULATION_FRAME_ORIGIN="'none'" NGINX_ENVSUBST_FILTER="^SIMULATION_FRAME_ORIGIN$"
COPY infrastructure/production/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --chmod=755 infrastructure/production/nginx-validate-origin.sh /docker-entrypoint.d/19-validate-origin.sh
COPY --from=build /workspace/apps/web/dist/ /usr/share/nginx/html/
