# Darpan — Design Taste Audit

**Generated**: 2026-07-21
**Project**: Social media AI audit tool (React 19 + TypeScript + Vite + Tailwind CSS v4 + motion + recharts)
**Backend**: Cloudflare Workers (Hono) + D1
**Composite score: 50/100**

---

## 1. Design System & Tokens — 4/10

### Strengths
- Tailwind v4 `@theme` block defines font tokens (index.css:4-7)
- `--font-display` / `--font-sans` theme keys are used consistently across the app

### Problems
- **No custom color tokens** — every color reference is a raw Tailwind built-in (`amber-600`, `slate-900`, `emerald-50`). No semantic tokens like `--color-primary`, `--color-surface`, `--color-border`
- **No DESIGN.md** — zero documentation of the design system, color semantics, spacing scale rationale, or component anatomy
- **No spacing customization** — relies entirely on Tailwind defaults; no `--spacing-*` overrides in `@theme`
- **No border-radius tokens** — `rounded-2xl`, `rounded-xl`, `rounded-[3rem]` (Landing.tsx:107) used arbitrarily. The `rounded-[3rem]` on the CTA section is a one-off value not part of any system
- **No shadow scale** — `shadow-sm`, `shadow-md`, `shadow-xl`, `shadow-lg-shadow-amber-200` are ad-hoc, not part of a semantic elevation system

### Recommendations
- Create `src/design/tokens.ts` or extend `@theme` with semantic color keys
- Write `DESIGN.md` documenting palette, type scale, spacing, elevation, and component patterns
- Replace `rounded-[3rem]` with a system token; limit border-radius to 3-4 values
- Define elevation tiers (card, modal, popover, toast) as Tailwind `@theme` shadows

---

## 2. Visual Consistency — 7/10

### Strengths
- **Card pattern is consistent**: `bg-white p-6 rounded-2xl shadow-sm border border-slate-200` appears on Dashboard stats (Dashboard.tsx:59), audit form (Audit.tsx:171), reports table (Reports.tsx:140), scheduled scans (Reports.tsx:217)
- **Amber accent usage is consistent**: buttons, badges, active nav items, icons all use `amber-600`
- **Animated entry pattern is standardized**: `initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}` with staggered `transition.delay`
- **Loading/empty/error states are present** in Dashboard, Reports, and Audit pages

### Problems
- **Brand name inconsistency** — three different names across the app:
  - "Social Media Manager AI" — Landing.tsx:12, Audit.tsx:149
  - "Social Manager AI" — Sidebar.tsx:65
  - "Darpan" — Layout.tsx:14, Terms.tsx:14, Privacy.tsx:130
- Feature icon colors are arbitrary: amber (Zap), emerald (Target), amber (Grid3X3) on Landing.tsx:68-83 — no semantic relationship between color and meaning
- `shadow-xl shadow-amber-200` is used on primary CTA buttons but not on secondary ones (Pricing.tsx:100 vs Audit.tsx:380), creating inconsistent visual weight
- The Pricing page uses `rounded-3xl` for cards (Pricing.tsx:70) while every other page uses `rounded-2xl` — subtle drift

### Recommendations
- Pick **one brand name** across all surfaces. Recommend "Darpan" (already on legal pages, Layout footer)
- Define semantic color roles for feature icons (e.g., blue for data/audit, green for growth, amber for AI)
- Standardize border-radius across all components

---

## 3. Typography — 6/10

### Strengths
- **Font pairing is good**: Space Grotesk (display) + system-ui (body) is a solid, performant choice
- **Tracking-tight on all headings** (index.css:14)
- **Antialiasing enabled** (index.css:11)

### Problems
- **No type scale defined** — `text-6xl md:text-7xl` (Landing.tsx:36), `text-3xl`, `text-xl`, `text-xs` are all Tailwind defaults, not part of a designed scale
- **Space Grotesk weight limited**: only 500, 700 loaded (index.css:1). Missing 400 and 600 for intermediate hierarchy
- **No line-height customization** — relies on Tailwind defaults (`leading-tight`, `leading-relaxed`, etc.)
- **No `@theme` font-size token overrides** — any type scale customization would need to happen in Tailwind config

