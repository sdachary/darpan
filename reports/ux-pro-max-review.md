# UX Pro Max Review — Darpan

**Darpan** (Social Media AI Audit Dashboard) — React 19, TypeScript, Tailwind v4

**Reviewed pages:** Landing, Login, ResetPassword, Dashboard, Audit, Reports, Pricing, Settings, Sidebar, Layout, ErrorBoundary, Dpo  
**App.tsx routes** examined for IA accuracy.

---

## 1. Onboarding & First Use — 7/10

**What works:**
- Landing hero communicates value clearly in one sentence (`Landing.tsx:46`)
- Two CTAs (Start Free Audit, View Pricing) segment intent well
- Login/register toggle in one component reduces context switching (`Login.tsx:10`)
- Forgot password flow exists end-to-end (forgot → email → reset-password page)
- Reset password has robust client-side validation (12 chars, upper, lower, digit, special) (`ResetPassword.tsx:36-41`)
- 7-day free trial mention in register state (`Login.tsx:103`)

**Issues:**
- "Start Free Audit" CTA on landing goes to `/login` — user must create account before auditing. This creates expectation mismatch.
- Brand name inconsistency: "Social Media Manager AI" (Landing), "Social Manager AI" (Sidebar), "Darpan" (Layout footer). New users see three different names.
- `/reset-password` without token shows a decent error but no "request new link" quick action — requires remembering to go back to login first (`ResetPassword.tsx:19-29`)
- Login page has no visible loading state for initial auth check — blank screen until `isAuthenticated()` resolves (`App.tsx:32`)

---

## 2. Task Efficiency — 6/10

**Flow:** Choose profile → Select platform → Enter data → Run analysis → View results

**What works:**
- 3-step form structure (platform → URL → data method) creates clear progression (`Audit.tsx:173-394`)
- Data method selection (OAuth/CSV/Manual) accommodates different user setups
- Profile cards on Dashboard link directly to audit (`Dashboard.tsx:157-161`)
- Sticky result tabs for navigation within audit report (`Audit.tsx:405-410`)

**Issues:**
- Manual entry requires 8 form fields — heavy friction for first-time users. No "quick audit" option that accepts just a handle.
- CSV upload has a placeholder `alert()` and doesn't actually parse (`Audit.tsx:88-93`) — dead functionality.
- OAuth method shows a UI mock but no actual platform OAuth integration — deceptive.
- No save-draft functionality — losing the page before hitting analyze means re-entering everything.
- Audit results load as a single page dump with no progressive disclosure — the ReportContent component renders all sections at once, no collapsible sections.
- The `View Audit` link on Dashboard profile cards navigates to `/audit?id=N` and fetches existing data, but there's no loading skeleton for the report view — just a blank results area until API responds (`Audit.tsx:69-85`).

---

## 3. Information Architecture — 5/10

**Sidebar items vs existing routes:**

| Sidebar Item | Path | Route Exists? |
|-------------|------|---------------|
| Dashboard | `/` | ✅ |
| Audit | `/audit` | ✅ |
| Strategy | `/strategy` | ❌ dead link |
| Grid | `/grid` | ❌ dead link |
| Brand Kit | `/brand-kit` | ❌ dead link |
| Reports | `/reports` | ✅ |
| Pricing | `/pricing` | ✅ |
| Settings | `/settings` | ✅ |

**Issues:**
- 3 of 8 sidebar items are dead links (`Sidebar.tsx:23-25`). Clicking Strategy, Grid, or Brand Kit redirects to Dashboard with no feedback.
- 404 catch-all silently redirects to `/` (`App.tsx:57`) — user never sees a 404. This hides broken navigation.
- Audit report internal tabs (Audit, Strategy, Grid, Brand Kit) use `scrollIntoView` instead of routing (`Audit.tsx:407-409`) — no permalinkable sections, no browser back/forward between sections.
- Two `Target` icons in sidebar (Strategy and Pricing) — icon reuse dilutes recognition (`Sidebar.tsx:21`, `Sidebar.tsx:27`).
- Footer has 5 legal links and a Guide — these routes work, but the sidebar doesn't mention them.

---

