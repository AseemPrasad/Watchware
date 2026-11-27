# Watchware Architecture Specification

## 1. Product Definition
Watchware is an **asynchronous software-to-understanding compiler**. 

It is **NOT** a chatbot, a documentation generator, a RAG application, or an ordinary AI wrapper. 

Watchware ingests a target GitHub repository, deterministically reconstructs its software structure and runtime behavior from empirical evidence, transforms that understanding into a pedagogically ordered learning model, and compiles it into deterministic interactive visual sessions that developers can watch, explore, and inspect.

---

## 2. The Canonical IR Pipeline

Watchware processes codebases through a strict, multi-stage Intermediate Representation (IR) pipeline:

```
[Repository]
     │
     ▼ (Deterministic Parsers: Tree-sitter, SCIP Compiler Index, Git)
[Repository Evidence]
     │
     ▼ (Symbol & Dependency Resolver, OpenTelemetry Trace Fusion)
[Software Model]
     │
     ▼ (Control Flow & Dynamic Execution Tracing)
[Behavior Model]
     │
     ▼ (Constrained LLM Pedagogical Synthesizer)
[Learning Model]
     │
     ▼ (Scene Graph Layout, Hierarchical Clusterer & Audio Compiler)
[Scene Graph]
     │
     ▼ (Interactive Visual Canvas Runtime: Dual-Mode SVG + 60 FPS Canvas)
[Session Model]
```

### Stage Definitions & Responsibilities

1. **Repository Evidence (`Evidence`)**: Raw, immutable facts extracted deterministically from the codebase (file tree, Tree-sitter AST nodes, Sourcegraph SCIP symbol indexes, imports/exports, function definitions, SQL tables, git commit logs, environment configurations).
2. **Software Model (`SoftwareModel`)**: High-fidelity structural graph representing modules, classes, functions, API endpoints, data models, dependency edges, blast-radius reachability, and OpenTelemetry trace overlays ($p50/p95/p99$).
3. **Behavior Model (`BehaviorModel`)**: Flow maps detailing call paths, dynamic execution sequences, HTTP request/response cycles, state transitions, and background event handling.
4. **Learning Model (`LearningModel`)**: Pedagogically organized chapters, concept beats, walkthrough narratives, PR diff impact summaries, and anticipated developer questions grounded in evidence.
5. **Scene Graph (`SceneGraph`)**: Timeline-driven visual canvas nodes, AST line highlights, hierarchical bounding clusters, audio cue sync points, and visual callouts.
6. **Session Model (`SessionModel`)**: Execution state for the client-side interactive visual player runtime supporting dual-mode SVG and 60 FPS HTML5 Canvas.

---

## 3. Deterministic Analysis vs. Semantic Reasoning

Watchware enforces a strict boundary between factual analysis and semantic interpretation:

- **Deterministic Static Analysis (Ground Truth)**:
  - Responsible for: Files, line numbers, symbols, call graphs, imports/exports, schemas, package versions, git history, SCIP indexes, and graph reachability.
  - **Rule**: LLMs are strictly forbidden from inventing structural code facts.
- **Constrained Semantic Reasoning (LLM)**:
  - Responsible for: Domain interpretation, narrative compression, chapter structuring, writing clear explanations, synthesizing anticipated questions.
  - **Rule**: All LLM outputs must use strict Zod schemas and pass validation before acceptance.

---

## 4. Confidence & Provenance Model

Every claim made within an IR must be traceable to specific evidence (`EvidenceRef`):
`Repository Snapshot -> File Path -> Line Range / AST Location -> Observation`

Confidence is explicitly rated on every assertion:
- **`VERIFIED`**: Fact confirmed by deterministic static analysis parser, AST compiler, or SCIP index.
- **`OBSERVED`**: Fact confirmed by runtime execution trace or test observation.
- **`INFERRED`**: Logic derived with high confidence based on naming conventions and patterns.
- **`SPECULATIVE`**: Heuristic interpretation requiring user verification.
- **`UNKNOWN`**: Explicit representation when information cannot be determined. Never manufactured.

The UI must **NEVER** present `INFERRED` or `SPECULATIVE` claims as `VERIFIED` facts.

---

## 5. Enterprise Scalability & Asynchronous Pipeline Execution

- **Asynchronous Processing**: Analysis runs independently in background worker queues via `JobQueue` (supporting In-Memory for test environments and BullMQ/Redis for production).
- **Chunked Stage Checkpointing**: `ChunkedCheckpointManager` automatically partitions payloads $>5\text{MB}$ into verified byte chunks with `setImmediate()` event-loop yields, preventing event loop blocking during large repository processing.
- **Real-Time Streaming**: `StageEventBroadcaster` publishes granular stage events directly to client SSE subscribers (`GET /api/jobs/:id/events`) with anti-buffering headers.
- **Resumability**: Failures during TTS, rendering, or semantic LLM calls resume from the last validated checkpoint without re-running earlier parsing stages.

---

## 6. Deterministic Dual-Mode Visual Player

Watchware does **NOT** generate MP4 video files via LLM video prompts.

The compiled output is a timeline-driven **`SceneGraph`** executed by an interactive web player:
- **Dual-Mode Rendering Engine**:
  - **$\le 250$ Nodes**: Interactive SVG diagram rendering with full DOM styling and animations.
  - **$> 250$ Nodes**: High-density 60 FPS HTML5 Canvas engine with hardware matrix transformations and sub-millisecond hit testing.
- **Hierarchical Clustering**: Groups symbols into compound bounding boxes by module or package.
- **Interactive Blast Radius**: One-click toggling to focus on directly and transitively modified symbols while dimming non-impacted architecture.
- **Audio & Keyframe Sync**: Hardware drift-compensated audio narration playback (`TimelinePlayerEngine`).

---

## 7. Security & Sandbox Isolation

- **Untrusted Input**: Untrusted repositories may contain prompt injection attacks in comments, READMEs, function strings, or commit messages.
- **Sanitizer & Prompt Isolation**: All repository content sent to LLMs is wrapped in strict prompt isolation boundaries (`packages/core/src/security/prompt-injection-sanitizer.ts`).
- **Network Boundaries**: Worker sandboxes isolate code execution from external networks and credentials.
