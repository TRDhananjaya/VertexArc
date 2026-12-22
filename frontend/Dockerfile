# Stage 1: Build React application
FROM node:24-bookworm-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build


# Stage 2: Production runtime
FROM nginxinc/nginx-unprivileged:alpine

# Temporarily switch to root for OS updates
USER root

# Apply available Alpine security patches
RUN apk upgrade --no-cache

# Copy Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy React production build
COPY --from=build /app/dist /usr/share/nginx/html

# Restore non-root execution
USER nginx

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
