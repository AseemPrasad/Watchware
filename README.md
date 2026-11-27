<p align="center">
  <img src="docs/assets/banner.svg" alt="Watchware - Asynchronous Software-to-Understanding Compiler" width="100%" />
</p>

<p align="center">
  <a href="#the-canonical-pipeline"><img src="https://img.shields.io/badge/Architecture-Deterministic_IR_Pipeline-38BDF8?style=for-the-badge&logo=codeforces&logoColor=white" alt="Deterministic Pipeline" /></a>
  <a href="#test-suite--quality-assurance"><img src="https://img.shields.io/badge/Tests-45_Suites_Passing_(174%2F174)-10B981?style=for-the-badge&logo=vitest&logoColor=white" alt="Tests" /></a>
  <a href="#dual-mode-visual-runtime"><img src="https://img.shields.io/badge/Renderer-Dual--Mode_SVG_%2B_60FPS_Canvas-6366F1?style=for-the-badge&logo=webgl&logoColor=white" alt="Canvas 2D" /></a>
  <a href="#opentelemetry-runtime-trace-fusion"><img src="https://img.shields.io/badge/Observability-OpenTelemetry_p50%2Fp95%2Fp99-F59E0B?style=for-the-badge&logo=opentelemetry&logoColor=white" alt="OpenTelemetry" /></a>
</p>

---

## ⚡ What is Watchware?

**Watchware** is an enterprise-grade **software-to-understanding compiler**. 

It deterministically ingests a target software repository, reconstructs its complete software structure and runtime behavior from empirical evidence, transforms that understanding into a pedagogically structured learning model, and compiles it into **interactive, timeline-synchronized visual sessions**.

> **Watchware is NOT a chatbot, an auto-doc generator, or a RAG application.**  
> It does not hallucinate facts. It does not output static markdown walls of text. It compiles code into interactive, observable reality.

---

## 🎯 Why Watchware?

| Capability | Traditional Chatbot / RAG | Auto-Generated Docs | LLM Video Generators | **Watchware** |
|:---|:---:|:---:|:---:|:---:|
| **Code Fact Integrity** | ❌ Hallucinates imports & calls | ⚠️ Syntax-only, no semantics | ❌ Completely fictionalized | 💎 **100% AST & SCIP Verified** |
| **Monorepo Scale (500k+ LOC)** | ❌ Context window overflow | ⚠️ Unreadable file indexes | ❌ Unusable | ⚡ **Hierarchical Layouts + 60 FPS Canvas** |
| **Production Runtime Traffic** | ❌ Blind to runtime behavior | ❌ Static only | ❌ Blind | 🔭 **OTel Trace Latency Overlays ($p50/p95/p99$)** |
| **PR Blast-Radius Reachability** | ❌ Heuristic guessing | ❌ None | ❌ None | 🎯 **Deterministic Graph BFS Reachability** |
| **Interactive Developer UX** | ⚠️ Text wall chat replies | ⚠️ Static documentation | ❌ Passive MP4 video playback | 🎬 **Timeline Player with Clickable AST Nodes** |

---

## 🔬 The Canonical IR Pipeline

Watchware processes code through a strict, multi-stage Intermediate Representation (IR) pipeline validated via Zod contracts:

```mermaid
flowchart LR
    A["📦 Repository"] -->|Tree-sitter & SCIP Index| B["📑 Evidence"]
    B -->|Symbol Resolution & OTel Fusion| C["🏗️ Software Model"]
    C -->|Control Flow & Trace Mapping| D["🔄 Behavior Model"]
    D -->|Constrained Semantic Synthesizer| E["🎓 Learning Model"]
    E -->|Hierarchical Layout Compiler| F["🎬 Scene Graph"]
    F -->|Dual-Mode Web Runtime| G["🚀 Interactive Session"]

    style A fill:#0F172A,stroke:#38BDF8,stroke-width:2px,color:#F8FAFC
    style B fill:#0F172A,stroke:#38BDF8,stroke-width:2px,color:#F8FAFC
    style C fill:#0F172A,stroke:#6366F1,stroke-width:2px,color:#F8FAFC
    style D fill:#0F172A,stroke:#6366F1,stroke-width:2px,color:#F8FAFC
    style E fill:#0F172A,stroke:#10B981,stroke-width:2px,color:#F8FAFC
    style F fill:#0F172A,stroke:#F59E0B,stroke-width:2px,color:#F8FAFC
    style G fill:#0F172A,stroke:#EC4899,stroke-width:2px,color:#F8FAFC
```

### Architectural Principles
1. **Source Code is Source of Truth**: All symbols, files, calls, imports, and schemas originate from static analysis (`packages/analysis`) and compiler indexes (SCIP). LLMs **never** invent code structural facts.
2. **Explicit Confidence Rating**: Every assertion is strictly classified as `VERIFIED`, `OBSERVED`, `INFERRED`, `SPECULATIVE`, or `UNKNOWN`.
3. **Mandatory Evidence Attribution**: Every assertion references a verified file path, snapshot hash, and exact AST line range.
4. **Deterministic Client-Side Rendering**: Sessions compile to a `SceneGraph` executed in the browser—enabling instant timeline scrubbing, symbol exploration, and code inspection.

---

## ✨ Enterprise Capabilities

<details open>
<summary><b>1. Sourcegraph SCIP Compiler Ingestion</b></summary>

