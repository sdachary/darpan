---
project: darpan
type: 
status: active
priority: medium
tags: [project/darpan]
---

# Darpan API Documentation

## Base URL
`https://darpan-worker.sdachary-582.workers.dev` — but production calls are **same-origin**: the Pages Function `functions/[[path]].js` proxies `/auth/v2/*` and `/api/v1/*` to that worker, so the browser never makes a cross-site request and the session cookie stays first-party (darpan#51). Set `VITE_API_ORIGIN` only for local development.

All API routes are served under `/api/v1`. An OpenAPI spec is at `GET /api/v1/openapi.json` and a Swagger UI at `GET /api/docs`.

## Authentication

One channel: **Better-Auth session**. Calls to `/auth/v2/*` (sign-in/email, sign-up/email, request-password-reset, reset-password, session, verify, sign-out) are proxied to the shared Better-Auth backend. The worker validates the `better-auth.session_token` cookie and enforces app isolation (`user.app === 'darpan'`). Password reset links are emailed by Better-Auth; no link is ever returned in a response.

## CSRF and bots

- State-changing requests (`POST`/`PUT`/`PATCH`/`DELETE`) from a browser must carry `Origin: <APP_URL>`; anything else gets `403`. Requests without an `Origin` header (curl, server-to-server) are allowed through — they carry no ambient cookie authority.
- `/auth/v2/sign-in/email`, `/auth/v2/sign-up/email` and `/auth/v2/request-password-reset` accept a hidden `website` field. A filled value is treated as a bot: the request is dropped and answered with a fake success payload.

## Rate Limits
- All endpoints: **100 requests / minute per IP** (`RATE_LIMIT_EXCEEDED`). Better-Auth applies its own stricter limits on the auth routes it serves.

## Public Endpoints

### 1. Health Check
`GET /api/v1/health`
Returns `{ "data": { "status": "ok" } }`.

### 2. DPO Information
`GET /api/v1/privacy/dpo`
Public contact info for the Data Protection Officer (DPDP Act 2023).

## Protected Endpoints (authentication required)

### Profiles
`GET /api/v1/profiles?page=1&limit=20`
Paginated list of the user's social media profiles. Returns `{ data, pagination: { page, limit, total, hasMore } }`.

`POST /api/v1/profiles`
**Body:**
```json
{ "platform": "Instagram", "handle": "username", "profile_url": "...", "followers": 1500, "engagement_rate": 4.5 }
```
Returns `{ data: { id } }` (`201`).

### Audits
`GET /api/v1/audits/:profileId`
Latest audit for a profile.

`POST /api/v1/audits`
**Body:** `{ "profileId": 1, "data": { } }`
Saves an audit and links it as the profile's `last_analysis_id`.

### AI Analysis
`POST /api/v1/ai/analyze`
Invokes Gemini. Accepts legacy `{ prompt, systemInstruction }` or frontend `{ platform, handle, stats }`. Returns the structured audit JSON.

### Consent Management (DPDP)
`POST /api/v1/consent` — **Body:** `{ "feature": "...", "granted": true }`
`GET /api/v1/consent` — lists the user's consent records (`feature`, `granted`, `granted_at`, `revoked_at`).

### Account
`POST /api/v1/account/export` — full JSON export (user, profiles, audits, consents).
`POST /api/v1/account/delete` — starts a 30-day deletion cooling period; `409` if one is already pending.
`POST /api/v1/account/delete/cancel` — cancels a pending deletion.
`GET /api/v1/account/delete/status` — active deletion request plus scheduled purge date.

### Scheduled Scans
`GET /api/v1/scheduled-scans` — list scans (with profile handle/platform).
`POST /api/v1/scheduled-scans` — **Body:** `{ "profileId": 1, "frequency": "daily" | "weekly" | "monthly" }`.
`DELETE /api/v1/scheduled-scans/:id`.

### Payments
`POST /api/v1/create-checkout-session`
Stripe Checkout session. **Body:** `{ "priceId": "price_..." }`. Returns `{ data: { url } }`.

## Error Codes

| Code | HTTP | Description |
|------|------|-------------|
| `VALIDATION_ERROR` | 400 | Request input failed Zod schema validation. |
| `BAD_REQUEST` | 400 | Malformed request or missing required parameters. |
| `AUTH_ERROR` | 400 | OAuth token exchange or user-profile fetch failed. |
| `UNAUTHORIZED` | 401 | Missing/invalid Bearer token or session. |
| `FORBIDDEN` | 403 | Cross-app access denied (`user.app !== 'darpan'`) or origin blocked. |
| `NOT_FOUND` | 404 | The requested resource does not exist. |
| `CONFLICT` | 409 | Resource already exists (e.g., email registered, deletion pending). |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests — try again in 15 minutes. |
| `INTERNAL_ERROR` | 500 | An unexpected server error occurred. |
| `CONFIG_ERROR` | 500 | Server-side configuration is missing (e.g., API keys). |
| `PAYMENT_ERROR` | 500 | Stripe payment session creation failed. |
| `AI_SERVICE_ERROR` | 502 | The upstream AI service (Gemini) returned an error. |
| `BAD_GATEWAY` | 502 | The Better-Auth upstream is unreachable / auth server error. |