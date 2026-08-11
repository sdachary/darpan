# Darpan

> AI-powered social media audit, content strategist, and brand kit generator.

## Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js (Vite) + Cloudflare Workers |
| Framework | React + TypeScript (Vite) |
| Database | Cloudflare D1 |
| Deploy | Cloudflare Pages + Workers |

## Quick Start

```bash
cp .env.example .env
npm install
npm run dev    # frontend
npm run dev:cf # worker + D1
```

## Commands

| Command | Action |
|---------|--------|
| `npm test` | Run tests (vitest) |
| `npm run build` | Build for production |
| `npm run lint` | Check code style |
| `npm run dev` | Start dev server |

## Env Vars

See `.env.example` for all required variables.

## License

This project is licensed under the Apache License 2.0 — see the [LICENSE](LICENSE) file for details.
