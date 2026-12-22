# Webhook Inbox & Delivery Debugger

A small-to-medium MERN application for creating webhook endpoints, capturing incoming HTTP requests, and inspecting their headers, query parameters, and payloads from a dashboard.

> **Project status:** In development. This README describes the intended architecture and setup contract. Check off the feature list as implementation is completed.

## Contents

- [Overview](#overview)
- [Core features](#core-features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Repository structure](#repository-structure)
- [Data model](#data-model)
- [API overview](#api-overview)
- [Environment variables](#environment-variables)
- [Run locally without Docker](#run-locally-without-docker)
- [Run with Docker Compose](#run-with-docker-compose)
- [Docker file templates](#docker-file-templates)
- [Nginx configuration](#nginx-configuration)
- [Caching strategy](#caching-strategy)
- [Security notes](#security-notes)
- [Testing](#testing)
- [Development roadmap](#development-roadmap)
- [Useful commands](#useful-commands)

## Overview

A developer creates a named endpoint and receives a unique URL, for example:

```text
http://localhost:8080/hooks/<random-token>
```

An external service sends a request to that URL. The API identifies the endpoint using a hash of the token, sanitizes the request, persists an event in MongoDB, and responds with `202 Accepted` after persistence succeeds. The endpoint owner can inspect the captured event in the React dashboard.

This project is intentionally a **modular monolith**. It is not intended to be split into microservices.

## Core features

### MVP

- User registration, login, logout, and current-user endpoint.
- HTTP-only cookie authentication and protected routes.
- Create, list, rename, enable, disable, and delete webhook endpoints.
- Generate high-entropy endpoint tokens; store only SHA-256 token hashes.
- Capture `POST`, `PUT`, `PATCH`, and `DELETE` requests.
- Capture method, sanitized headers, query parameters, JSON/text body, content type, size, request ID, and timestamp.
- Enforce a 256 KB request body limit.
- View and filter events with cursor pagination.
- Dashboard summary and seven-day event activity.
- Redis cache-aside for dashboard summaries.
- Nginx reverse proxy and rate limiting.
- Docker Compose deployment for local development.

### Deliberately out of scope for the first version

WebSockets, microservices, Kubernetes, Kafka, job queues, billing, team accounts, notifications, complex analytics, and webhook replay. Replay is postponed because sending requests to user-provided destinations requires SSRF protections.

## Technology stack

| Area | Technology | Responsibility |
|---|---|---|
| Frontend | React + Vite | Dashboard and event inspector |
| Routing | React Router | Client-side pages |
| Server state | TanStack Query | Fetching and invalidating API data |
| Backend | Node.js + Express | REST API and webhook receiver |
| Database | MongoDB + Mongoose | Persistent application data |
| Cache | Redis | Dashboard summary cache |
| Proxy / static server | Nginx | Serve React and proxy traffic |
| Containers | Docker + Compose | Local multi-service runtime |
| Validation | Zod | Validate API inputs |
| Tests | Vitest/Jest + Supertest | Backend tests |

## Architecture

```text
Browser ----------------------+
                              |
External webhook sender ------+----> Nginx (public :8080)
                                     |             |
                                     | /           | /api/* and /hooks/*
                                     v             v
                               React static    Express API (:5000)
                                                   |       |
                                                   v       v
                                                MongoDB   Redis
                                                source   cache
                                                of truth
```

### Compose networking

Containers use their Compose service names as hostnames:

```text
API -> mongodb://mongo:27017/webhook_debugger
API -> redis://redis:6379
Nginx -> http://api:5000
```

Do not use `localhost` inside the API container to connect to MongoDB or Redis. `localhost` inside a container refers to that same container.

Only Nginx should publish a host port. MongoDB, Redis, and Express should be reachable only through the private Compose network.

## Repository structure

Expected layout:

```text
webhook-debugger/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── context/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── package-lock.json
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── middleware/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   ├── package.json
│   ├── package-lock.json
│   └── Dockerfile
├── nginx/
│   └── default.conf
├── Dockerfile.web
├── docker-compose.yml
├── .env.example
├── .gitignore
├── README.md
└── PROJECT_SPECIFICATION.md
```

Backend request flow:

```text
Route -> Middleware -> Controller -> Service -> Model
```

Keep controllers focused on HTTP input/output. Put application rules in services. Avoid adding a repository layer unless it solves a specific problem.

## Data model

### `users`

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary identifier |
| `email` | String | Required, normalized, unique |
| `passwordHash` | String | Hashed password only |
| `createdAt`, `updatedAt` | Date | Timestamps |

### `webhookendpoints`

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Endpoint ID |
| `userId` | ObjectId | Owner |
| `name` | String | Display name |
| `tokenHash` | String | Unique SHA-256 hash, never expose |
| `isActive` | Boolean | Defaults to true |
| `lastReceivedAt` | Date/null | Last captured event |
| `createdAt`, `updatedAt` | Date | Timestamps |

### `webhookevents`

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Event ID |
| `userId` | ObjectId | Owner, set by the server |
| `endpointId` | ObjectId | Associated endpoint |
| `requestId` | String | Server-generated correlation ID |
| `method` | String | Supported HTTP method |
| `headers` | Mixed/Map | Sanitized headers only |
| `query` | Mixed | Query parameters |
| `body` | Mixed | Parsed JSON or text |
| `contentType` | String | Content type |
| `sizeBytes` | Number | Body size |
| `receivedAt` | Date | Server timestamp |

Recommended indexes:

```js
// users
{ email: 1 } // unique

// webhookendpoints
{ tokenHash: 1 } // unique
{ userId: 1, createdAt: -1 }

// webhookevents
{ endpointId: 1, receivedAt: -1, _id: -1 }
{ userId: 1, receivedAt: -1 }
```

When deleting an endpoint in the MVP, explicitly delete its events in the service layer. MongoDB does not provide automatic relational cascade deletion.

## API overview

All authenticated application routes are under `/api`.

| Method | Route | Purpose | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Register | No |
| POST | `/api/auth/login` | Login | No |
| POST | `/api/auth/logout` | Logout | Yes |
| GET | `/api/auth/me` | Current user | Yes |
| POST | `/api/endpoints` | Create endpoint | Yes |
| GET | `/api/endpoints` | List endpoints | Yes |
| GET | `/api/endpoints/:id` | Endpoint details | Yes |
| PATCH | `/api/endpoints/:id` | Rename / enable / disable | Yes |
| DELETE | `/api/endpoints/:id` | Delete endpoint and its events | Yes |
| GET | `/api/endpoints/:id/events` | List endpoint events | Yes |
| GET | `/api/events/:id` | Event details | Yes |
| GET | `/api/dashboard/summary` | Dashboard metrics | Yes |

Public webhook receiver (no user JWT; the endpoint token is the bearer secret):

```text
POST   /hooks/:token
PUT    /hooks/:token
PATCH  /hooks/:token
DELETE /hooks/:token
```

Webhook handling order:

1. Hash the supplied token and find its endpoint.
2. Reject unknown or disabled endpoints.
3. Validate method, content type, and size.
4. Redact sensitive headers and build event metadata.
5. Persist the event in MongoDB.
6. Update the endpoint's `lastReceivedAt` value.
7. Invalidate the owner's dashboard cache (best effort).
8. Return `202 Accepted` only after persistence succeeds.

Suggested status codes: `202` accepted, `400` malformed request, `404` unknown/disabled endpoint, `413` body too large, `415` unsupported media type, `429` rate limited, and `500`/`503` for server or persistence failures.

## Environment variables

Create a local `.env` file from this template. Never commit the real `.env` file.

```dotenv
# Application
NODE_ENV=development
PORT=5000
PUBLIC_BASE_URL=http://localhost:8080

# Authentication: replace with a long random value (at least 32 bytes of entropy)
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=1h
COOKIE_SECURE=false

# Docker Compose service URLs
MONGODB_URI=mongodb://mongo:27017/webhook_debugger
REDIS_URL=redis://redis:6379

# Optional application setting
WEBHOOK_MAX_BODY_BYTES=262144
```

For local development without Docker, change the database URLs to the local host ports you configured, for example `mongodb://127.0.0.1:27017/webhook_debugger` and `redis://127.0.0.1:6379`.

The application should read `PORT`, `MONGODB_URI`, `REDIS_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `PUBLIC_BASE_URL`, `COOKIE_SECURE`, and `WEBHOOK_MAX_BODY_BYTES`. Validate required environment variables at startup and fail with a clear configuration error if a required secret is missing.

## Run locally without Docker

Prerequisites: a supported Node.js LTS release, MongoDB, and Redis.

1. Create the React app in `client/` using Vite.
2. Initialize the Express app in `server/`.
3. Install backend and frontend dependencies.
4. Create `.env` from `.env.example` and use local MongoDB/Redis URLs.
5. Start MongoDB and Redis.
6. Start the API with the `server` package's development script.
7. Start Vite with the `client` package's development script.
8. Configure the Vite development proxy for `/api` and `/hooks` to forward to the Express server, or configure the frontend's same-origin strategy consistently.

The Docker deployment serves the frontend and API through Nginx at `http://localhost:8080`.

## Run with Docker Compose

Once the files in the Docker section below have been created:

```bash
cp .env.example .env
```

Edit `.env` and replace `JWT_SECRET` with a strong random value. Then build and start the services:

```bash
docker compose up --build
```

Open:

```text
http://localhost:8080
```

Check service status and logs:

```bash
docker compose ps
docker compose logs -f api
docker compose logs -f web
docker compose logs -f mongo
docker compose logs -f redis
```

Stop containers but preserve MongoDB data:

```bash
docker compose down
```

Stop containers and delete named volumes (this deletes local MongoDB data):

```bash
docker compose down -v
```

### Docker build assumptions

The templates below assume:

- `client/package-lock.json` exists and `npm run build` creates `client/dist`.
- `server/package-lock.json` exists.
- The server's `package.json` contains a production script such as `"start": "node src/server.js"`.
- Express listens on `0.0.0.0` using `process.env.PORT || 5000`.
- Express exposes `GET /health` and returns a successful status when the API process is ready.
- The frontend uses relative API paths such as `/api` and `/hooks`, because Nginx routes them to the API container.

## Docker file templates

These are starter templates. Add or remove copied files if your application later needs migrations, generated assets, or other runtime resources.

### 1. `server/Dockerfile`

```dockerfile
FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src

# The API must listen on 0.0.0.0:5000 inside the container.
EXPOSE 5000

CMD ["npm", "start"]
```

Ensure `server/package.json` has a production start script. If your backend uses runtime files outside `src/`, copy those files too. Keep the test dependencies in development dependencies so they are not installed in the production image.

### 2. `Dockerfile.web` (repository root)

```dockerfile
FROM node:22-alpine AS build

WORKDIR /app
COPY client/package*.json ./
RUN npm ci

COPY client/ ./
RUN npm run build

FROM nginx:stable-alpine

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx/default.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
```

This is a multi-stage build: Node/Vite builds static files, then Nginx serves only the generated files. The frontend does not need a Node server in production.

### 3. `nginx/default.conf`

```nginx
# conf.d files are included from Nginx's http context.
limit_req_zone $binary_remote_addr zone=hook_ingest:10m rate=10r/s;

server {
    listen 80;
    server_name _;

    client_max_body_size 256k;

    location = /healthz {
        access_log off;
        default_type text/plain;
        return 200 "ok\n";
    }

    location /api/ {
        proxy_pass http://api:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /hooks/ {
        # The route contains a bearer token. Avoid logging the raw path.
        access_log off;
        limit_req zone=hook_ingest burst=20 nodelay;
        limit_req_status 429;

        proxy_pass http://api:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

Because `proxy_pass` has no URI suffix, Nginx passes the original `/api/...` and `/hooks/...` paths to Express. Mount the Express routes using those same paths.

### 4. `docker-compose.yml`

```yaml
services:
  web:
    build:
      context: .
      dockerfile: Dockerfile.web
    ports:
      - "8080:80"
    depends_on:
      api:
        condition: service_healthy
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "wget", "-q", "-O", "/dev/null", "http://127.0.0.1/healthz"]
      interval: 30s
      timeout: 5s
      retries: 3

  api:
    build:
      context: ./server
      dockerfile: Dockerfile
    env_file:
      - .env
    environment:
      NODE_ENV: production
      PORT: 5000
      MONGODB_URI: mongodb://mongo:27017/webhook_debugger
      REDIS_URL: redis://redis:6379
      PUBLIC_BASE_URL: ${PUBLIC_BASE_URL:-http://localhost:8080}
    expose:
      - "5000"
    depends_on:
      mongo:
        condition: service_healthy
      redis:
        condition: service_healthy
    restart: unless-stopped
    healthcheck:
      test:
        - CMD
        - node
        - -e
        - "fetch('http://127.0.0.1:5000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s

  mongo:
    image: mongo:8.0
    volumes:
      - mongo_data:/data/db
    expose:
      - "27017"
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "mongosh", "--quiet", "--eval", "db.adminCommand('ping').ok"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 10s

  redis:
    image: redis:7-alpine
    command: ["redis-server", "--save", "", "--appendonly", "no"]
    expose:
      - "6379"
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 3s
      retries: 5

volumes:
  mongo_data:
```

This Compose setup is intended for local development and learning. MongoDB and Redis are not published to the host. For a real public deployment, add database authentication, TLS, managed secrets, backups, resource limits, and a production-grade deployment configuration. Do not expose this local configuration directly to the internet without those changes.

## Nginx configuration notes

- `limit_req_zone` is declared in the `http` context (the official image includes `conf.d/*.conf` from that context).
- `client_max_body_size 256k` rejects oversized bodies at the proxy. Keep a matching or stricter limit in Express.
- `access_log off` is used for `/hooks/` because the URL contains a bearer token. Ensure application logs also redact the raw token/path.
- `limit_req` is a simple IP-based learning control, not a substitute for per-token or per-user abuse controls.
- Use HTTPS for public deployment and configure Express `trust proxy` only for the actual trusted proxy hop(s).

## Caching strategy

Cache only the dashboard summary initially.

```text
Key: dashboard:summary:<userId>
TTL: 30 seconds
```

Cache-aside flow:

1. Check Redis.
2. If found, return the cached summary.
3. If missing, aggregate metrics from MongoDB.
4. Store the result in Redis with a 30-second TTL.
5. Return the result.

Invalidate the key after a new event is persisted and after endpoint creation or deletion. Redis errors should be logged and treated as cache misses; MongoDB remains the source of truth. Cache invalidation must not cause a successfully stored webhook event to be reported as failed.

## Security notes

- Generate endpoint tokens using a cryptographically secure random generator and store only their SHA-256 hashes.
- Treat endpoint URLs as bearer secrets; never print the raw tokens in logs.
- Redact at least `Authorization`, `Cookie`, `Set-Cookie`, and `X-API-Key` headers before persistence.
- Do not store plaintext passwords.
- Use short-lived JWTs in `HttpOnly` cookies.
- Protect cookie-authenticated state-changing requests against CSRF.
- Validate API input and enforce ownership in every endpoint/event query.
- Reject unsupported webhook media types and cap request size.
- Do not log full webhook bodies by default.
- Keep secrets in `.env`; commit only `.env.example`.
- Keep MongoDB and Redis private to the Docker network.
- Use HTTPS and appropriate database authentication for any public deployment.

## Testing

Use Vitest or Jest with Supertest. At minimum, test:

- Registration, login, logout, and protected routes.
- Cross-user endpoint and event isolation.
- Token hashing and invalid-token behavior.
- Disabled endpoints.
- JSON/text capture and sensitive-header redaction.
- Oversized body and unsupported content type behavior.
- Pagination ordering and cursor validation.
- Redis hit, miss, and invalidation.
- MongoDB fallback when Redis is unavailable.

Use MongoDB `.explain("executionStats")` on the event-list query and record the selected index and document counts in the project notes.

## Development roadmap

| Milestone | Scope | Estimate |
|---|---|---:|
| 1 | Project setup, MongoDB connection, three models, indexes | 2–3 h |
| 2 | Authentication and protected routes | 4–5 h |
| 3 | Endpoint generation and management | 4–5 h |
| 4 | Webhook capture, event inspection, cursor pagination | 6–7 h |
| 5 | Dashboard aggregation and Redis cache | 3–4 h |
| 6 | Nginx, Dockerfiles, Compose, health checks | 4–5 h |
| 7 | Tests, query inspection, documentation, polish | 4–5 h |

Target total: approximately **30–40 focused hours**. Build the core features before starting the Redis and Nginx milestones.

## Useful commands

```bash
# Build and start the full stack
docker compose up --build

# View service status
docker compose ps

# Follow API logs
docker compose logs -f api

# Follow Nginx/web logs
docker compose logs -f web

# Stop containers while preserving MongoDB data
docker compose down

# Stop containers and delete persistent volumes (destructive)
docker compose down -v
```

## Completion checklist

- [ ] Authentication works with secure cookie handling.
- [ ] Users can manage their own webhook endpoints.
- [ ] Raw tokens are shown once and only hashes are stored.
- [ ] Webhook requests are captured and persisted before `202` is returned.
- [ ] Sensitive headers are redacted.
- [ ] Event filtering and cursor pagination work.
- [ ] Dashboard metrics are calculated correctly.
- [ ] Redis caching and invalidation work; Redis failure falls back to MongoDB.
- [ ] MongoDB indexes are verified with execution statistics.
- [ ] Nginx serves the frontend and proxies API/webhook traffic.
- [ ] Docker Compose runs all four services with health checks.
- [ ] Only Nginx is published to the host.
- [ ] Important backend behavior is covered by automated tests.

## Project specification

See [`PROJECT_SPECIFICATION.md`](./PROJECT_SPECIFICATION.md) for the detailed requirements, database design, API contract, security requirements, milestone tasks, and interview topics.
