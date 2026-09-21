# Watchware Developer Setup & Contribution Guide

## 1. Prerequisites

- **Node.js**: `>= 20.0.0`
- **pnpm**: `>= 10.0.0`
- **Docker & Docker Compose**: (Optional, for running local PostgreSQL & Redis)

---

## 2. Local Environment Reproduction

```bash
# 1. Clone repository
git clone https://github.com/watchware/watchware.git
cd watchware

# 2. Copy environment file template
cp .env.example .env

# 3. Install workspace dependencies
pnpm install

# 4. Start local Postgres & Redis infrastructure
docker compose up -d postgres redis minio

# 5. Run database migrations on fresh DB
pnpm --filter @watchware/db run migrate

# 6. Build workspace packages
pnpm run build

# 7. Execute complete test suite
pnpm run test
```

---

## 3. Local Development Workflows

- **Run Dev API**: `pnpm --filter @watchware/api run dev`
- **Run Dev Worker**: `pnpm --filter @watchware/worker run dev`
- **Run Web Player App**: `pnpm --filter @watchware/web run dev`
- **Typecheck Workspace**: `pnpm run typecheck`
