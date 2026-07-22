# Impeccable Review — Darpan

**Project:** Darpan — Social Media AI Audit Dashboard (React 19 + TypeScript, Tailwind v4, Vite)
**Date:** 2026-07-21
**Overall Rating:** **Needs Work**

---

## 1. Must-Fix Bugs (High Impact)

### 1a. `border-bottom` typo in Reports.tsx:143
`className="bg-slate-50 border-bottom border-slate-200"` — `border-bottom` is not a Tailwind utility. The table header `<th>` row has no bottom border. Fix: `border-b`. Visible bug on every reports page load.

### 1b. `profileId` vs `id` query param mismatch (broken navigation)
- **Reports.tsx:203** navigates to `/audit?profileId=${report.profile.id}`
- **Audit.tsx:46** reads `searchParams.get('id')` — never checks `profileId`
- **Dashboard.tsx:157** correctly passes `?id=${profile.id}`
- **Result:** clicking "View Online" in Reports passes `profileId` but Audit reads `id`. The param is silently ignored. Report data never loads from URL.

### 1c. Dead nav items with no route handler
Sidebar.tsx:21–29 defines routes `/strategy`, `/grid`, `/brand-kit` with translated labels. App.tsx has zero matching `<Route>` elements. Clicking these nav items silently redirects to `/` (fallback route). Users see a 404-masquerading-as-dashboard with no feedback. Either implement the pages, wire to existing routes, or remove from nav.

### 1d. `animate-slide-up` — nonexistent animation
CookieConsent.tsx:42 uses `animate-slide-up`. No Tailwind v4 utility by that name exists. No `@keyframes` in any CSS file defines it. Cookie banner appears with zero animation — a dead class.

---

## 2. Sloppy Patterns (Medium Impact)

### 2a. PDF export — fragile setTimeout race conditions
- Audit.tsx:139: `setTimeout(…, 500)` before DOM render completes
- Reports.tsx:33: `setTimeout(…, 800)` before html2canvas capture
- Both are magic numbers with zero guarantees. Reports' `generatePDFFromData` creates DOM off-screen and renders via `createRoot`, which is async — setTimeout assumes React has committed in <800ms. On slow connections or large reports, the PDF captures an empty container. Fix: `requestAnimationFrame` or `useEffect`+mutation observer.

### 2b. `handleFileUpload` is a stub
Audit.tsx:87–92: `alert('CSV Uploaded: ' + file.name)`. No parsing, no state update. The entire CSV data-method path is a facade.

### 2c. `localStorage.isAuthenticated` — written 4×, read 0×
- Written in `auth.ts:17,35,45` and `Login.tsx:66`
- `isAuthenticated()` in `auth.ts:49–51` only checks `authToken` — never reads the `isAuthenticated` key.
- Dead writes. `logout()` sets `'false'` as a string (truthy!) which is a pre-bug if anyone ever reads it.

### 2d. Dark mode has two CSS rules but zero dark content
`index.css:11,14` add `dark:bg-slate-950` and `dark:text-slate-50` on `<body>` / `<h1>`. No other component has a single `dark:` variant. No toggle exists. Two orphan rules that do nothing but suggest a feature that doesn't exist.

### 2e. No 404 page — unknown routes silently redirect
`App.tsx:48,57`: `path="*"` → `<Navigate>` to `/login` or `/`. User types a typo or follows a bad link: no error, no message, just a redirect. Frustrating and opaque.

---

## 3. Cheap Look (Low Impact, Visual)

### 3a. Hardcoded pravatar.cc avatars
Pricing.tsx:122: `https://i.pravatar.cc/100?img=${i + 10}` — external, unreliable, static. Same 4 faces every time. Makes the social proof section look fake.

### 3b. Hardcoded "+500" user count
Pricing.tsx:128: static badge with no backend integration. Reads as fabricated, not aspirational.

### 3c. Brand inconsistency across 3 identities
| Location | Brand Name | File |
|----------|-----------|------|
| Landing hero + nav + footer | "Social Media Manager AI" | Landing.tsx |
| Sidebar title | "Social Manager AI" | Sidebar.tsx |
| Layout footer copyright | "Darpan" | Layout.tsx |
| Audit page h1 | "Social Media Manager AI" | Audit.tsx |

Three names, zero consistency. The app can't decide what it's called. Pick one and use it everywhere.

### 3d. Hardcoded platform icons — missing `X`
The `platformIcons` map in Dashboard.tsx:17–22 handles Instagram, LinkedIn, X, YouTube — but the key for "X" uses `AtSign`. Audit.tsx line 41 also maps X → AtSign. Inconsistent: X is a platform, AtSign is a generic icon. Minor but noticeable next to platform-branded icons (Camera for Instagram, Video for YouTube).

---

## 4. What's Actually Good (Premium Touches)

- **Consistent card pattern**: `rounded-2xl shadow-sm border border-slate-200` across all pages gives a clean, unified design language.
- **Skeleton loading states**: Dashboard.tsx:111–113 and Reports.tsx:152–156 show pulse animations during data fetch instead of blank space.
- **Entrance animations**: `motion` library with staggered `opacity/y` transitions on Dashboard stat cards and profile cards. Delays (0.1s, 0.2s) create a nice cascade.
- **DPDP compliance UX**: Cookie consent with accept/decline (CookieConsent.tsx), server-side consent recording, privacy/security/DPO footer links, and a full cookie opt-out path.
- **i18n with Hindi support**: Sidebar.tsx uses `useTranslation`, `SUPPORTED_LANGUAGES` select dropdown, `nav.*` translation keys. Solid foundation for multi-language.
- **Error boundary**: Audit.tsx:371–376 shows inline error banner with API failure message. Better than a silent catch.
- **Password UX**: Login.tsx:168 — eye toggle for show/hide password. Forgot password flow with email form and success state.
- **Scheduled scan UI**: Reports.tsx:217–259 — full CRUD for scheduled scans with profile selector, frequency picker, list view with delete. Functional feature.
- **AnimatePresence transitions**: Audit.tsx:164 — smooth slide transitions between the form and results views. Feels polished.
- **Sticky tab bar on results**: Audit.tsx:405 — sticky scroll-to-section tabs in the results view. Good for long reports.

---

## 5. Action Items (Ranked by Impact)

| # | Fix | Impact | Effort |
|---|-----|--------|--------|
| 1 | Fix `border-bottom` → `border-b` in Reports.tsx:143 | High (visual bug) | 5s |
| 2 | Unify query param: read `id` OR `profileId` in Audit.tsx | High (broken flow) | 15m |
| 3 | Wire or remove dead nav routes (/strategy, /grid, /brand-kit) | High (user confusion) | 30m–2h |
| 4 | Define `@keyframes slide-up` or use Tailwind `animate-bounce-in` | High (broken animation) | 5m |
| 5 | Replace PDF setTimeout with RAF/observer in Audit+Reports | Medium (race condition) | 30m |
| 6 | Implement CSV parsing or remove CSV data method path | Medium (dead feature) | 1h or 5m |
| 7 | Pick one brand name, apply everywhere, unify in i18n | Medium (brand trust) | 15m |
| 8 | Stop writing `isAuthenticated` — remove all 4 dead writes | Low (cleanup) | 10m |
| 9 | Add real 404 page instead of silent redirect | Low (UX gap) | 15m |
| 10 | Replace pravatar with local placeholder or dynamic avatars | Low (social proof) | 15m |

---

**Summary:** Darpan has a solid foundation — clean card design, good animation discipline, and privacy-first UX. But 1a, 1b, 1c, and 1d are shipping bugs, not polish issues. Fix those four first and the app credibility jumps significantly.
