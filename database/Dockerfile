
# Stage 1: Rebuild gosu with updated Go
FROM golang:1.27.5-bookworm AS gosu-builder

ENV CGO_ENABLED=0
ENV GOTOOLCHAIN=local

WORKDIR /src/gosu

# Download official versioned source code
RUN git clone --depth 1 --branch 1.20 https://github.com/tianon/gosu.git .

# Verify dependencies and compile gosu
RUN go mod download \
    && go mod verify \
    && mkdir -p /out \
    && go build -trimpath -o /out/gosu .


# Stage 2: PostgreSQL runtime
FROM postgres:18-bookworm

USER root

# Apply available OS security updates
RUN apt-get update \
    && apt-get upgrade -y \
    && rm -rf /var/lib/apt/lists/*

# Replace the old gosu binary
COPY --from=gosu-builder --chmod=0755 /out/gosu /usr/local/bin/gosu

# Verify version and privilege switching
RUN gosu --version \
    && gosu postgres true

# Remove unused default SSL files
RUN rm -f /etc/ssl/private/ssl-cert-snakeoil.key \
    /etc/ssl/certs/ssl-cert-snakeoil.pem
