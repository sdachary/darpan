# Architecture — Darpan

## Components
- **Frontend** — React + TypeScript (Vite) SPA in `src/`, deployed to Cloudflare Pages.
- **API Worker** — Hono app in `worker/` (script `darpan-worker`). Exposes `/api/v1/*` (the `v1` sub-app), `/api/docs` + `/api/v1/openapi.json` (Swagger UI / spec), and `/auth/v2/*`.
- **Auth** — `/auth/v2/*` is proxied to a shared Better-Auth backend (`BETTER_AUTH_URL`); the worker enforces app isolation (`user.app === 'darpan'`). Legacy email/password + Google OAuth remain under `/api/v1/auth/*` (JWT via `jose`, bcrypt hashing).
- **Data** — Cloudflare D1 (`DB` binding): `users`, `profiles`, `audits`, `consent_records`, `deletion_requests`, `scheduled_scans`.
- **Rate limiting** — Cloudflare KV (`KV` binding): 100 req/min/IP general, 5 req/15 min/IP on auth.
- **AI** — Gemini (`gemini-2.0-flash`) via `POST /api/v1/ai/analyze` and the scheduled scanner.

## Data Flow
Browser → Vite SPA → CF Worker (`/api/v1/*`) → D1 queries → Gemini / Better-Auth / KV → Response

## Background Job
Cron trigger (`0 6 * * *`) runs the `scheduled` handler: fires due scheduled scans and permanently deletes accounts that have passed their 30-day DPDP deletion cooling period.

## Compliance (DPDP Act 2023)
Consent records (`consent_records`), data export (`POST /api/v1/account/export`), and erasure via a 30-day cooling period (`deletion_requests`) are all enforced server-side.

## Integration Points
- Cloudflare Workers (API) + D1 (database) + KV (rate limits)
- Shared Better-Auth backend for sessions
- Google (OAuth + Gemini) and Stripe (checkout)

## Deploy
Frontend: Cloudflare Pages (`dist`). Worker: `wrangler deploy` from `worker/`. Both are automated by `.github/workflows/deploy.yml` on push to `main`. See [docs/GUIDE.md](docs/GUIDE.md).