## 4. Feedback & System Status — 6/10

**What works:**
- Skeleton loaders on Dashboard profile grid (`Dashboard.tsx:111-113`)
- Skeleton loaders on Reports table (`Reports.tsx:152-156`)
- Loading spinner on audit analysis button with "AI Analyst is working..." text (`Audit.tsx:382-385`)
- PDF export has button spinner + disabled state (`Audit.tsx:155`)
- Rescan and download show per-row spinners in Reports (`Reports.tsx:188-201`)
- Motion animations on page elements signal reactivity

**Issues:**
- **No toast notification system.** Errors use inline alert banners (`Audit.tsx:372-375`, `Login.tsx:108-112`) or worse, `alert()` dialogs. Alert dialogs found in:
  - `Audit.tsx:90` — CSV upload success
  - `Reports.tsx:106` — PDF download failure
  - `Reports.tsx:127` — Rescan failure
  - `Pricing.tsx:49,53` — Checkout demo / failure
- No progress indicator for the AI analysis step — user sees a spinner for an unknown duration with no ETA.
- PDF export uses `setTimeout(500)` + `setTimeout(800)` (`Audit.tsx:139`, `Reports.tsx:33`) — unreliable timing. No real progress state.
- No "last updated" timestamps on Dashboard stats (hardcoded `4.8%` and `12` → `Dashboard.tsx:84,101`).

---

## 5. Error Handling — 7/10

**What works:**
- Global `ErrorBoundary` wraps all authenticated routes (`App.tsx:13`, `ErrorBoundary.tsx:11-60`)
- ErrorBoundary has "Try Again" (re-mount) and "Refresh Page" buttons — good recovery options
- API errors caught with try/catch in all data-fetching handlers
- Login shows error messages from API (`Login.tsx:32,55`)
- Reset password has per-rule validation messages with clear requirements (`ResetPassword.tsx:36-41`)
- Settings deletion has confirmation modal before destructive action (`Settings.tsx:242-278`)

**Issues:**
- Network errors on Dashboard silently fail: `.catch(() => setLoading(false))` — user sees empty profile state instead of error message (`Dashboard.tsx:36`)
- Audit load failure is console.error'd with no user-facing feedback (`Audit.tsx:80-82`)
- No retry mechanism on failed API calls (except ErrorBoundary which catches render errors, not async errors)
- Consent toggle fails silently — no error feedback if API call fails (`Settings.tsx:29-38`)
- No form validation on Audit manual entry fields (accepts negative numbers, non-numeric strings in number fields)
- The `handleFileUpload` function does nothing (empty comment body) (`Audit.tsx:87-93`)

---

## 6. Consistency & Standards — 7/10

**What works:**
- Color system: amber-600 primary, emerald-500/600 secondary, red for destructive actions — consistent across 7 pages
- Card pattern: `bg-white rounded-2xl shadow-sm border border-slate-200 p-6` — identical across all pages
- Button hierarchy: amber-600 filled → primary, slate-100 → secondary, border → tertiary
- Input pattern: `bg-slate-50 border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500` — uniform
- Animation pattern: `motion.div` with `initial/animate` — consistent stagger delays

**Issues:**
- Audit page title reads "Social Media Manager AI" instead of "Audit" — breaks page-label consistency with sidebar (`Audit.tsx:149`)
- Sidebar heading is "Social Manager AI" — different from landing "Social Media Manager AI" (`Sidebar.tsx:65`)
- Pricing page uses a 3-column grid template `md:grid-cols-3` but only renders 2 plan cards (`Pricing.tsx:66`)
- Button corner radii vary: `rounded-full` (Landing CTAs), `rounded-lg` (Dashboard buttons), `rounded-xl` (Audit submit), `rounded-2xl` (Pricing cards) — inconsistent shape language
- Shadow usage: L1 = `shadow-sm`, L2 = `shadow-lg shadow-amber-100`, L3 = `shadow-xl` — these are consistent in intent but `shadow-amber-100` only used for amber buttons, not for cards

---

## 7. Recognition vs Recall — 8/10

