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
     ▼ (Deterministic Parsers: Tree-sitter, Git, Static Analysis)
[Repository Evidence]
     │
     ▼ (Symbol & Dependency Resolver)
[Software Model]
     │
     ▼ (Control Flow & Dynamic Execution Tracing)
[Behavior Model]
     │
     ▼ (Constrained LLM Pedagogical Synthesizer)
[Learning Model]
     │
     ▼ (Scene Graph Layout & Audio Compiler)
[Scene Graph]
     │
     ▼ (Interactive Visual Canvas Runtime)
[Session Model]
```

### Stage Definitions & Responsibilities

1. **Repository Evidence (`Evidence`)**: Raw, immutable facts extracted deterministically from the codebase (file tree, Tree-sitter AST nodes, imports/exports, function definitions, SQL tables, git commit logs, environment configurations).
2. **Software Model (`SoftwareModel`)**: High-fidelity structural graph representing modules, classes, functions, API endpoints, data models, and dependency edges.
3. **Behavior Model (`BehaviorModel`)**: Flow maps detailing call paths, dynamic execution sequences, HTTP request/response cycles, state transitions, and background event handling.
4. **Learning Model (`LearningModel`)**: Pedagogically organized chapters, concept beats, walkthrough narratives, and anticipated developer questions grounded in evidence.
5. **Scene Graph (`SceneGraph`)**: Timeline-driven visual canvas nodes, AST line highlights, dynamic layout anchors, audio cue sync points, and visual callouts.
6. **Session Model (`SessionModel`)**: Execution state for the client-side interactive visual player runtime.

---

## 3. Deterministic Analysis vs. Semantic Reasoning

Watchware enforces a strict boundary between factual analysis and semantic interpretation:

- **Deterministic Static Analysis (Ground Truth)**:
  - Responsible for: Files, line numbers, symbols, call graphs, imports/exports, schemas, package versions, git history.
  - **Rule**: LLMs are strictly forbidden from inventing structural code facts.
- **Constrained Semantic Reasoning (LLM)**:
  - Responsible for: Domain interpretation, narrative compression, chapter structuring, writing clear explanations, synthesizing anticipated questions.
  - **Rule**: All LLM outputs must use strict Zod schemas and pass validation before acceptance.

---

## 4. Confidence & Provenance Model

Every claim made within an IR must be traceable to specific evidence (`EvidenceRef`):
`Repository Snapshot -> File Path -> Line Range / AST Location -> Observation`

Confidence is explicitly rated on every assertion:
- **`VERIFIED`**: Fact confirmed by deterministic static analysis parser or AST compiler.
- **`OBSERVED`**: Fact confirmed by runtime execution trace or test observation.
- **`INFERRED`**: Logic derived with high confidence based on naming conventions and patterns.
- **`SPECULATIVE`**: Heuristic interpretation requiring user verification.
- **`UNKNOWN`**: Explicit representation when information cannot be determined. Never manufactured.

The UI must **NEVER** present `INFERRED` or `SPECULATIVE` claims as `VERIFIED` facts.

---

## 5. Asynchronous Job & Checkpointing Architecture

- **Asynchronous Processing**: Analysis runs independently in background worker queues (Node.js + BullMQ). Users can submit a repo and close the browser.
- **Stage Checkpointing**: Every expensive stage produces persistent, Zod-validated JSON checkpoints in S3-compatible storage.
- **Resumability**: Failures during TTS, rendering, or semantic LLM calls resume from the last validated checkpoint without re-running parsing stages.

---

## 6. Deterministic Scene-Graph-Based Visual Player

Watchware does **NOT** generate MP4 video files via LLM video prompts.

The compiled output is a timeline-driven **`SceneGraph`** executed by an interactive web player:
- Synchronized visual nodes (code panels, highlight boxes, architecture diagrams).
- Audio narration tracks synced to keyframes.
- Full developer interactivity (pause, jump to line, inspect symbols, explore source code).

---

## 7. Security & Sandbox Isolation

- **Untrusted Input**: Untrusted repositories may contain prompt injection attacks in comments, READMEs, function strings, or commit messages.
- **Sanitizer & Prompt Isolation**: All repository content sent to LLMs is wrapped in strict prompt isolation boundaries.
- **No Unsafe Execution**: Repository code is never executed directly outside of isolated, sandboxed environments.

---

## 8. Stack Architecture

- **Monorepo**: pnpm workspaces
- **Language**: TypeScript (strict mode)
- **API**: Fastify
- **Worker**: Node.js + BullMQ + Redis
- **Database**: PostgreSQL
- **Storage**: S3-compatible abstraction
- **Parsing**: Tree-sitter
- **Validation**: Zod
- **Testing**: Vitest + Playwright

---

## 9. Explicit Non-Goals

- **NOT a Chatbot**: No open-ended conversational QA overlay as the core product.
- **NOT an IDE Code Completion tool**: Watchware does not provide autocomplete in VS Code.
- **NOT an MP4 Video Generator**: Experiences are compiled visual scene graphs, not video files.
- **NOT a Generic Documentation Generator**: Watchware builds interactive structured learning experiences.

---

## 10. Future Evolution: Incremental Repository Analysis

Watchware is designed to support incremental compilation:
- Computing diffs between git commits.
- Re-parsing only affected files and symbols.
- Invalidation and re-synthesis of affected chapters and scene graph nodes rather than full repository re-analysis.
