# Changelog

All notable changes to the Watchware platform will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.2.0] - 2026-11-28

### Added
- **Sourcegraph SCIP Compiler Indexing**: Ingests Protobuf and JSON `.scip` compiler indexes via `ScipExtractor` for 100% deterministic symbol definition and reference resolution across large monorepos.
- **Chunked Checkpoint Manager**: Automatic partitioning of large IR states ($>5\text{MB}$) into verified byte chunks with `setImmediate()` event-loop yields to eliminate thread starvation during enterprise repo compilations.
- **Incremental PR Blast-Radius & Impact Scoring**: `computeSymbolBlastRadius` and `IncrementalImpactAnalyzer` to calculate transitive dependency reachability, risk scores, and automatic PR walkthrough narratives from Git unified diffs.
- **High-Density 60 FPS Canvas Renderer**: `CanvasGraphRenderer` immediate-mode 2D canvas pipeline providing smooth 60 FPS pan/zoom and timeline playback for complex graphs exceeding 250 nodes.
- **Hierarchical Layout Clustering**: `HierarchicalLayoutClusterer` grouping symbols by module/package into compound bounding boxes with WebGPU and force-directed layout compatibility.
- **OpenTelemetry Trace Fusion**: `OtelTraceExtractor` and `TelemetryOverlayModelSchema` for overlaying production $p50, p95, p99$ latency percentiles and error rates directly onto code architecture diagrams.
- **Server-Sent Events (SSE) Real-Time Streaming**: `GET /api/jobs/:id/events` streaming low-latency stage progress events with `X-Accel-Buffering: no` anti-buffering protection.
- **Pluggable Job Queue**: Pluggable `JobQueue` supporting In-Memory processing for local development/tests and BullMQ Redis for production worker execution.
- **Dedicated Worker Service**: `apps/worker` background consumer loop reading and executing queued pipeline tasks.
- **Interactive Blast Radius Lens**: One-click UI toggle in `WatchwarePlayer` dimming non-impacted architecture to spotlight changed and affected components.
- **Enterprise Capabilities Architecture Guide**: Comprehensive technical reference at `docs/architecture/ENTERPRISE_CAPABILITIES.md`.

### Changed
- Migrated `Dockerfile.api` and `Dockerfile.worker` to Debian-based `node:20-slim` with Python/C++ build dependencies for seamless native Tree-sitter compilation.
- Upgraded `WatchwarePlayer` to automatically toggle between SVG rendering ($\le 250$ nodes) and Canvas rendering ($> 250$ nodes).
- Updated `ARCHITECTURE.md`, `API_REFERENCE.md`, `STATUS.md`, and `README.md` to reflect full feature availability.

### Security
- Retained strict prompt injection boundary isolation and AST evidence attribution across all newly added extractors and endpoints.

---

## [0.1.0] - 2026-09-22

### Added
- Initial 13-stage durable pipeline runner with checkpoint manager.
- Core IR contracts (`Evidence`, `SoftwareModel`, `BehaviorModel`, `LearningModel`, `SceneGraph`, `SessionModel`).
- Next.js interactive visual player (`WATCH`, `READ`, `EXPLORE` modes).
- Tree-sitter AST static analysis parsers.
- Complete unit and integration test suite with synthetic fixture corpus.
