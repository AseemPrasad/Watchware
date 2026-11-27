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

When engineers join a new team, inherit a legacy system, or review a sprawling pull request in a monorepo with hundreds of thousands of lines of code, their greatest bottleneck is never writing code—**it is building a mental model of how the software actually works**.

Traditional approaches fail at this:
- **Architecture documentation** is almost always outdated the moment it is committed.
- **AI Chatbots & RAG assistants** guess and hallucinate call paths, invent methods that do not exist, and lack global structural truth.
- **Static analysis charts** produce overwhelming, unnavigable "hairball" diagrams that offer zero pedagogical progression or narrative guidance.

**Watchware solves this by treating software understanding as a deterministic compilation target.**

Instead of compiling source code into machine bytecode or binary executables, Watchware compiles source code, static compiler indexes, runtime traces, and Git history into an **interactive, pedagogical, timeline-synchronized visual experience**.

> ### 🛑 The Core Law of Watchware
> **Watchware is NOT a chatbot, an auto-doc generator, or an ordinary AI RAG wrapper.**  
> - It does **not** hallucinate facts.  
> - It does **not** generate static, boring markdown summaries that nobody reads.  
> - It does **not** generate ungrounded, non-interactive MP4 videos from text prompts.  
> **Every single symbol, file, call edge, and highlight box rendered on screen is strictly anchored to empirical AST evidence and compiler truth.**

---

## 🔍 What Watchware Does: From Source Code to Living System

Watchware transforms a cold Git repository into an interactive, visual journey through three core phases:

### 1. Deterministic Ground-Truth Extraction
Watchware inspects the codebase using native Tree-sitter parsers and Sourcegraph SCIP compiler indexes. It extracts every module, class, interface, method, REST/gRPC endpoint, database schema, and dependency relationship. Concurrently, it can ingest live production **OpenTelemetry (OTel)** runtime traces to capture real-world traffic, execution counts, error rates, and $p50/p95/p99$ latencies.

### 2. Pedagogical Synthesis & Narrative Organization
Understanding a system requires a logical story, not an unstructured data dump. Watchware's constrained semantic compiler acts as a master staff engineer: it identifies core entry points, traces end-to-end user journeys (e.g., *"How an incoming authentication request traverses gateway middleware, queries PostgreSQL, and emits an asynchronous Kafka event"*), and organizes the codebase into chapters, concept beats, and anticipated developer questions.

### 3. Interactive, Deterministic Visual Rendering
Watchware compiles this knowledge into an executable **Scene Graph** played by an interactive browser runtime. As the developer watches, the camera fluidly pans and zooms across the architecture, synchronizing audio narration with code highlight boxes, call-path pulses, and live latency overlays. 

Because the runtime is a live canvas rather than a pre-rendered video:
- You can **pause at any second** and click any symbol to inspect its definition, evidence references, and line numbers.
- You can toggle the **🎯 Blast Radius Lens** to dim non-impacted architecture and isolate the exact downstream consequences of a pull request.
- You can switch seamlessly between **WATCH** (cinematic walkthrough), **READ** (deep technical takeaway chapters), and **EXPLORE** (free-form architecture graph navigation) modes.

---

## 🎯 Why Watchware?

| Dimension | Traditional Chatbot / RAG | Auto-Generated Docs | Generative AI Video (e.g. Sora) | **Watchware Compiler** |
|:---|:---:|:---:|:---:|:---:|
| **Code Fact Integrity** | ❌ Hallucinates methods & call chains | ⚠️ Accurate syntax, zero narrative flow | ❌ Completely fabricated visuals | 💎 **100% AST & SCIP Verified** |
| **Monorepo Scale (500k+ LOC)** | ❌ Context window overflows | ⚠️ Thousands of unnavigable files | ❌ Fails completely | ⚡ **Hierarchical Layouts + 60 FPS Canvas** |
| **Production Runtime Traffic** | ❌ Blind to production traffic | ❌ Completely static | ❌ Blind | 🔭 **OTel Latency Overlays ($p50/p95/p99$)** |
| **PR Blast-Radius Reachability** | ❌ Guesswork & prompt speculation | ❌ None | ❌ None | 🎯 **Deterministic Graph BFS Reachability** |
| **Developer Interactivity** | ⚠️ Text wall chat replies | ⚠️ Passive markdown walls | ❌ Passive, unclickable MP4 video | 🎬 **Timeline Player with Clickable Nodes** |
| **Evidence Attribution** | ❌ "Trust me" AI responses | ⚠️ Manual code navigation | ❌ No code links | 🔗 **Every claim links to exact file & line ranges** |

