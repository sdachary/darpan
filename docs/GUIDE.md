---
project: darpan
type: 
status: active
priority: medium
tags: [project/darpan]
---

# Deployment & Operations Guide

Deploying and operating Darpan: Cloudflare Pages for the frontend, a Cloudflare Worker (`darpan-worker`) for the API, and Cloudflare D1 + KV for data.

## Architecture

```mermaid
graph TD
    Browser[Browser / React App] -->|/api/* + /auth/v2/*| Worker[Cloudflare Worker / Hono]
    Worker -->|SQL| D1[(Cloudflare D1)]
    Worker -->|ratelimit| KV[(Cloudflare KV)]
    Worker -->|/auth/v2 proxy| BA[Shared Better-Auth backend]
    Worker -->|AI| Gemini[Gemini API]
```

## Components & Config

- **Frontend** — `src/`, built with Vite, deployed to Cloudflare Pages (`darpan`).
- **Worker** — `worker/` (Hono). Config lives in `worker/wrangler.toml`:
  - D1 binding `DB` → database `social-blueprint-db`
  - KV namespace binding `KV` (rate limiting)
  - Vars: `BETTER_AUTH_URL` (shared Better-Auth), `APP_URL`, `ENVIRONMENT`
  - Cron trigger: `0 6 * * *` (scheduled scans + DPDP deletion purge)

## Local Development

```bash
npm install                 # frontend deps
cd worker && npm install    # worker deps

npm run dev                 # frontend (Vite)
cd worker && npm run dev    # worker + local D1 (wrangler dev)
```

Set `VITE_API_ORIGIN` (see `.env.example`) to the local worker (`http://localhost:8787`). Leave it empty in production — the Pages Function proxy keeps the browser same-origin.

## Database Migrations

```bash
cd worker && npm run db:migrate     # executes worker/schema.sql
```

`schema.sql` creates: `users`, `profiles`, `audits`, `consent_records`, `deletion_requests`, `scheduled_scans`.

## Secrets & Variables

Runtime secrets (set per worker):

```bash
cd worker
wrangler secret put GEMINI_API_KEY       # Gemini — not set in production today (AI audits return CONFIG_ERROR)
wrangler secret put STRIPE_SECRET_KEY    # payments — not set in production today (checkout returns CONFIG_ERROR)
```

Nothing else is needed: authentication and reset emails run on the shared Better-Auth backend, which is where its own mail settings live.

`BETTER_AUTH_URL`, `APP_URL`, and `ENVIRONMENT` are `[vars]` in `worker/wrangler.toml` (no secret needed).

GitHub Actions secrets (see `.github/workflows/deploy.yml`):

| Secret | Used for |
|--------|----------|
| `CLOUDFLARE_API_TOKEN` | Worker + Pages deploys (wrangler-action, account scope) |
| `VITE_API_ORIGIN` | Baked into the frontend build (`npm run build`). Empty in production (same-origin via `functions/[[path]].js`); `http://localhost:8787` for local dev |

## Deploy

Push to `main` triggers `.github/workflows/deploy.yml`: `npm ci` → gitleaks → lint → typecheck → `npm test` → `npm run build` (no `VITE_API_ORIGIN` — same-origin) → `npm ci --prefix worker` → `wrangler deploy` (worker dir) → `wrangler pages deploy dist --project-name=darpan` (this also uploads `functions/[[path].js`). The worker is not typechecked in CI (`cd worker && npx tsc --noEmit` is a manual check).

Manual equivalents:

| Action | Command |
|--------|---------|
| Worker | `cd worker && npm run deploy` |
| Frontend | `npm run build` (leave `VITE_API_ORIGIN` empty for same-origin) then `wrangler pages deploy dist --project-name=darpan` |
| Migrations (remote) | `cd worker && wrangler d1 execute social-blueprint-db --file=./schema.sql --remote` |
| Secrets | `cd worker && wrangler secret put <NAME>` |

## Backups

Cloudflare D1 provides automatic backups:

```bash
npx wrangler d1 backup create social-blueprint-db   # on-demand
npx wrangler d1 backup list social-blueprint-db
npx wrangler d1 backup download social-blueprint-db <backup-id>
npx wrangler d1 backup restore social-blueprint-db <backup-id>
```

**RTO / RPO:** RTO < 30 minutes, RPO < 24 hours.

## Verifying a Deployment

1. Open the Pages URL (`https://darpan.vayalabs.in`).
2. Sign in with your email and password (Better-Auth).
3. Add a profile and run an AI audit to confirm end-to-end connectivity.
4. Check `GET /api/v1/health` on the worker returns `{ data: { status: "ok" } }`; Swagger UI lives at `/api/docs`.

## Troubleshooting

**CORS errors** — `APP_URL` (worker var) must match the frontend origin exactly (no trailing slash).

**401 / session errors on `/auth/v2/*`** — confirm `BETTER_AUTH_URL` reaches the shared Better-Auth backend and the worker origin is in its `trustedOrigins`.

**500 on `/api/v1/profiles`** — run the migrations; the `profiles` table may not exist yet.

**Gemini errors** — verify `GEMINI_API_KEY`: `cd worker && wrangler secret list`.

**`403 Cross-origin request rejected` on a POST** — the browser sent an `Origin` other than `APP_URL`. Expected for cross-site callers; `APP_URL` (worker var) must match the deployed frontend origin exactly.

**Password reset email never arrives** — Better-Auth sends it (`/opt/better-auth/auth.mjs` on `oradb`); check its logs for `Failed to send reset email`. The worker itself sends nothing.