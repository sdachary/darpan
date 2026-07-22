# Anti-Slop Report: Darpan

**Date:** 2026-07-21
**Scanner:** Merciless Mode
**Verdict:** **Heavy Slop Detected** — 16 distinct issues, several critical.

---

## Findings Ranked by Fix Effort

### 🔴 Critical (fix immediately)

| # | Issue | File(s) | Detail |
|---|-------|---------|--------|
| 1 | **Sentry DSN in plaintext** | `src/main.tsx:3` | Hardcoded DSN `https://758e2545...` visible in source. Commits leak credentials. Put in `import.meta.env.VITE_SENTRY_DSN`. |
| 2 | **Dead nav items, silent 404** | `src/components/Sidebar.tsx:23-25`, `src/App.tsx` | `/strategy`, `/grid`, `/brand-kit` have sidebar links but zero routes in `App.tsx`. Users click → redirect to `/` with no feedback. Remove or route them. |
| 3 | **Brand identity crisis** | `Landing.tsx:12`, `Sidebar.tsx:65`, `main.tsx`, `package.json:2` | Three names: "Social Media Manager AI" (hero, footer), "Social Manager AI" (sidebar), "Darpan" (repo name, `d1:init` script). `package.json` says `"react-example"`. Pick one name, use it everywhere. |

### 🟠 High (should fix this sprint)

| # | Issue | File(s) | Detail |
|---|-------|---------|--------|
| 4 | **Fake social proof** | `Landing.tsx:97-101`, `Pricing.tsx:119-129` | Hardcoded pravatar.cc avatars, fictional brands (INSTAFLOW, MARKETLY, CREATORHUB, BRANDWISE), fake "+500" user count. Either real numbers or remove. |
| 5 | **Query param mismatch** | `Reports.tsx:203` vs `Audit.tsx:46` | Reports navigates with `?profileId=`, Audit reads `?id=`. One never finds the other's data. |
| 6 | **Dead `localStorage` key** | `src/lib/auth.ts:17,35,45` | `isAuthenticated` written to localStorage but never read by anything. `isAuthenticated()` function (`auth.ts:49`) checks the token, not this flag. Entirely unused. |
| 7 | **Ghost CSS class** | `src/components/CookieConsent.tsx:42` | `animate-slide-up` referenced but never defined in `index.css` or Tailwind config. Class does nothing. |
| 8 | **CSS typo** | `Reports.tsx:143` | `border-bottom` instead of Tailwind's `border-b` in a `className`. Falls through as unknown. |
| 9 | **No dark mode** | All components | `index.css` defines `dark:` rules for `body` and headings. Zero components use `dark:` variants. 14px of setup, 0px of application. |

### 🟡 Medium (tech debt)

| # | Issue | File(s) | Detail |
|---|-------|---------|--------|
| 10 | **"AI" name fatigue** | Landing, Audit, Pricing, Reports | "AI-Powered", "AI Analysis", "AI Content Generation", "AI Strategy", "AI Audit", "AI Analyst is working...", "Full AI Analysis". AI appears in 70%+ of headings. Repetitive branding. |
| 11 | **Stub functionality** | `Audit.tsx:90-91` | "In a real app, parse CSV here" comment. The CSV upload path is a no-op. Ship it or delete it. |
| 12 | **Fragile PDF export** | `Audit.tsx:139-142`, `Reports.tsx:33-44` | `setTimeout(500ms)` and `setTimeout(800ms)` waiting for React render. Race condition on slower devices. Must wait on a MutationObserver or ref-based callback. |
| 13 | **`package.json` stale name** | `package.json:2` | `"name": "react-example"` — copied from Vite scaffold, never updated to `"darpan"`. |
| 14 | **No tests** | — | `vitest.config.ts` exists, `@testing-library/react` + `happy-dom` in deps, `"test": "vitest run"` script present. Zero `*.test.*`, `*.spec.*`, or `__tests__/` files found. Test infra is pure dead weight. |

### 🟢 Low (optional but worth noting)

| # | Issue | File(s) | Detail |
|---|-------|---------|--------|
| 15 | **Generic landing page** | `Landing.tsx` | Entire page is a generic SaaS template: hero → features grid → social proof logos → CTA → footer. No unique visual identity, no product screenshots, no differentiation. Every AI-generated startup landing page looks like this. |
| 16 | **Repeated motion boilerplate** | `Landing.tsx:25-51` | Four identical `motion.div` blocks with `initial={{ opacity: 0, y: 20 }}` / `animate={{ opacity: 1, y: 0 }}`, each with incremental `delay`. Could be one `motion.div` parent with `staggerChildren`. |

---

## Summary

```
Total issues:      16
  Critical:         3
  High:             6
  Medium:           5
  Low:              2

Estimated cleanup:  4-6 hours for critical + high
                    ~2 additional hours for medium
```

**Key action items:**
1. Move Sentry DSN to `VITE_SENTRY_DSN` env var — 5 minutes, eliminates credential leak.
2. Drop dead sidebar routes (`/strategy`, `/grid`, `/brand-kit`) or add their pages — 15-30 minutes.
3. Pick a product name (recommend "Darpan" since it's the repo+project name) and sweep all occurrences — 20 minutes.
4. Fix the `profileId` vs `id` query param mismatch so Reports→Audit navigation works — 5 minutes.
5. Remove `localStorage.setItem('isAuthenticated')` calls — dead code, 5 minutes.
6. Remove or replace fake social proof with real data — 30 minutes.
