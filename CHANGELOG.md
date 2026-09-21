# Changelog

All notable changes to Watchware are documented in this file.

## [1.0.0-RC1] - 2026-09-22

### Added
- **Adversarial Security Suite**: Added multi-vector security verification (`tests/adversarial-security.test.ts`) covering prompt injection, secret redaction, SVG script escaping, and path traversal sandbox defenses.
- **Full Release Documentation Suite**: Completed `README.md`, `SECURITY_THREAT_MODEL.md`, `API_REFERENCE.md`, `CAPABILITY_MATRIX.md`, `DEVELOPMENT_GUIDE.md`, and `TROUBLESHOOTING.md`.
- **Golden Fixtures & Corpus**: Added synthetic repository fixture corpus with 14 archetypes.
- **Durable Resumability Engine**: 13-stage pipeline checkpointing with resume-on-retry.
- **LLM Audit & Budgeting**: `SemanticBudgetManager` enforcing content-hash caching and token limits.
- **Production Container Artifacts**: Production Dockerfiles for API, Worker, and Web player services.
