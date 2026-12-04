FROM node:22.23.5-bookworm-slim AS workspace
WORKDIR /workspace
RUN npm install --global pnpm@10.34.9
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY packages/domain/package.json packages/domain/
COPY packages/content-schema/package.json packages/content-schema/

FROM workspace AS build
COPY tsconfig.base.json ./
COPY apps/api/ apps/api/
COPY packages/domain/ packages/domain/
COPY packages/content-schema/ packages/content-schema/
RUN pnpm --filter '@simulation-academy/api...' install --frozen-lockfile \
    && pnpm --filter '@simulation-academy/api...' run build

FROM workspace AS dependencies
RUN pnpm --filter '@simulation-academy/api...' install --prod --frozen-lockfile

FROM node:22.23.5-bookworm-slim
WORKDIR /workspace
ENV NODE_ENV=production API_HOST=0.0.0.0
COPY --from=dependencies /workspace/ /workspace/
COPY --from=build /workspace/apps/api/dist/ apps/api/dist/
COPY --from=build /workspace/packages/domain/dist/ packages/domain/dist/
COPY --from=build /workspace/packages/content-schema/dist/ packages/content-schema/dist/
COPY apps/api/drizzle/ apps/api/drizzle/
COPY apps/web/src/museum/orbit-preview.png apps/api/dist/museum/orbit-preview.png
USER node
CMD ["node", "apps/api/dist/server.js"]
