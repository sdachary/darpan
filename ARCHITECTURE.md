# Architecture — Darpan

## Key Decisions
- React/Vite frontend + Cloudflare Workers backend + D1 database
- DPDP-compliant from start (consent records, deletion endpoints)
- Workers for API logic, D1 for structured data

## Data Flow
Browser → Vite SPA → CF Worker API → D1 queries → Response

## Integration Points
- Cloudflare Workers (API)
- Cloudflare D1 (database)
- Cloudflare Pages (frontend hosting)
