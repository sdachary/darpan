---
project: darpan
type: 
status: active
priority: medium
tags: [project/darpan]
---

# Darpan API Documentation

## Base URL
`https://darpan-worker.sdachary-582.workers.dev` (configured as `VITE_API_URL` in `.env.example`)

All API routes are served under `/api/v1`. An OpenAPI spec is at `GET /api/v1/openapi.json` and a Swagger UI at `GET /api/docs`.

## Authentication

Two channels are supported:

1. **Better-Auth session (primary, used by the frontend)** — calls to `/auth/v2/*` (sign-in/email, sign-up/email, session, verify, sign-out) are proxied to the shared Better-Auth backend. The worker validates the `better-auth.session_token` cookie and enforces app isolation (`user.app === 'darpan'`).
2. **Legacy token** — `/api/v1/*` endpoints also accept `Authorization: Bearer <jwt>` or the `darpan_token` cookie, issued by `/api/v1/auth/login` / `/api/v1/auth/register` (JWT, HS256, 24h expiry).

## Rate Limits
- Auth endpoints: **5 requests / 15 minutes per IP** (`RATE_LIMIT_EXCEEDED`).
- All other endpoints: **100 requests / minute per IP**.

## Public Endpoints

### 1. Health Check
`GET /api/v1/health`
Returns `{ "data": { "status": "ok" } }`.

### 2. Google OAuth URL
`GET /api/v1/auth/google/url`
Returns the Google OAuth consent URL (`{ data: { url } }`). Requires `GOOGLE_CLIENT_ID`.

### 3. Google OAuth Callback
`GET /api/v1/auth/google/callback?code=...`
Exchanges the code, creates/links the user, sets the `darpan_token` cookie, and redirects to `<APP_URL>/login?token=...`.

### 4. Login
`POST /api/v1/auth/login`
**Rate limited:** 5 attempts per 15 mins.
**Body:**
```json
{ "email": "user@example.com", "password": "Password123!" }
```
Password rules: ≥ 12 chars, upper + lower + digit + special (`!@#$%^&*`). Sets an HttpOnly `darpan_token` cookie; returns `{ data: { token, user } }`.

### 5. Register
`POST /api/v1/auth/register`
Same body as login; returns `201` on success, `409` if the email is already registered.

### 6. Forgot Password
`POST /api/v1/auth/forgot-password`
**Body:** `{ "email": "..." }`
Returns a generated `resetLink` (tokenized link).

### 7. Reset Password
`POST /api/v1/auth/reset-password`
**Body:** `{ "token": "...", "password": "..." }`
Token is validated (15 min expiry); password follows the same rules as above.

### 8. DPO Information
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