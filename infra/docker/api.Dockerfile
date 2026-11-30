FROM node:22.23.5-bookworm-slim

WORKDIR /workspace
RUN npm install --global pnpm@10.34.9
COPY --chown=node:node . .
RUN chown node:node /workspace
USER node
RUN pnpm install --frozen-lockfile

CMD ["pnpm", "--filter", "@simulation-academy/api", "dev"]