**What works:**
- Icon + label pairs in sidebar for all navigation items (`Sidebar.tsx:70-82`)
- Active sidebar state uses `bg-amber-50 text-amber-600` — visually distinct
- Platform selection uses platform-specific colors (pink for Instagram, red for YouTube) (`Audit.tsx:34-42`)
- Data method cards have both icon and description text
- Settings uses section cards with icons (Cookie, Download, Trash2) for scannability
- Back-to-login links on forgot and reset screens

**Issues:**
- No breadcrumbs for deeper navigation (though the app is shallow enough that this is acceptable)
- No tooltip text on sidebar collapsed state (desktop is always expanded so this is minor)
- The pricing page shows mock social proof: generic avatar images (`i.pravatar.cc`) with "User" alt text, "+500" count with no context (`Pricing.tsx:119-130`)
- Reports table uses initial-letter avatars for profiles — no platform icon alongside, requiring the user to read the text column

---

## 8. Aesthetic & Minimalist Design — 8/10

**What works:**
- Strong typographic hierarchy: text-3xl h1, text-xl h2, text-sm labels, text-xs uppercase tracking-wider for metadata
- Generous whitespace (p-6/p-8 cards, 8-12 gap between sections)
- Motion animations tasteful — subtle stagger, no gratuitous effects
- Landing hero is clean with good contrast ratio
- Card shadows create clear depth layering without being heavy
- Color palette is restricted and harmonious (amber + slate + emerald accents)

**Issues:**
- Dense Audit form — 8 manual entry fields on small screens is overwhelming, no field grouping or progressive disclosure beyond data method toggle
- Reports table has no sticky header — scroll long tables lose column context
- Hardcoded mock data on Dashboard (hardcoded `4.8%`, `12`) — looks broken when user registers and sees fake numbers
- Pricing "social proof" section uses placeholder avatars and fake company names (`Pricing.tsx:119-130`) — damages perceived credibility
- Landing features section has polished copy but the social proof section with fake brand names ("INSTAFLOW", "MARKETLY", etc.) reads as inauthentic (`Landing.tsx:95-101`)
- No dark mode support

---

## 9. Accessibility & Keyboard — 5/10

**What works:**
- `focus:ring-2 focus:ring-amber-500` on all text inputs — visible focus indicator
- Form labels present on all input fields
- Error boundary renders focusable buttons
- Select elements have associated labels (`Reports.tsx:226`, `Sidebar.tsx:92`)

**Issues:**
- **No skip-link.** Keyboard users must tab through sidebar (40+ items) before reaching main content.
- Interactive elements lack `aria-label` or `aria-describedby` — icon-only buttons in Reports (rescan, download, view) rely on `title` attribute only (`Reports.tsx:189,199,205`) which is not guaranteed in all screen readers.
- Password show/hide buttons have no `aria-label` — `Login.tsx:168`, `ResetPassword.tsx:93`
- Pricing avatar images use `alt="User"` — should be `alt=""` (decorative) or descriptive (`Pricing.tsx:123`)
- Modal (Settings delete confirmation) lacks focus trapping — closing with Escape relies on browser default, no `aria-modal` or `role="dialog"` (`Settings.tsx:242-278`)
- Color contrast: `text-slate-400` on `bg-white` (sidebar footer, many secondary labels) fails WCAG AA for small text. Example: `Sidebar.tsx:88` — `Languages` icon and select text.
- No visible focus ring on sidebar links — hover gets `bg-amber-50` but focus state is not styled (`Sidebar.tsx:76`)
- The motion animations have no `prefers-reduced-motion` respect — users who disable motion still get full animations.

---

## 10. Mobile UX — 7/10

**What works:**
- Sidebar uses standard drawer pattern: overlay + backdrop blur + transform transition (`Sidebar.tsx:43-58`)
- Sidebar auto-closes on route change (`Sidebar.tsx:37-39`)
- Responsive grids: `grid-cols-1 md:grid-cols-3`, `grid-cols-2 sm:grid-cols-4`, etc.
- Hamburger menu button has proper z-index layering
- Audit result tabs use horizontal scroll (`Audit.tsx:405`) — good for mobile overflow
- Touch targets are generally 44px+ (guideline: 11px padding on 20px icons)
- Layout responds correctly to `lg:pl-64` sidebar shift

