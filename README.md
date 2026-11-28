# Darpan

> AI-powered social media audit, content strategist, and brand kit generator.

## Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js (Vite) + Cloudflare Workers |
| Framework | React + TypeScript (Vite) |
| API | Hono (Cloudflare Worker, `worker/`) |
| Database | Cloudflare D1 (rate limiting via KV) |
| Auth | Shared Better-Auth backend (proxied via `/auth/v2/*`) |
| Deploy | Cloudflare Pages + Workers |

## Quick Start

```bash
cp .env.example .env
npm install
npm run dev               # frontend (Vite)
cd worker && npm run dev  # API worker + D1 locally (wrangler dev)
```

The frontend talks to the API **same-origin**: `functions/[[path]].js` proxies `/auth/v2/*` and `/api/v1/*` to the worker, so the session cookie is first-party on `darpan.vayalabs.in` (darpan#51). For local development set `VITE_API_ORIGIN=http://localhost:8787` in `.env`.

## Commands

| Command | Action |
|---------|--------|
| `npm test` | Run tests (vitest) |
| `npm run build` | Build for production |
| `npm run lint` | Check code style |
| `npm run typecheck` | Type-check with tsc |
| `npm run dev` | Start dev server |

Worker scripts (run from `worker/`): `npm run dev`, `npm run deploy`, `npm run db:migrate`.

## Documentation

- [docs/API.md](docs/API.md) — API reference + error codes
- [docs/GUIDE.md](docs/GUIDE.md) — deployment, backups, operations
- [docs/USER_GUIDE.md](docs/USER_GUIDE.md) — end-user guide
- [docs/SECURITY.md](docs/SECURITY.md) — security policy
- [docs/PRIVACY_POLICY.md](docs/PRIVACY_POLICY.md), [docs/TERMS_OF_SERVICE.md](docs/TERMS_OF_SERVICE.md), [docs/PRICING.md](docs/PRICING.md) — legal and product docs

## Env Vars

See `.env.example` for all required variables.

## License

This project is licensed under the Apache License 2.0 — see the [LICENSE](LICENSE) file for details.