---

## 🔬 The Canonical IR Pipeline

Watchware enforces absolute separation of concerns through an immutable, multi-stage Intermediate Representation (IR) pipeline validated via Zod schemas in `@watchware/contracts`:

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

### The Seven Immutable Stages

1. **`Repository`**: The physical git workspace containing source files, configuration manifests, environment specifications, and commit history.
2. **`Evidence` (Ground Truth)**: Immutable factual observations extracted deterministically via Tree-sitter parsers and Sourcegraph SCIP compiler indexes. Contains exact file paths, line ranges, symbols, and syntax types.
3. **`SoftwareModel` (Structural Graph)**: High-fidelity topological map of modules, classes, functions, routes, and dependency relationships, augmented with OpenTelemetry performance metrics and blast-radius reachability.
4. **`BehaviorModel` (Dynamic Execution)**: Detailed maps of runtime call flows, control transitions, HTTP request/response lifecycles, and asynchronous event streams.
5. **`LearningModel` (Pedagogical Narrative)**: Chapters, concept beats, technical takeaway narratives, and proactive developer questions synthesized with strict evidence attribution.
6. **`SceneGraph` (Layout & Choreography)**: Timeline-synchronized visual layout containing coordinate anchors, hierarchical bounding boxes, code highlight ranges, and narration keyframes.
7. **`SessionModel` (Interactive Runtime)**: Client-side executable state driving the dual-mode player in the browser.

---

## 🏛️ Enterprise Flagship Capabilities

### 1. Sourcegraph SCIP Compiler Indexing
For enterprise repositories with hundreds of thousands of lines of code, re-parsing syntax trees can be costly. Watchware natively ingests standard **SCIP (Source Code Intelligence Protocol)** Protobuf and JSON indexes (`ScipExtractor`). This provides compiler-accurate cross-repo definitions, global reference maps, and dependency graphs with zero hallucination.

### 2. Incremental PR Impact & Blast Radius Analysis
Reviewing massive pull requests is exhausting. Watchware accepts Git unified diffs (`IncrementalImpactAnalyzer`) and performs deterministic Breadth-First Search (BFS) graph reachability traversals (`computeSymbolBlastRadius`). It computes a normalized risk score ($0.0 - 1.0$) and automatically generates an interactive PR walkthrough focusing exclusively on impacted components.

### 3. OpenTelemetry (OTel) Production Trace Fusion
Static analysis shows architecture as designed; production telemetry shows architecture as lived. Watchware's `OtelTraceExtractor` maps production trace spans directly to code symbols, calculating real-world $p50$, $p95$, and $p99$ execution latencies and error rates to highlight system bottlenecks on live architecture diagrams.

### 4. Adaptive Dual-Mode Visual Engine (SVG + 60 FPS Canvas)
Rendering large diagrams in the DOM causes severe browser lag. Watchware automatically switches rendering engines based on complexity:
- **$\le 250$ Nodes**: High-fidelity `SvgDiagramRenderer` with crisp CSS animations and direct DOM inspection.
- **$> 250$ Nodes**: Hardware-accelerated `CanvasGraphRenderer` immediate-mode 2D pipeline ensuring 60 FPS pan, zoom, and timeline playback even on 10,000-symbol enterprise codebases.

### 5. Chunked Checkpoints & Event-Loop Lag Protection
Enterprise repository states can exceed tens of megabytes of serialized JSON. Watchware's `ChunkedCheckpointManager` partitions payloads exceeding $5\text{MB}$ into verified byte chunks and yields execution to the Node.js event loop using `setImmediate()`, eliminating event loop lag and guaranteeing uninterrupted API and SSE connectivity.

### 6. Real-Time Server-Sent Events (SSE) Streaming
API clients subscribe to `GET /api/jobs/:id/events` for sub-second pipeline progress updates. Configured with `X-Accel-Buffering: no` and 15-second keep-alive heartbeats to maintain persistent connections across enterprise reverse proxies (Cloudflare, AWS ALB, Nginx).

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

Watchware enforces absolute verification with 100% passing suites across unit, integration, failure-injection, and scale benchmarks:

```bash
# Run full Vitest suite (45 test files, 174 tests)
pnpm vitest run

# Run TypeScript typechecks across all monorepo packages
pnpm check

# Build all packages and applications for production
pnpm build
```

---

## 📖 Technical Documentation Links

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
