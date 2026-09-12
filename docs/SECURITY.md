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
- Authentication via the shared Better-Auth backend (`/auth/v2/*`, cookie sessions) or legacy JWTs (HS256 via `jose`) with bcrypt password hashing
- Cross-app session access blocked — a session must be registered for `darpan` (`user.app === 'darpan'`)
- Data isolation enforced by `user_id` scoping in every D1 query
- Rate limiting on auth (5 req/15 min) and all other endpoints (100 req/min) via Cloudflare KV
- Input validation with Zod on all request bodies; `X-Powered-By` header stripped
- Secrets injected as Cloudflare secrets/vars — never committed; gitleaks runs in CI
- No hardcoded secrets in client-side code

## Bug Bounty
We do not currently offer a bug bounty program.