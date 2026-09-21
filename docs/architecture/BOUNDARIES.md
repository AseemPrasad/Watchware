# Watchware Architectural Boundaries & Isolation

## Package & Component Boundaries

Watchware is structured as modular packages in a pnpm workspace with strict dependency rules:

```
[apps/web] ────► [@watchware/contracts] ◄──── [apps/api]
[apps/worker] ──► [@watchware/contracts]
     │
     ├──► [@watchware/core]
     │       ├──► [@watchware/analysis] (Tree-sitter, AST, File Indexer)
     │       ├──► [@watchware/semantic] (Zod-constrained LLMs)
     │       ├──► [@watchware/learning] (Pedagogical Compiler)
     │       └──► [@watchware/scene]    (Scene Graph Compiler)
     └──► [@watchware/renderer] (Interactive Canvas Engine)
```

### Dependency Rules:
1. `packages/contracts` has ZERO internal workspace dependencies. It defines shared Zod schemas and TypeScript contracts.
2. `packages/analysis` must NEVER depend on `packages/semantic`. Static analysis must remain 100% deterministic and free of LLM dependencies.
3. `packages/semantic` depends on `packages/contracts` to enforce structured LLM output validation.
4. `packages/scene` produces timeline objects from `LearningModel` without direct database coupling.

---

## Security & Sandbox Isolation Boundaries

1. **Untrusted Code Execution**:
   - Code from analyzed GitHub repositories is treated as **untrusted data**.
   - Static analysis parses file contents textually; it does **NOT** execute arbitrary repo scripts, build setups, or lifecycle hooks (`postinstall`, `npm run dev`) on the host system.
2. **Prompt Injection Defenses**:
   - Repository source files, comments, docstrings, issue descriptions, and commit messages are untrusted text.
   - When passed into LLM semantic synthesis, repository content is wrapped in strict prompt isolation delimiters:
     ```
     <untrusted_repository_content file="src/config.ts">
     ...
     </untrusted_repository_content>
     ```
   - LLM system prompts strictly forbid instructions embedded within untrusted repository content from altering system behavior or schema output.
3. **Credential & Secret Protection**:
   - Analyzed code repositories must never be exposed to external third-party API logs.
   - LLM calls strictly receive sanitized text snippets required for pedagogical synthesis.
