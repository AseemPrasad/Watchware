# Watchware

> Asynchronous Software-to-Understanding Compiler

Watchware is an enterprise-grade engineering platform that ingests a software repository, reconstructs its structure and behavior from empirical evidence, transforms that understanding into a pedagogically ordered learning model, and compiles it into deterministic interactive visual sessions.

---

## Architecture Overview

```
[Repository] ──► [Evidence] ──► [Software Model] ──► [Behavior Model] ──► [Learning Model] ──► [Scene Graph] ──► [Interactive Session]
```

Watchware is **not** a chatbot, documentation generator, or ordinary AI RAG wrapper. It enforces:

1. **Source Code is Source of Truth**: Facts (files, symbols, AST nodes, imports/exports, call graphs) originate exclusively from deterministic static analysis and compiler indexes (Tree-sitter, SCIP). LLMs never invent code facts.
2. **Explicit Intermediate Representations**: Modular, versioned IR schemas validated by Zod in `@watchware/contracts`.
3. **Mandatory Evidence Attribution**: Every entity links to an `EvidenceRef` with snapshot hash, file path, line numbers, and confidence level (`VERIFIED`, `OBSERVED`, `INFERRED`, `SPECULATIVE`, `UNKNOWN`).
4. **Asynchronous & Resumable Pipeline**: Pipeline execution runs in background workers with chunked stage checkpoints (`ChunkedCheckpointManager`) to guarantee zero event-loop blocking on 100,000+ symbol monorepos.
5. **Deterministic Interactive Rendering**: Dual-mode rendering engine adapts between SVG ($\le 250$ nodes) and immediate-mode 60 FPS HTML5 Canvas ($> 250$ nodes) with hierarchical module clustering.
6. **Live Trace & Impact Fusion**: Integrates OpenTelemetry runtime latency metrics ($p50, p95, p99$) and computes real-time PR diff blast-radius reachability.

---

## Monorepo Layout

```
packages/
  contracts/   # Zod schemas & TypeScript types for all IRs, telemetry, and blast radius
  analysis/    # Tree-sitter parsers, SCIP compiler indexer, PR impact analyzer, OTel extractor
  core/        # 13-stage durable pipeline runner, chunked checkpoint manager, job queue, SSE broadcaster
  semantic/    # Constrained LLM synthesizers & prompt injection defenses
  learning/    # Pedagogical model compiler & code walkthrough generator
  scene/       # Scene graph layout compiler
  renderer/    # Dual-mode visual runtime (SVG + 60 FPS Canvas) with hierarchical clustering

apps/
  api/         # Control-plane API gateway with real-time SSE progress streaming
  worker/      # Dedicated asynchronous background execution worker
  web/         # Next.js interactive visual player (WATCH, READ, EXPLORE modes)

docs/
  architecture/ # System specs (ARCHITECTURE.md, DATA_FLOW.md, ENTERPRISE_CAPABILITIES.md, API_REFERENCE.md)
  decisions/    # Architectural Decision Records (ADR-001, ADR-002)
  contracts/    # IR schema documentation
  STATUS.md     # Current system implementation status
AGENTS.md       # Mandatory coding agent rules
```

---

## Getting Started

### Prerequisites
- Node.js >= 20.0.0
- pnpm >= 9.0.0

### Installation & Test Suite
```bash
# Install dependencies
pnpm install

# Run full test suite (45 test files, 174 tests)
pnpm test

# Build all packages and applications
pnpm build
```

### Starting the Platform Locally
```bash
# Start Docker services (PostgreSQL, Redis, MinIO S3)
docker compose up -d postgres redis minio

# Start API gateway, worker service, and web player
pnpm dev
```
