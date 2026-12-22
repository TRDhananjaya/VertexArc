# Stage 1: Install production dependencies
FROM node:24-bookworm-slim AS builder

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci --omit=dev

COPY . .


# Stage 2: Production runtime
FROM node:24-bookworm-slim AS runtime

# Apply available OS security updates
RUN apt-get update \
    && apt-get upgrade -y \
    && rm -rf /var/lib/apt/lists/*

# Remove unnecessary package management tools
RUN rm -rf /usr/local/lib/node_modules/npm \
    /usr/local/lib/node_modules/corepack \
    /opt/yarn* \
    && rm -f /usr/local/bin/npm \
    /usr/local/bin/npx \
    /usr/local/bin/yarn \
    /usr/local/bin/yarnpkg \
    /usr/local/bin/corepack

WORKDIR /app

# Copy application and installed dependencies
COPY --from=builder --chown=node:node /app /app

ENV NODE_ENV=production

# Run as a non-root user
USER node

EXPOSE 5000

CMD ["node", "server.js"]
