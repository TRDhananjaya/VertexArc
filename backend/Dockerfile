# Use Node.js LTS as the base image
FROM node:24-bookworm-slim

# Set the application directory
WORKDIR /app

# Copy dependency files
COPY package.json package-lock.json ./

# Install production dependencies
RUN npm ci --omit=dev

# Copy application source code
COPY --chown=node:node . .

# Set production environment
ENV NODE_ENV=production

# Run as a non-root user
USER node

# Document the backend port
EXPOSE 5000

# Start the application
CMD ["node", "server.js"]
