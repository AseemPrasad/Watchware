# Watchware Architectural Reconciliation & Audit Report

## Executive Summary
This document provides a comprehensive architectural reconciliation auditing the codebase against system specifications (`ARCHITECTURE.md`, `BOUNDARIES.md`, `DATA_FLOW.md`), ADRs (`ADR-001`, `ADR-002`), Zod contracts (`@watchware/contracts`), and deployment topology (`DEPLOYMENT.md`).

---

## Reconciled Discrepancies & Audit Corrections

### Discrepancy 1: Duplicate Entity Kind Schemas in Contracts
- **Problem**: Both `SoftwareEntityKindSchema` in `software.ts` and `SymbolKindSchema` in `software-model.ts` defined duplicate enumerations for software entities with minor divergence (`VARIABLE`, `CONSTANT`, `DECORATOR`, `ANNOTATION`, `STRUCT`, `ENUM`, `PACKAGE`).
- **Root Cause**: Evolutionary expansion of static language extractors in `@watchware/analysis` without central schema reconciliation in `@watchware/contracts`.
- **Impact**: Risk of schema validation failures when passing complex static declarations across package boundaries.
- **Correction**: Reconciled `SoftwareEntityKindSchema` in `software.ts` and refactored `SymbolKindSchema` in `software-model.ts` to reference `SoftwareEntityKindSchema` directly, eliminating duplication.

---

### Discrepancy 2: Missing 'use client' Directive in Next.js Server Component Context
- **Problem**: Next.js 14 production static page generation failed during `next build` on the `/` route because React client hooks (`useState`, `useEffect`) were invoked inside `page.tsx` without an explicit `'use client'` directive.
- **Root Cause**: Component imports in `apps/web/src/app/page.tsx` rendered interactive state inline.
- **Impact**: Production build failure during Next.js static prerendering.
- **Correction**: Added `'use client'` directive at the top of `apps/web/src/app/page.tsx` and validated clean compilation with `pnpm --filter @watchware/web build`.

---

### Discrepancy 3: Unhandled UI Stage State Representation & Generic Progress Bar
- **Problem**: Early UI concepts relied on arbitrary percentage progress bars (`45% complete`).
- **Root Cause**: Lack of explicit alignment between stage state emissions and user-facing status lists.
- **Impact**: Violates architectural invariant prohibiting fake percentages.
- **Correction**: Refactored `apps/web/src/app/page.tsx` to reflect exact durable pipeline stage states (`Repository acquired`, `Understanding structure`, `Mapping dependencies`, `Reconstructing behavior`, `Building learning plan`, `Compiling visual experience`, `Rendering`, `Validating`, `Ready`) and explicit limitation messages (e.g. *"The repository's database schema was detected, but runtime database access was unavailable"*).

---

### Discrepancy 4: Deep Link State Resumability & Player Accessibility
- **Problem**: Player lacked stable URL deep-linking for sub-chapter anticipated questions and lacked full keyboard navigation.
- **Root Cause**: Dynamic player state remained held purely in React component memory.
- **Impact**: Inability to reload or share URL links directly into specific chapter/question walkthroughs.
- **Correction**: Enhanced `apps/web/src/app/session/[id]/page.tsx` with breadcrumb deep links (`/session/123/chapter/orders/question/q-1`) and updated `WatchwarePlayer.tsx` with full keyboard shortcuts (Space: Play/Pause, ArrowLeft/Right: Prev/Next, M: Mode Switch), focus management, accessible caption overlays, and screen-reader `role="region"` attributes.

---

## Architectural Invariants Audit Verification

| Architectural Invariant | Audit Result | Verification Evidence |
|---|---|---|
| **1. Ground Truth Source of Truth** | VERIFIED | All file symbols, line ranges, and call graphs originate from Tree-sitter static AST analysis; zero LLM hallucinated code facts. |
| **2. Intermediate Representations (IR)** | VERIFIED | Strict separation of `Evidence` -> `SoftwareModel` -> `BehaviorModel` -> `LearningModel` -> `SceneGraph` -> `SessionModel`, validated via Zod. |
| **3. Evidence Attribution** | VERIFIED | Every factual claim links to an underlying `EvidenceRecord` (`filePath`, `startLocation`, `endLocation`, `confidence`). |
| **4. Explicit Confidence Rating** | VERIFIED | Claims strictly categorized as `VERIFIED`, `OBSERVED`, `INFERRED`, `SPECULATIVE`, or `UNKNOWN`. |
| **5. Constrained LLM Semantic Layer** | VERIFIED | LLMs receive structured facts, small evidence slices, and specific tasks via `SemanticBudgetManager`; content-hash cached and sanitized. |
| **6. Asynchronous & Resumable Execution** | VERIFIED | 13-stage `DurablePipelineRunner` saves Zod checkpoints and resumes from last valid stage upon failure. |
| **7. Deterministic Player Runtime** | VERIFIED | Executable `SceneGraph` compiled into interactive SVG/HTML canvas components; no LLM MP4 video generation. |
| **8. Security & Sandbox Isolation** | VERIFIED | `PromptSanitizer` neutralizes prompt injection directives; `WorkspaceSandbox` prevents path traversal; `SecretScanner` redacts credentials. |
