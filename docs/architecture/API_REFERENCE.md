# Watchware Control-Plane API Reference

This document details the HTTP and real-time streaming interfaces exposed by the Watchware API Gateway (`apps/api`).

---

## Base URLs
- Local Development: `http://localhost:3001`
- Production: `https://api.watchware.internal` or configured gateway domain

---

## Endpoints

### 1. Repository & Job Management

#### `POST /api/repositories/submit`
Submits a target repository for asynchronous compilation. Enqueues the job into `JobQueue` and immediately dispatches background worker execution.

- **Request Body**:
  ```json
  {
    "repositoryUrl": "https://github.com/watchware/demo",
    "commitHash": "a1b2c3d4e5f67890123456789012345678901234",
    "userIntent": "UNDERSTAND"
  }
  ```
- **Response (`202 Accepted`)**:
  ```json
  {
    "jobId": "550e8400-e29b-41d4-a716-446655440000",
    "status": "QUEUED",
    "currentStage": "INGEST",
    "createdAt": "2026-11-28T02:00:00.000Z"
  }
  ```

---

### 2. Real-Time Streaming & Job Status

#### `GET /api/jobs/:id/events`
Establishes a persistent Server-Sent Events (SSE) connection to stream real-time progress events for the specified job.

- **Request Headers**:
  ```http
  Accept: text/event-stream
  ```
- **Response Headers**:
  ```http
  Content-Type: text/event-stream
  Cache-Control: no-cache
  Connection: keep-alive
  X-Accel-Buffering: no
  ```
- **Stream Message Format**:
  ```http
  event: stage-progress
  data: {"jobId":"550e8400-e29b-41d4-a716-446655440000","stage":"CODE_EXTRACTION","status":"IN_PROGRESS","progressPercent":35,"currentStep":"Extracting symbols via SCIP compiler index","timestamp":1700000000000}

  : keep-alive
  ```

#### `GET /api/jobs/:id`
Retrieves job status and current stage details via traditional polling.

- **Response (`200 OK`)**:
  ```json
  {
    "jobId": "550e8400-e29b-41d4-a716-446655440000",
    "status": "COMPLETED",
    "currentStage": "PUBLISH",
    "sessionId": "7a3b4c5d-6e7f-8a9b-0c1d-2e3f4a5b6c7d",
    "updatedAt": "2026-11-28T02:05:00.000Z"
  }
  ```

#### `GET /api/jobs/:id/stages`
Retrieves complete execution history and checkpoint metadata across all 13 pipeline stages.

---

### 3. Incremental PR Impact & Code Walkthrough

#### `POST /api/jobs/diff`
Performs rapid, incremental impact analysis on a Git unified diff without requiring a full repository re-parse.

- **Request Body**:
  ```json
  {
    "repositoryId": "550e8400-e29b-41d4-a716-446655440000",
    "baseCommit": "main",
    "diffContent": "diff --git a/src/auth.ts b/src/auth.ts\nindex 123..456 100644\n--- a/src/auth.ts\n+++ b/src/auth.ts\n@@ -10,3 +10,4 @@ export function authenticateUser(req) {\n+  validateTokenExpiry(req.token);"
  }
  ```
- **Response (`200 OK`)**:
  ```json
  {
    "modifiedSymbols": ["authenticateUser"],
    "blastRadiusSymbols": ["authenticateUser", "handleLoginRequest", "authMiddleware"],
    "riskScore": 0.65,
    "walkthroughBeats": [
      {
        "title": "Token Validation Enforcement",
        "description": "authenticateUser now enforces token expiration checks prior to credential verification.",
        "affectedFiles": ["src/auth.ts"]
      }
    ]
  }
  ```

---

### 4. Telemetry Trace Ingestion & Overlays

#### `POST /api/repositories/:id/telemetry/traces`
Ingests OpenTelemetry trace spans (JSON format) and overlays statistical latency metrics ($p50, p95, p99$) onto the software model.

- **Request Body**:
  ```json
  {
    "spans": [
      {
        "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
        "spanId": "00f067aa0ba902b7",
        "name": "GET /api/v1/users",
        "durationMs": 42.5,
        "statusCode": "OK",
        "attributes": {
          "code.function": "getUsersHandler",
          "code.filepath": "src/routes/users.ts"
        }
      }
    ]
  }
  ```
- **Response (`200 OK`)**:
  ```json
  {
    "ingestedCount": 1,
    "mappedSymbolsCount": 1,
    "metrics": {
      "getUsersHandler": {
        "p50Ms": 42.5,
        "p95Ms": 42.5,
        "p99Ms": 42.5,
        "errorRate": 0.0
      }
    }
  }
  ```

---

### 5. Session Manifest & Player Runtime

#### `GET /api/sessions/:id/manifest`
Retrieves the complete `PublishedSessionManifest` for client rendering in `WatchwarePlayer`. Contains timeline scenes, node coordinates, audio narration URLs, and hierarchical layout clusters.

---

### 6. Operations Dashboard

#### `GET /api/operations/dashboard`
Returns live operational metrics:
- Active, delayed, and completed queue counts.
- Node.js event-loop latency percentiles.
- Token consumption and cost breakdowns per model.
- Dead-letter queue (DLQ) records with stack traces.
