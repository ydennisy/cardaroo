# build stage
FROM node:22-slim AS builder
WORKDIR /app
ENV NODE_ENV=development
RUN corepack enable

# install dependencies
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# copy source
COPY . .

# build
RUN pnpm run build

# prune to production deps
ENV CI=true
RUN pnpm prune --prod

# runtime stage
FROM node:22-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    PORT=8080
RUN corepack enable

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist

# Create data directory and set permissions
RUN mkdir -p /app/data && chown -R node:node /app

USER node
EXPOSE 8080
CMD ["node", "dist/src/server.js"]