**Issues:**
- Audit platform selector (`grid-cols-2`) on small phones (320-375px width) is tight for 8 platforms with icon + text (`Audit.tsx:177-193`)
- Reports table has no horizontal scroll wrapper on mobile — small screens will force columns to narrow, potentially truncating date text
- Settings uses `lg:grid-cols-2` which collapses at `md` breakpoint — on tablets (768-1023px) it's single-column with wide cards (`Settings.tsx:109`)
- Footer links in Layout are `sm:flex-row` — on phones they stack vertically with generous tap targets, which is fine (`Layout.tsx:15`)
- The Audit form's data method selector uses `sm:grid-cols-3` → collapses to single column with large card buttons, which actually works well on mobile
- No swipe gesture support (expected for a dashboard, not critical)

---

## Summary Scorecard

| Dimension | Score |
|-----------|-------|
| 1. Onboarding & First Use | 7 |
| 2. Task Efficiency | 6 |
| 3. Information Architecture | 5 |
| 4. Feedback & System Status | 6 |
| 5. Error Handling | 7 |
| 6. Consistency & Standards | 7 |
| 7. Recognition vs Recall | 8 |
| 8. Aesthetic & Minimalist Design | 8 |
| 9. Accessibility & Keyboard | 5 |
| 10. Mobile UX | 7 |
| **Overall** | **6.6 / 10** |

---

## Top 3 UX Improvements (Ranked by Impact)

### 1. Fix Dead Sidebar Links — High Impact, Low Effort

**Problem:** 3 of 8 sidebar items (`/strategy`, `/grid`, `/brand-kit`) are dead links — users click and silently land on Dashboard with no feedback. This destroys trust and makes the product feel incomplete.

**Fix:** Either:
- **Route them** to the corresponding sections within the Audit page using anchor scrolling (`/audit#strategy`, `/audit#grid`, `/audit#brand-kit`) — these sections already exist in `ReportContent.tsx`
- **Or** hide/disable them in the sidebar until a report is generated with those sections available

**Files:** `src/components/Sidebar.tsx:23-25`, `src/App.tsx:51-58`

### 2. Replace `alert()` with Toast Notification System — High Impact, Medium Effort

**Problem:** 5+ `alert()` calls across the app for error and success states (`Audit.tsx:90`, `Reports.tsx:106,128`, `Pricing.tsx:49,53`). Native `alert()` dialogs are blocking, unstyled, and provide no user-friendly UX.

**Fix:** Add a lightweight toast hook/component:
```tsx
// src/hooks/useToast.ts — ponytail: 50 lines, no dependency
```
Replace every `alert()` with the toast system. Also fix the silent `.catch()` on Dashboard (`Dashboard.tsx:36`) to surface errors.

**Files:** `src/pages/Audit.tsx:90`, `src/pages/Reports.tsx:106,128`, `src/pages/Pricing.tsx:49,53`, `src/pages/Dashboard.tsx:36`

### 3. Add Skip-Link + Focus Management — Medium Impact, Low Effort

**Problem:** No skip-link means keyboard users tab through 8 sidebar items + logo before reaching main content. The Settings confirmation modal lacks focus trapping. Sidebar navigation links have no visible focus ring despite having hover styles.

**Fix:**
- Add a skip-link as the first focusable element in Layout: `src/components/Layout.tsx`
- Add `aria-label` to icon-only buttons: `src/pages/Reports.tsx:189,199,205`
- Add focus styles to sidebar links matching hover: `src/components/Sidebar.tsx:76`
- Trap focus in delete confirmation modal: `src/pages/Settings.tsx:242-278`
- Add `prefers-reduced-motion` check to motion animations

**Files:** `src/components/Layout.tsx`, `src/components/Sidebar.tsx`, `src/pages/Settings.tsx`, `src/pages/Reports.tsx`

---

*Generated by UX Pro Max Review — sources: Landing, Login, ResetPassword, Dashboard, Audit, Reports, Pricing, Settings, Sidebar, Layout, ErrorBoundary, App.tsx, Dpo.*
