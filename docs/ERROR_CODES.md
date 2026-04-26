---
project: social-blueprint-ai
type: 
status: active
priority: medium
tags: [project/social-blueprint-ai]
---

# Social Blueprint AI Error Codes

| Code | HTTP Status | Description |
|------|------------|-------------|
| `VALIDATION_ERROR` | 400 | The request input failed Zod schema validation. |
| `BAD_REQUEST` | 400 | The request is malformed or missing required parameters. |
| `UNAUTHORIZED` | 401 | Missing or invalid Bearer token. |
| `FORBIDDEN` | 403 | You do not have permission to access this resource or origin. |
| `NOT_FOUND` | 404 | The requested resource does not exist. |
| `CONFLICT` | 409 | Resource already exists (e.g., email already registered). |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests. Try again in 15 minutes. |
| `INTERNAL_ERROR` | 500 | An unexpected server error occurred. |
| `CONFIG_ERROR` | 500 | Server-side configuration is missing (e.g., API keys). |
| `AI_SERVICE_ERROR` | 502 | The upstream AI service (Gemini) returned an error. |
| `PAYMENT_ERROR` | 500 | Stripe payment session creation failed. |
