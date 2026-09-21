# Retention, Deletion & Troubleshooting Guide

## 1. Artifact Retention & Deletion Policy

- **Stage Checkpoints**: Temporary pipeline stage artifacts stored in object storage are retained for 30 days after job completion for debugging and resumability.
- **Published Session Manifests**: Immutable published session manifests (`PublishedSessionManifest`) are permanently retained in content-addressable storage unless explicit deletion is requested via `DELETE /api/v1/sessions/:id`.
- **Sandbox Cleanup**: Temporary analysis workspace directories (`/tmp/watchware-sandboxes/:jobId`) are deleted immediately upon job completion or terminal failure.

---

## 2. Troubleshooting & Operations

### 2.1 Worker Recovery & DLQ Route
If a pipeline stage exceeds its maximum retries (3), the job transitions to `PERMANENTLY_FAILED` and is routed to the Dead-Letter Queue (DLQ).

To inspect DLQ records:
```bash
curl http://localhost:3000/api/v1/operations/dashboard
```

To retry a DLQ job from its last valid checkpoint:
```bash
curl -X POST http://localhost:3000/api/v1/jobs/:jobId/retry
```

### 2.2 Re-running Clean Migrations
To reset PostgreSQL and run fresh schema migrations:
```bash
pnpm --filter @watchware/db run reset
```
