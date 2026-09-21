# Watchware Control-Plane API Reference

## Endpoints

### 1. Repository & Job Ingestion

#### `POST /api/v1/repositories/submit`
Submits a target repository for asynchronous compilation.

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
    "currentStage": "INGEST"
  }
  ```

---

### 2. Job Status & Stage Execution

#### `GET /api/v1/jobs/:id`
Retrieves job status and current pipeline stage.

#### `GET /api/v1/jobs/:id/stages`
Retrieves stage execution history and checkpoint status.

---

### 3. Session & Manifest Query

#### `GET /api/v1/sessions/:id/manifest`
Retrieves published `PublishedSessionManifest` for player rendering.

---

### 4. Operational Telemetry Dashboard

#### `GET /api/v1/operations/dashboard`
Returns live operational metrics:
- Active & failed queue depths
- Latency percentiles
- Token usage counts
- DLQ failure records
