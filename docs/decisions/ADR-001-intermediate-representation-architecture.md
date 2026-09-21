# ADR-001: Intermediate Representation (IR) Pipeline Architecture

## Status
Accepted

## Context
Watchware analyzes software repositories and compiles them into interactive visual learning experiences. Software analysis pipelines often suffer from unstructured, monolithic AI models that mix factual evidence (file paths, AST call sites) with speculative interpretations, leading to hallucinations, untraceable explanations, and unresumable execution failures.

## Decision
We establish a multi-stage Intermediate Representation (IR) architecture with non-negotiable boundaries:

1. **Explicit IR Chain**:
   - `Evidence`: Raw deterministic static analysis facts (files, AST nodes, imports/exports, git logs).
   - `SoftwareModel`: Verified structural entities (modules, classes, methods, endpoints, schemas, dependencies).
   - `BehaviorModel`: Execution control flows, state flow graphs, event loops, call sequences.
   - `LearningModel`: Pedagogical structure (chapters, concepts, narrative beats, anticipated questions).
   - `SceneGraph`: Visual timeline canvas objects, highlighted AST ranges, layout anchors, audio sync points.
   - `SessionModel`: Interactive player runtime state.

2. **Evidence Attribution & Confidence Framework**:
   - Every entity or claim in an IR must reference an `EvidenceRef` containing snapshot hash, file path, line range, and symbol key.
   - Confidence levels are explicitly categorized: `VERIFIED`, `OBSERVED`, `INFERRED`, `SPECULATIVE`, or `UNKNOWN`.
   - Structural facts must be `VERIFIED` or `OBSERVED` via deterministic tools (Tree-sitter, Git, static indexers). LLMs are forbidden from originating raw code facts.

3. **Stage Checkpoints & Resumability**:
   - Each stage transition emits a versioned, Zod-validated JSON artifact saved to persistent storage.
   - Failed execution resumes from the last completed stage artifact without re-running deterministic parsing or expensive semantic calls.

## Consequences
- Clean separation between static parsing facts and semantic interpretation.
- Highly testable pipeline components with standard JSON schemas.
- Complete traceability from visual scene highlights down to exact code line numbers in the repository snapshot.
