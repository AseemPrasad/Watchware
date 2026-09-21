# Watchware Intermediate Representation Contracts

This directory documents the formal schemas and contracts for all intermediate representations (IRs) in the Watchware pipeline.

All contracts are defined as Zod schemas and exported from [`@watchware/contracts`](file:///c:/Users/aseem/OneDrive/Dokumen/WATCHWARE/packages/contracts).

---

## IR Schema Index

1. **`EvidenceRef` & `EvidenceLocation`**: [`packages/contracts/src/evidence.ts`](file:///c:/Users/aseem/OneDrive/Dokumen/WATCHWARE/packages/contracts/src/evidence.ts)
   - Provenance tracking linking every claim to repository snapshot, file path, line range, and confidence level.
2. **`SoftwareModel` (v1.0)**: [`packages/contracts/src/software-model.ts`](file:///c:/Users/aseem/OneDrive/Dokumen/WATCHWARE/packages/contracts/src/software-model.ts)
   - Structural graph of modules, symbols, exported functions, classes, and dependency edges.
3. **`BehaviorModel` (v1.0)**: [`packages/contracts/src/behavior-model.ts`](file:///c:/Users/aseem/OneDrive/Dokumen/WATCHWARE/packages/contracts/src/behavior-model.ts)
   - Execution flows, call traces, state transitions, and request/response lifecycles.
4. **`LearningModel` (v1.0)**: [`packages/contracts/src/learning-model.ts`](file:///c:/Users/aseem/OneDrive/Dokumen/WATCHWARE/packages/contracts/src/learning-model.ts)
   - Pedagogical chapters, concept beats, walkthrough narratives, and anticipated developer questions.
5. **`SceneGraph` (v1.0)**: [`packages/contracts/src/scene-graph.ts`](file:///c:/Users/aseem/OneDrive/Dokumen/WATCHWARE/packages/contracts/src/scene-graph.ts)
   - Visual nodes, layout keyframes, code highlight ranges, and audio sync cues.
6. **`SessionModel` (v1.0)**: [`packages/contracts/src/session-model.ts`](file:///c:/Users/aseem/OneDrive/Dokumen/WATCHWARE/packages/contracts/src/session-model.ts)
   - Runtime player playback state.
7. **`JobCheckpoint`**: [`packages/contracts/src/job-checkpoint.ts`](file:///c:/Users/aseem/OneDrive/Dokumen/WATCHWARE/packages/contracts/src/job-checkpoint.ts)
   - Checkpoint state tracking completed stages and artifact URIs.

---

## Contract Evolution Policy
- All IR data structures must be versioned.
- Breaking changes require creating a new schema version (e.g., `SoftwareModelV2Schema`).
- Forward and backward compatibility must be maintained across pipeline stage releases.
