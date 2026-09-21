# Watchware Production Deployment Specification

## 1. Overview & Architectural Principles

Watchware is designed for **simple, robust, cost-effective production deployment** without Kubernetes complexity.

The topology consists of:
1. **Control-Plane API (`apps/api`)**: Statistically lightweight Node.js service handling HTTP ingestion, status querying, dashboard telemetry, and session publishing.
2. **Horizontal Asynchronous Workers (`apps/worker`)**: Stateless worker processes executing the 13-stage durable analysis pipeline. Replicated horizontally (`docker compose up --scale worker=3`).
3. **Interactive Web Player (`apps/web`)**: Next.js client-side visual runtime serving published session manifests.
4. **PostgreSQL**: Relational storage for repos, snapshots, jobs, checkpoints, and published session manifests.
5. **Redis**: Queue backend (BullMQ) for job distribution, rate limiting, and pub/sub notifications.
6. **Object Storage (S3 / MinIO)**: Immutable content-addressable artifact storage (`/scene-graph`, `/learning-model`, `/audio`, `/diffs`).

---

## 2. Infrastructure Topology

```
                       ┌─────────────────────────┐
                       │  Load Balancer (Nginx)   │
                       └────────────┬────────────┘
                                    │
               ┌────────────────────┴────────────────────┐
               │                                         │
               ▼                                         ▼
   ┌───────────────────────┐                 ┌───────────────────────┐
   │    Control-Plane API  │                 │    Web Player Runtime │
   │      (apps/api)       │                 │       (apps/web)      │
   └───────────┬───────────┘                 └───────────────────────┘
               │
               ▼ (Job Enqueue)
   ┌───────────────────────┐
   │    Redis Queue Hub    │
   └───────────┬───────────┘
               │
               ├─────────────────────────┬─────────────────────────┐
               ▼                         ▼                         ▼
   ┌───────────────────────┐ ┌───────────────────────┐ ┌───────────────────────┐
   │    Pipeline Worker 1  │ │    Pipeline Worker 2  │ │    Pipeline Worker N  │
   │     (apps/worker)     │ │     (apps/worker)     │ │     (apps/worker)     │
   └───────────┬───────────┘ └───────────┬───────────┘ └───────────┬───────────┘
               │                         │                         │
               └─────────────────────────┼─────────────────────────┘
                                         │
                      ┌──────────────────┴──────────────────┐
                      ▼                                     ▼
          ┌───────────────────────┐             ┌───────────────────────┐
          │      PostgreSQL       │             │    S3 Object Storage  │
          │ (Relational Data/DB)  │             │ (Immutable Artifacts) │
          └───────────────────────┘             └───────────────────────┘
```

---

## 3. Abstracted External Provider Interfaces

All third-party services are decoupled via provider abstraction layers:
- **GitHub API**: `GitHubProvider` interface (`MockGitHubProvider`, `RestGitHubProvider`).
- **LLM / Semantic Engine**: `SemanticProvider` interface (`MockSemanticProvider`, `OpenAiSemanticProvider`).
- **TTS Engine**: `TtsProvider` interface (`MockTtsProvider`, `GoogleCloudTtsProvider`, `NoAudioFallbackProvider`).
- **Notification Engine**: `NotificationProvider` interface (`LocalDevelopmentNotificationAdapter`, `SendGridNotificationAdapter`).

---

## 4. Health Checks, Readiness, & Graceful Shutdown

- **API Health Endpoint**: `GET /health` returns `200 OK` with DB & Redis ping status.
- **Worker Liveness**: Signal handler listens for `SIGINT` / `SIGTERM`:
  1. Stops taking new jobs from BullMQ queue.
  2. Waits up to 30 seconds for active stage execution to checkpoint.
  3. Closes DB and Redis connections cleanly.
- **Database Migrations**: Applied deterministically before starting API / worker nodes:
  ```bash
  pnpm --filter @watchware/db run migrate
  ```

---

## 5. Security & Secret Management

Secrets must NEVER be embedded in source code or Docker images:
- **Environment Variables**: Managed via Zod-validated `@watchware/config`.
- **Secret Redaction**: Automated JSON log redacting of AWS keys, GitHub tokens, and DB passwords via `SecretScanner`.
