# Watchware

> Asynchronous Software-to-Understanding Compiler

Watchware is an engineering platform that ingests a software repository, reconstructs its structure and behavior from empirical evidence, transforms that understanding into a pedagogically ordered learning model, and compiles it into deterministic interactive visual sessions.

---

## Architecture Overview

```
[Repository] ──► [Evidence] ──► [Software Model] ──► [Behavior Model] ──► [Learning Model] ──► [Scene Graph] ──► [Interactive Session]
```

Watchware is **not** a chatbot, documentation generator, or ordinary AI RAG wrapper. It enforces:

1. **Source Code is Source of Truth**: Facts (files, symbols, AST nodes, imports/exports, call graphs) originate exclusively from deterministic static analysis. LLMs never invent code facts.
2. **Explicit Intermediate Representations**: Modular, versioned IR schemas validated by Zod in `@watchware/contracts`.
3. **Mandatory Evidence Attribution**: Every entity links to an `EvidenceRef` with snapshot hash, file path, line numbers, and confidence level (`VERIFIED`, `OBSERVED`, `INFERRED`, `SPECULATIVE`, `UNKNOWN`).
4. **Asynchronous & Resumable Pipeline**: Heavy pipeline stages run in background BullMQ queues with persistent stage checkpoints.
5. **Deterministic Interactive Rendering**: Experiences compile into visual scene graphs executed by an interactive client renderer.

---

## Monorepo Layout

```
packages/
  contracts/   # Zod schemas & TypeScript types for all IRs
  analysis/    # File indexer & Tree-sitter static parsers
  core/        # Stage runner & checkpoint manager
  semantic/    # Constrained LLM synthesizers & prompt injection defenses
  learning/    # Pedagogical model compiler
  scene/       # Scene graph layout compiler
  renderer/    # Interactive canvas visual runtime

docs/
  architecture/ # System specs (ARCHITECTURE.md, DATA_FLOW.md, BOUNDARIES.md)
  decisions/    # Architectural Decision Records (ADR-001, ADR-002)
  contracts/    # IR schema documentation
  STATUS.md     # Current system implementation status
AGENTS.md       # Mandatory coding agent rules
```

---

## Getting Started

### Prerequisites
- Node.js >= 20.0.0
- pnpm >= 10.0.0

### Build & Test
```bash
# Install workspace dependencies
pnpm install

# Build all TypeScript workspace packages
pnpm run build

# Run unit & contract test suite
pnpm test
```

---

## License
Private / Proprietary - Watchware Engineering Core.
