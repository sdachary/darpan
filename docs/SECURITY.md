# Security Policy — Darpan

## Supported Versions
Only the latest deployed version of Darpan receives security updates.

## Reporting a Vulnerability
We take security seriously. If you discover a security vulnerability, please report it privately:

**Email:** dpo@darpan.app

**Do not** file a public GitHub issue or discuss the vulnerability in public forums.

### What to include:
- Description of the vulnerability
- Steps to reproduce
- Affected versions
- Any potential impact

### Response timeline:
- **24 hours:** Acknowledgment of receipt
- **7 days:** Initial assessment and remediation plan
- **30 days:** Fix deployed (or rationale for extended timeline)

## Security Practices
- All traffic served over TLS via Cloudflare (edge negotiates up to TLS 1.3), CORS restricted to `APP_URL`
- Authentication via the shared Better-Auth backend only (`/auth/v2/*`, cookie sessions); passwords are hashed by Better-Auth, and password-reset tokens are single-use and emailed — never returned in a response
- CSRF: session cookies are `SameSite=None` (the SPA and the worker are different sites), so every state-changing request is checked against `Origin === APP_URL` and rejected with `403` otherwise (Better-Auth additionally validates `trustedOrigins`)
- Bot protection: hidden `website` honeypot on sign-in, sign-up and password-reset; a filled field is dropped and answered with a fake success payload
- Cross-app session access blocked — a session must be registered for `darpan` (`user.app === 'darpan'`)
- Data isolation enforced by `user_id` scoping in every D1 query
- Rate limiting (100 req/min per IP) via Cloudflare KV, plus Better-Auth's own auth-route limits
- Input validation with Zod on all request bodies; `X-Powered-By` header stripped
- Secrets injected as Cloudflare secrets/vars — never committed; gitleaks runs in CI
- No hardcoded secrets in client-side code

## Known limitations
- `BETTER_AUTH_URL` is still plain HTTP (`http://acharylab.140.245.227.176.nip.io`): the host serves no TLS listener yet. Blocked on the `vayalabs.in` migration, which will terminate TLS and make `https://api.vayalabs.in` the auth origin. Until then, auth traffic leaves Cloudflare's edge over cleartext for the last hop.

## Bug Bounty
We do not currently offer a bug bounty program.