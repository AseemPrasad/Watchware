# Watchware - Coding Agent Operating Rules

This document outlines the mandatory operational standards and architectural principles for all AI coding agents working on the Watchware codebase.

## Architectural Principles

1. **Source Code is Source of Truth**
   - Facts (files, symbols, imports, exports, call graphs, endpoints, database schemas) must originate from deterministic static analysis or runtime observation.
   - LLMs must NEVER invent code structural facts.

2. **Maintain Separate Intermediate Representations**
   - Do NOT create a single unstructured AI output object.
   - Respect and maintain distinct intermediate representations:
     `Repository` -> `Evidence` -> `SoftwareModel` -> `BehaviorModel` -> `LearningModel` -> `SceneGraph` -> `SessionModel`.
   - Every IR must be explicitly versioned and validated via Zod schemas in `@watchware/contracts`.

3. **Mandatory Evidence Attribution**
   - Every claim must reference specific evidence: Repository Snapshot -> File -> Line Range / AST Location -> Extracted Observation.

4. **Explicit Confidence Rating**
   - Classify all assertions as `VERIFIED`, `OBSERVED`, `INFERRED`, `SPECULATIVE`, or `UNKNOWN`.
   - Never represent inferred or speculative statements as verified facts in the UI.

5. **LLMs as Constrained Semantic Components**
   - LLMs are strictly used for domain interpretation, narrative generation, synthesis, and pedagogical structuring.
   - All LLM outputs must use structured output validation (Zod schemas).

6. **Asynchronous & Resumable Execution**
   - The analysis pipeline must be asynchronous and checkpointed per stage.
   - If a stage fails, execution resumes from the last validated checkpoint.

7. **Deterministic Interactive Rendering**
   - Experiences compile into a timeline-driven `SceneGraph` executed by a client renderer.
   - "Video" is never generated directly as an unstructured MP4 from an LLM.

8. **Security & Sandbox Isolation**
   - Untrusted repository content must be sanitized and handled securely.
   - Prompt injection defenses must be present around all untrusted repository content.

## Operating Workflow for Agents

- **Read Docs First**: Before working on any task, review `AGENTS.md`, `docs/STATUS.md`, and relevant ADRs in `docs/decisions/`.
- **Contract First**: Any change to pipeline data shapes must be updated in `packages/contracts` first.
- **Run Verification**: Execute `pnpm run build`, `pnpm run test`, and `pnpm run check` before marking any task as complete.
- **Update Status**: Keep `docs/STATUS.md` updated as features move from planned to implemented.
