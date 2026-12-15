# TrustDans: built Vue frontend + FastAPI backend in one image (the database runs separately).

# 1. Frontend build
FROM node:22-alpine@sha256:2dcba0c1231f6aeb65339ab6c76a46f4c1e5f697de5a48243abdcbf50edbc498 AS frontend
WORKDIR /web
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY index.html vite.config.js ./
COPY public ./public
COPY src ./src
# '/' by default; '/trustdans/' when the site lives under a path of another domain.
ARG TRUSTDANS_BASE_PATH=/
RUN TRUSTDANS_BASE_PATH="$TRUSTDANS_BASE_PATH" npm run build

# 2. Python dependencies (pinned commits of event-infra, core-package, fastbase)
FROM python:3.14-slim@sha256:9aaa474097d094040649f2162a627c0049b408f52138d980916788d80f04802f AS builder
RUN apt-get update && apt-get install -y --no-install-recommends git && rm -rf /var/lib/apt/lists/*
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"
COPY backend/requirements-runtime.txt /tmp/requirements-runtime.txt
RUN pip install --no-cache-dir -r /tmp/requirements-runtime.txt

# 3. Runtime: no git, no test tools
FROM python:3.14-slim@sha256:9aaa474097d094040649f2162a627c0049b408f52138d980916788d80f04802f AS runtime
COPY --from=builder /opt/venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH" PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 PYTHONUTF8=1 \
    FRONTEND_DIR=/srv/frontend FAT_HOST=0.0.0.0 FAT_PORT=8000
RUN useradd --create-home --uid 1000 app
WORKDIR /srv
COPY --chown=app:app backend/ /srv/
COPY --from=frontend --chown=app:app /web/dist /srv/frontend
COPY docker/entrypoint.sh /usr/local/bin/trustdans-entrypoint
# Windows checkouts may turn LF into CRLF; the shell needs LF.
RUN sed -i 's/\r$//' /usr/local/bin/trustdans-entrypoint && chmod 755 /usr/local/bin/trustdans-entrypoint
USER app
EXPOSE 8000
ENTRYPOINT ["/usr/local/bin/trustdans-entrypoint"]
