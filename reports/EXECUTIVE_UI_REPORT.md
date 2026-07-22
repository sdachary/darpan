# Executive UI Report — Darpan

**Date:** 2026-07-21
**Project:** Darpan (Social Media AI Audit Dashboard)
**Stack:** React 19, TypeScript, Tailwind v4, Vite, Cloudflare Workers + D1

---

## 1. Overall Score

**52/100** — MVP quality. Core functionality is solid and DPDP compliance is a standout, but the UI lacks polish, brand identity, and dark mode. Competitors in this space ship at 75+.

---

## 2. Category Scores

| Category | Score | Justification |
|----------|:-----:|---------------|
| Design System & Tokens | 4/10 | Colors hardcoded inline (`amber-600`, `emerald-50`, `slate-900`) — no semantic tokens, no DESIGN.md, no theme contract |
| Visual Consistency | 7/10 | Card UI pattern (`rounded-2xl`/`shadow-sm`/`border`) is consistent across all pages, but brand name changes every page |
| Typography | 6/10 | Space Grotesk for headings + system-ui body works well. No established type scale or line-height tokens |
| Color & Contrast | 6/10 | Amber accent is distinctive and accessible. But `text-slate-400` on white fails WCAG AA for body text |
| Responsive & Layout | 7/10 | Grids, responsive prefixes, and mobile sidebar overlay are well handled. No layout breakage at common viewports |
| Accessibility | 5/10 | Focus rings on inputs. Missing: skip links, `aria-label` on icon-only buttons, `focus-visible` vs `focus`, form validation announcements |
| Dark Mode | 1/10 | Non-functional. `dark:` variants in `index.css` only (body/h tags). Zero `dark:` classes in any component. No toggle, no theme provider, no persistence |
| UI Polish | 5/10 | motion animations add nice micro-interactions. Dead nav items, stub alerts, and unlinked tabs undercut the feel |
| Documentation | 3/10 | No DESIGN.md or UI guidelines. `docs/` covers legal/API only. ARCHITECTURE.md exists but doesn't describe UI patterns |
| Code Quality | 6/10 | Components are clean and well-structured. But query param inconsistency, CSS typo, and dead routes reveal lack of final QA pass |

---

## 3. Top 3 Strengths

1. **Clean card-based UI** — consistent `rounded-2xl`/`shadow-sm`/`border-slate-200` pattern across Dashboard, Settings, Audit, Reports, Pricing. Good visual rhythm.
2. **DPDP compliance UX** — Settings page has excellent consent management, data export with download, account deletion with 30-day cooling period and cancellation. Legally robust and user-friendly.
3. **i18n + motion polish** — Hindi language support via `react-i18next` with a language switcher in sidebar. `framer-motion` (via `motion/react`) adds staggered entrance animations and smooth transitions.

---

## 4. Top 3 Weaknesses

| Issue | Effort | Details |
|-------|--------|---------|
| **Brand identity crisis** — 3 different names used | ~15min | Sidebar: "Social Manager AI". Landing + Audit: "Social Media Manager AI". Footer, Terms, Privacy, Security, DPO, export filenames: "Darpan". Inconsistent domain identity. |
| **Dark mode non-functional** | 2–4hr | `dark:` variants defined in `index.css` (body, headings) but zero `dark:` classes exist in any `.tsx` file. No theme toggle, no `ThemeProvider`, no `prefers-color-scheme` detection. Social media managers commonly work at night — this is a real adoption blocker. |
| **Dead nav items + stubs + bugs** | ~1hr | Three sidebar items (`/strategy`, `/grid`, `/brand-kit`) have no routes in `App.tsx`. CSV upload shows a bare `alert()`. Query param bug: Dashboard sends `?id=` but Reports sends `?profileId=` (Audit reads `id`). CSS typo: `border-bottom` instead of `border-b` in Reports.tsx:143. |

---

## 5. Competitive Position

Trails **Buffer**, **Hootsuite**, and **Later** significantly. Those products score 75–85 on UI maturity:

- Buffer: polished dark mode, consistent brand, semantic color system
- Hootsuite: mature design system, comprehensive responsive layout
- Later: excellent visual polish, grid planning UX

Darpan is at early MVP quality. Lacks dark mode, consistent brand identity, and the visual finish that social media managers (the target audience) expect from a professional tool.

**Unique differentiator:** DPDP Act 2023 compliance baked into the UX — consent controls, data export, deletion with cooling period. None of the competitors offer India-specific data protection UX.

---

## 6. Risk Assessment

**Medium.** Brand confusion is a real conversion problem — a prospect visiting the landing page ("Social Media Manager AI") who signs up and then sees "Social Manager AI" in the sidebar and "Darpan" in the footer will question the product's maturity. Dead nav items cause user frustration clicking into 404s. Dark mode absence directly hurts adoption for the night-browsing pattern common among social media managers.

Legal risk is low — DPDP compliance UX is a strength, not a liability.

---

## 7. Recommended Roadmap

### Quick wins (<2hr)
- [ ] Unify brand name to "Darpan" everywhere (sidebar, landing, audit page titles)
- [ ] Remove dead nav items (`/strategy`, `/grid`, `/brand-kit`) or add routes
- [ ] Fix query param bug: align to `?id=` or `?profileId=` everywhere
- [ ] Replace `alert()` in CSV upload with actual UI feedback
- [ ] Fix CSS typo: `border-bottom` → `border-b`

### Short-term (<1 day)
- [ ] Implement dark mode: `ThemeProvider`, toggle in sidebar, `dark:` variants on all components, `prefers-color-scheme` detection, localStorage persistence
- [ ] Create `DESIGN.md` documenting color tokens, type scale, spacing, component patterns
- [ ] Audit and fix focus states: add `focus-visible` throughout, `aria-label` on icon buttons, skip links

### Medium-term (<1 week)
- [ ] Build semantic color token layer (e.g., `--color-brand`, `--color-surface`, `--color-text-primary`) mapped to Tailwind v4 `@theme`
- [ ] Full responsive audit: test all pages at 320px, 768px, 1024px, 1440px
- [ ] Accessibility audit: keyboard navigation, screen reader testing, color contrast compliance
- [ ] Add page transition animations and consistent loading skeleton patterns

---

## 8. Verdict

**Ship with fixes.** Core functionality — social media audit, AI analysis, 30-day strategy, grid planner, DPDP compliance — is sound and well-built. The card UI pattern is clean and consistent. DPDP consent/export/deletion UX is excellent and genuinely differentiated for the Indian market.

However, the brand identity crisis and missing dark mode must be addressed before any public launch. These are visible from the first page load and erode trust immediately. The quick-win fixes (brand name, dead nav items, query param bug, CSS typo) should be resolved before the next deploy — they cost 15–60 minutes total and remove the "unfinished" impression.

Dark mode is the single highest-impact investment: 2–4 hours of work that directly affects adoption and perception of product quality.