For enterprise codebases exceeding 500,000+ lines of code, Watchware natively ingests Sourcegraph SCIP Protobuf and JSON compiler indexes (`ScipExtractor`). This extracts fully qualified definitions, global reference maps, and external package bounds with compiler-grade precision without requiring redundant AST passes.
</details>

<details open>
<summary><b>2. Incremental PR Impact & Blast Radius Lens</b></summary>

Feed any Git unified diff into `IncrementalImpactAnalyzer` to calculate transitive dependency reachability (`computeSymbolBlastRadius`). In the player UI, activate the **🎯 Blast Radius** lens to spotlight touched symbols and their downstream blast radius while dimming unaffected architecture.
</details>

<details open>
<summary><b>3. OpenTelemetry (OTel) Runtime Trace Fusion</b></summary>

Static code architecture maps what code *can* do; production OpenTelemetry traces show what it *actually* does. Ingest OTLP trace JSON (`OtelTraceExtractor`) to project live $p50$, $p95$, and $p99$ execution latencies and error rates directly over architectural graph nodes and code blocks.
</details>

<details open>
<summary><b>4. Adaptive Dual-Mode Visual Engine (SVG + 60 FPS Canvas)</b></summary>

Watchware adapts dynamically to graph scale:
- **$\le 250$ Nodes**: Interactive `SvgDiagramRenderer` with complete CSS layout animations and DOM event listeners.
- **$> 250$ Nodes**: High-density `CanvasGraphRenderer` immediate-mode 2D pipeline delivering fluid 60 FPS pan, zoom, and timeline scrubbing for complex monorepo graphs.
</details>

<details open>
<summary><b>5. Chunked Checkpoints & Event-Loop Lag Protection</b></summary>

When intermediate states exceed $5\text{MB}$, `ChunkedCheckpointManager` automatically partitions payloads into verified byte chunks with `setImmediate()` event-loop yields—preventing thread starvation and keeping HTTP and SSE connections responsive during heavy analysis.
</details>

<details open>
<summary><b>6. Server-Sent Events (SSE) Real-Time Streaming</b></summary>

Subscribe to `GET /api/jobs/:id/events` for real-time stage progress streaming. Equipped with `X-Accel-Buffering: no` headers and automatic 15-second keep-alive heartbeats to traverse enterprise reverse proxies (Cloudflare, AWS ALB, Nginx).
</details>

---

## 📂 Monorepo Structure

```
watchware/
├── packages/
│   ├── contracts/     # Zod schemas & TypeScript types for all IRs, telemetry & blast radius
│   ├── analysis/      # Tree-sitter parsers, SCIP indexer, PR impact analyzer, OTel extractor
│   ├── core/          # 13-stage durable pipeline runner, chunked checkpoints, job queue, SSE
│   ├── semantic/      # Constrained LLM synthesizers & prompt injection sanitizers
│   ├── learning/      # Pedagogical learning model compiler & code walkthrough generator
│   ├── scene/         # Scene graph layout compiler & hierarchical clusterer
│   └── renderer/      # Dual-mode visual runtime (SVG + 60 FPS Canvas) & timeline engine
│
├── apps/
│   ├── api/           # Control-plane API gateway with real-time SSE progress streaming
│   ├── worker/        # Dedicated background queue worker consuming JobQueue
│   └── web/           # Next.js interactive player (WATCH, READ, EXPLORE modes)
│
└── docs/
    ├── architecture/  # ARCHITECTURE.md, ENTERPRISE_CAPABILITIES.md, API_REFERENCE.md
    ├── decisions/     # Architectural Decision Records (ADR-001, ADR-002)
    └── STATUS.md      # Live Release Candidate 1 (RC1) verification status
```

---

## 🚀 Quickstart

### Prerequisites
- **Node.js** >= 20.0.0
- **pnpm** >= 9.0.0
- **Docker & Docker Compose** (for PostgreSQL, Redis, MinIO)

### 1. Installation
```bash
# Clone the repository
git clone https://github.com/watchware/watchware.git
cd watchware

# Install monorepo dependencies
pnpm install
```

### 2. Start Infrastructure
```bash
# Spin up PostgreSQL, Redis, and MinIO S3
docker compose up -d postgres redis minio
```

### 3. Launch Development Stack
```bash
# Launches apps/api, apps/worker, and apps/web concurrently
pnpm dev
```
- **Web Player**: `http://localhost:3000`
- **Control-Plane API**: `http://localhost:3001`
- **MinIO S3 Console**: `http://localhost:9001`

---

## 🧪 Test Suite & Quality Assurance

Watchware enforces comprehensive verification with 100% passing suites across unit, integration, failure-injection, and performance benchmarks:

```bash
# Run full Vitest suite (45 test files, 174 tests)
pnpm vitest run

# Run TypeScript typechecks across all monorepo packages
pnpm check

# Build all packages and applications for production
pnpm build
```

---

## 📖 In-Depth Documentation

- 🏛️ [System Architecture Specification](docs/architecture/ARCHITECTURE.md)
- 🚀 [Enterprise Capabilities Deep-Dive](docs/architecture/ENTERPRISE_CAPABILITIES.md)
- 🔌 [Control-Plane API Reference](docs/architecture/API_REFERENCE.md)
- 🌊 [Canonical Data Flow & Pipeline Stages](docs/architecture/DATA_FLOW.md)
- 🚢 [Production Deployment Architecture](docs/architecture/DEPLOYMENT.md)
- 📜 [Release Changelog](CHANGELOG.md)

---

<p align="center">
  <b>Watchware</b> • Software-to-Understanding Compiler • Built with empirical rigor.
</p>
