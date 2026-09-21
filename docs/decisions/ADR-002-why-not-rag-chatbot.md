# ADR-002: Why Watchware is Built Around Intermediate Representations (IRs) Instead of RAG Chatbots

## Status
Accepted

## Context
A common approach when building AI systems over software repositories is the **RAG Chatbot Pattern**:
`Repository Files -> Chunks -> Embeddings -> Vector DB -> User Prompt -> RAG Retrieval -> LLM Chatbot Response`

While this pattern works for casual conversational search, it is fundamentally unsuitable for compiling a deep, structured understanding of a complex software system.

## Problem Statement: Why RAG Chatbots Fail for Software Understanding

1. **Lack of Structural Grounding**: Chunks embedded in a vector database lose AST hierarchy, call graphs, module boundaries, type contracts, and database schema relationships. Vector similarity returns textually similar chunks, not execution dependencies.
2. **Hallucination of Structural Facts**: When asked about function callers, file locations, or line numbers, RAG chatbots frequently hallucinate non-existent files or wrong line numbers because LLMs are non-deterministic text generators.
3. **No Pedagogical Ordering**: Chatbots are reactive. They wait for user questions. A developer joining a new codebase doesn't know what questions to ask. The system must proactively teach the software structure in a logical, step-by-step progression.
4. **Unresumable & Non-Deterministic**: Chat responses cannot be compiled, checkpointed, audited, or deterministically rendered as interactive visual sessions.
5. **No Visual Execution Runtime**: A chat response is text in a sidebar. It cannot drive a synchronized visual timeline with interactive canvas highlights and code inspection.

## Decision: The Multi-Stage Intermediate Representation (IR) Compiler Model

Instead of an unstructured RAG chatbot, Watchware implements a **software-to-understanding compiler**:

`Repository -> Evidence -> SoftwareModel -> BehaviorModel -> LearningModel -> SceneGraph -> SessionModel`

### Why This Architecture Wins:

1. **Source Code is Ground Truth**: Structural facts (files, AST symbols, imports, exports, call graphs) originate from 100% deterministic static parsers (Tree-sitter). The LLM is never permitted to invent code facts.
2. **Strict Provenance**: Every entity points to an `EvidenceRef` with snapshot hash, file path, line range, and confidence level (`VERIFIED`, `OBSERVED`, `INFERRED`, `SPECULATIVE`, `UNKNOWN`).
3. **Proactive Pedagogical Learning**: The `LearningModel` organizes the repository into ordered Chapters, Concepts, Walkthroughs, and Anticipated Questions.
4. **Resumable Async Pipeline**: Every IR stage is validated via Zod schemas and saved as a persistent checkpoint. Failures resume without re-running expensive parser or LLM calls.
5. **Deterministic Interactive Rendering**: The `SceneGraph` compiles visual canvas keyframes executed by a client player runtime.

## Consequences
- Requires upfront engineering of explicit Zod schemas and static parser wrappers.
- Completely prevents structural hallucinations in the UI.
- Enables reproducible, inspectable visual walkthroughs that developers can watch and explore asynchronously.
