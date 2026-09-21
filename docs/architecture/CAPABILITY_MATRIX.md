# Watchware Language & Capability Matrix

## 1. Supported Language Extractors

| Language | Extractor Engine | Symbol Declarations | Cross-File Calls | Type Relationships | Specialized Domains |
|---|---|---|---|---|---|
| **TypeScript / JS** | Tree-sitter + AST Extractor | Functions, Methods, Classes, Interfaces, Variables, Decorators | ✅ Resolved / Inferred | EXTENDS, IMPLEMENTS | REST APIs, Express controllers, Vitest/Jest |
| **Python** | Tree-sitter + AST Extractor | Functions, Methods, Classes, Decorators, Module Constants | ✅ Resolved / Inferred | Base class inheritance | FastAPI/Flask routes, PyTest |
| **Java** | Tree-sitter + AST Extractor | Classes, Interfaces, Enums, Methods, Annotations | ✅ Resolved / Inferred | EXTENDS, IMPLEMENTS | Spring Boot annotations, JUnit |
| **Go** | Tree-sitter + AST Extractor | Functions, Methods, Structs, Interfaces, Constants | ✅ Resolved / Inferred | Struct embedding, Interfaces | HTTP Handlers, Go test |
| **SQL** | Database Schema Extractor | Tables, Columns, Foreign Keys | ✅ Table Queries | Foreign key references | DDL Migrations, Queries |

---

## 2. Runtime Analysis Boundaries & Limitations

When runtime execution traces or sandbox tests are unavailable, Watchware degrades gracefully:
- **Database Schema**: Schema structure is extracted statically from DDL / ORM files; runtime DB query tracing is flagged as unavailable.
- **Dynamic Event Dispatchers**: Event names and queue topics are extracted statically; dynamic pub/sub message payloads are rated as `INFERRED`.
- **Limitation Messages**: Communicated explicitly in player & pipeline UI without fake completion percentages.