### Recommendations
- Define a 6-level type scale in `@theme` (e.g., `--text-display-*`, `--text-heading-*`, `--text-body-*`)
- Load Space Grotesk 400-700 range for better hierarchy
- Set `--leading-*` defaults tuned to the Space Grotesk + system-ui pairing

---

## 4. Color & Contrast — 6/10

### Strengths
- **Amber-600 (#d97706) is a distinctive primary** — not the usual blue/indigo, gives the brand personality
- **Tinted backgrounds are used well**: `bg-amber-50` for active states, `bg-amber-50` for feature icon containers
- **Error/success states use appropriate colors**: `bg-rose-50 text-rose-600` for errors, `bg-green-50 text-green-600` for success

### Problems
- **No semantic color hierarchy** — what's the difference between `amber-600`, `amber-500`, `amber-700` semantically? They're used interchangeably as accent colors
- **Gray scale is inconsistent**: `slate-400`, `slate-500`, `slate-600`, `slate-900` all appear with no semantic mapping (e.g., is `slate-500` secondary text or muted text?)
- **Shadow colors vary**: `shadow-amber-200` (Audit.tsx:156, Pricing.tsx:100), `shadow-amber-100` (Audit.tsx:380, Login.tsx:126) — no consistency in shadow tint or intensity
- **Landing page uses raw white background** (`bg-white`) while app interior uses `bg-slate-50` — creating a visual break between public and authenticated surfaces

### Recommendations
- Define semantic color tokens in `@theme`: `--color-primary`, `--color-primary-hover`, `--color-surface`, `--color-text-primary`, `--color-text-secondary`, `--color-border`, `--color-success`, `--color-error`, `--color-warning`
- Standardize shadow color to always use `shadow-amber-200/50` or remove tint entirely for neutral elevation
- Decide whether `bg-white` (Landing) and `bg-slate-50` (app interior) are intentional — if so, document the rationale

---

## 5. Responsive & Layout — 7/10

### Strengths
- **Standard responsive patterns**: `grid-cols-1 md:grid-cols-3`, `flex-col sm:flex-row`, `lg:pl-64`
- **Sidebar drawer on mobile** with overlay (Sidebar.tsx:44-48) — clean implementation
- **Max-w-7xl constraints** on all main content containers
- **Sticky tab nav** on audit results (Audit.tsx:405) with horizontal scroll

### Problems
- **No container queries** — all responsive logic is viewport-width based, not container-based
- **Sidebar is 64 fixed** — works for most content but causes overflow on some mobile layouts
- **Auth form is max-w-md** — fine on mobile but feels cramped on larger screens without a max-width boundary
- **Reports table has no horizontal scroll wrapper** — on narrow screens the table would break layout (Reports.tsx:141)

### Recommendations
- Add horizontal scroll wrapper to `<table>` on Reports page
- Consider `overflow-x-auto` on the reports table container
- Evaluate container queries for reusable card components

---

## 6. Accessibility — 5/10

### Strengths
- **Focus rings on inputs**: `focus:ring-2 focus:ring-amber-500` pattern on all form fields (Audit.tsx:205, Login.tsx:145)
- **Focus ring on sidebar language selector** (Sidebar.tsx:92)
- **Font-weight and color used for active states** in sidebar (Sidebar.tsx:76)

### Problems
- **No skip-to-content link** — 0 results for `skip-link`, `skip-nav`, or `aria-` attributes across all 14 scanned pages
- **No ARIA landmarks** — no `role="navigation"`, `role="main"`, `aria-label` on nav elements
- **Avatar images have generic alt text**: `alt="User"` (Pricing.tsx:123) — should be `alt=""` (decorative) or descriptive
- **`focus:outline-none` without `focus-visible` fallback** on Sidebar.tsx:92 — removes default focus ring on the `<select>` without a visible alternative for keyboard users
- **Color is the only differentiator** for active nav items (Sidebar.tsx:76) — no underline, bold, or icon change to indicate active state for color-blind users
- **`hidden` file input with `cursor-pointer` label** (Audit.tsx:337-338) — the label is clickable but has no explicit keyboard activation path
- **No `htmlFor`/`id` pairing** on some labels (e.g., Dashboard's "Total Profiles" stat is not connected to its value)

### Recommendations
- Add a skip-link as the first focusable element in `Layout.tsx`
- Add `role="navigation"` and `aria-label` to sidebar and landing nav
- Fix `alt="User"` → `alt=""` on Pricing.tsx avatars
- Replace `focus:outline-none` with `focus-visible:outline-none` + `focus-visible:ring-2`
- Add `aria-current="page"` to active sidebar links

---

## 7. Dark Mode — 1/10

### Strengths
- Two base rules exist in index.css:11 and index.css:14 for body and heading dark colors

### Problems
- **Zero dark mode classes on any component** — grep for `dark:` across all `.tsx` files returns 0 results
- **No dark mode toggle** — no switch, no system preference detection, no `class="dark"` wiring
- **The two base rules (index.css:11-14) are completely non-functional** — they're stubs that never activate
- **Amber-600 on white** (current buttons) works fine; **amber-600 on slate-950** (dark mode button) would fail contrast ratios

### Recommendations
- Implement a `ThemeProvider` context with system preference detection (`prefers-color-scheme`)
- Toggle `class="dark"` on `<html>` based on the provider
- Audit every component for `dark:` companion classes — this is a large but systematic change
- Consider whether dark mode is actually a priority before investing (YAGNI check)

---

## 8. UI Polish & Details — 5/10

### Strengths
- **Smooth page transitions** via AnimatePresence on Audit.tsx:164
- **Staggered card animations** on Dashboard (0.1s delay per card)
- **Hover effects on cards**: `group-hover:shadow-md`, `group-hover:bg-amber-50` (Dashboard.tsx:137-140)
- **Skeleton loading state** on Dashboard.tsx:112 and Reports.tsx:152
- **Empty states** with icons and CTAs on Dashboard.tsx:115 and Reports.tsx:159

### Problems
- **Dead nav items**: `/strategy`, `/grid`, `/brand-kit` (Sidebar.tsx:23-25) are rendered but routes don't exist — no `404` or redirect
- **Hardcoded pricing**: `$29/month` and `$0/month` in Pricing.tsx — no API-driven pricing
- **Hardcoded platform list** (Audit.tsx:33-42): 8 platforms hardcoded in a constant
- **Hardcoded avatar URLs**: `https://i.pravatar.cc/100?img=${i + 10}` (Pricing.tsx:122)
- **Stub CSV upload**: `alert('CSV Uploaded: ' + file.name + '. Data will be parsed and filled.')` (Audit.tsx:90) — never implemented
- **Hardcoded metrics**: "4.8%" engagement (Dashboard.tsx:84) and "12" audits (Dashboard.tsx:101)
- **Boolean string anti-pattern**: `localStorage.setItem('isAuthenticated', 'true')` (Login.tsx:66) and `isAuth` state in App.tsx:26 reads `isAuthenticated()` which likely uses `localStorage.getItem('isAuthenticated') === 'true'` — string comparison instead of boolean
- **`200ms setTimeout` for PDF export** (Audit.tsx:142) — fragile timing hack
- **`alert()` for error feedback** in Pricing.tsx:49, Reports.tsx:106 — should be inline error UI
- **Non-functioning OAuth tab** in Audit.tsx:362 — `Login with {platform}` button has no real handler

### Recommendations
- **Remove dead nav items** (strategy, grid, brand-kit) or create placeholder routes with "Coming Soon" state
- Replace hardcoded values with API responses or config; stub with loading state
- Replace `alert()` calls with toast notifications or inline error banners
- Refactor PDF export to use a proper callback pattern instead of `setTimeout`
- Fix the boolean string anti-pattern in auth (use proper booleans in localStorage or context)

---

## 9. Documentation — 3/10

### Strengths
- ARCHITECTURE.md exists (14 lines) with data flow diagram and key decisions

### Problems
- **No DESIGN.md**: zero documentation of UI philosophy, color choices, typography rationale
- **ARCHITECTURE.md is skeletal**: 3 key decisions, 1 data flow line, 3 integration points — no component tree, no route map, no data schema
- **No component documentation**: no Storybook, no `.stories.tsx`, no JSDoc on components
- **No style guide** for visual patterns (`rounded-2xl` card pattern, button hierarchy)
- **No i18n documentation**: Hindi + English translation keys exist but no documented process for adding languages

### Recommendations
- Create `DESIGN.md` with: color palette (with hex/swatch), type scale, spacing scale, elevation/shadow tiers, component anatomy (buttons, cards, inputs, modals)
- Expand `ARCHITECTURE.md` with: route table, component tree, data flow per page, environment variables, deployment checklist
- Consider documenting the i18n key naming convention

---

## 10. Code Quality — 6/10

### Strengths
- **Clean component decomposition**: pages in `pages/`, components in `components/`, lib in `lib/`
- **Consistent import style and naming**
- **React.lazy** used for code-splitting non-critical pages (App.tsx:10-19)
- **Suspense fallback** component is shared (App.tsx:21-23)
- **Error/loading/empty states** handled in most pages
- **Tailwind utility consistency**: same utility combos used across components

### Problems
- **Boolean string anti-pattern** in auth (Login.tsx:66, App.tsx:26) — fragile, easy to break with typos
- `useCallback` missing on some event handlers (though not critical at this scale)
- **`alert()` calls in production code** (Pricing.tsx:49, Reports.tsx:106, Audit.tsx:90) — blocks UX, no styling
- **TypeScript `any` usage**: `Record<string, unknown>` in Audit.tsx:19 is a code smell — should be typed
- **Dead nav items** in Sidebar.tsx pointing to non-existent routes
- **Hardcoded mock data** interspersed with real API data (Dashboard.tsx:84/101, Pricing.tsx:7-35)
- **`setTimeout` for timing-sensitive operations** (Audit.tsx:142) — will fail inconsistently on slower devices
- **No ESLint/Prettier config visible** — no guarantee of consistent formatting across contributors

### Recommendations
- Fix boolean string anti-pattern → use `boolean | null` state with proper JSON serialization, or better, a token-based approach
- Replace all `alert()` with a toast component or inline error state
- Type the `stats` parameter properly instead of `Record<string, unknown>`
- Either implement or remove dead nav routes
- Add ESLint + Prettier config

---

## Summary

| Category | Score | Key Issue |
|----------|-------|-----------|
| 1. Design System & Tokens | 4/10 | No custom tokens, no DESIGN.md |
| 2. Visual Consistency | 7/10 | Brand name inconsistency (3 names) |
| 3. Typography | 6/10 | No type scale, limited Space Grotesk weights |
| 4. Color & Contrast | 6/10 | No semantic color tokens |
| 5. Responsive & Layout | 7/10 | Table overflow, no container queries |
| 6. Accessibility | 5/10 | No skip-link, no ARIA landmarks |
| 7. Dark Mode | 1/10 | Stub only, non-functional |
| 8. UI Polish & Details | 5/10 | Dead nav, hardcoded values, stub CSV |
| 9. Documentation | 3/10 | No DESIGN.md, ARCHITECTURE.md is skeletal |
| 10. Code Quality | 6/10 | Boolean string anti-pattern, alert() calls |
| **Composite** | **50/100** | |

### Top 5 Quick Wins
1. **Remove dead nav items** (Sidebar.tsx:23-25) — eliminates user confusion immediately
2. **Unify brand name** to "Darpan" — one find-and-replace across 5 files
3. **Replace `alert()` calls** with inline error UI — improves UX with minimal code
4. **Fix `alt="User"`** on Pricing.tsx avatars — trivial accessibility improvement
5. **Define semantic color tokens** in `index.css` `@theme` — architectural foundation for all other visual work

### Top 3 Deep Investments
1. **Create DESIGN.md + expand ARCHITECTURE.md** — institutionalizes design knowledge
2. **Implement dark mode properly** or remove the stub — current state is misleading
3. **Add skip-link + ARIA landmarks** — foundational accessibility that unlocks the rest
