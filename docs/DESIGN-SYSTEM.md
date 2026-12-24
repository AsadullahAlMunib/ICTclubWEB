# Design System

Premium SaaS/EdTech direction (2026-12-24), built on the existing
Eleventy + Tailwind CSS 4 + Alpine + vanilla JS stack. No Bootstrap,
no jQuery, no gradients, no rainbow widgets.

## Tokens
- Palette: Indigo Violet. Primary `#4f46e5`, accent rose `#e11d63`
  (sparing), lavender-grey neutrals, semantic success/warning/danger.
- Dark theme uses recalculated tokens, not inverted light values.
- Radius: 6px controls, 10px cards, 14px panels, pill badges.
- Spacing: 4px scale; card padding 16-20px (12px in compact density).
- Typography: Inter + Noto Sans Bengali; display 34-56px down to
  caption 12px; tabular numbers for all data. See TYPOGRAPHY.md.

## Components (assets/css/app.css, "Premium components")
- Metric card v2: label, trend chip, large value, note, SVG sparkline.
  Every value/trend is computed from `data/*.json` in
  `assets/js/dashboard.js`; nothing is hardcoded.
- Progress ring: SVG ring with centred percentage.
- Sidebar: grouped nav, active indicator bar, count badges computed
  from data (pending joins, pending events), collapsible icon rail
  on desktop, drawer on mobile. Collapse persists in localStorage.
- Breadcrumb in topbar; page header row with title, subtitle, actions.
- Tables: search, filter, sort, numbered pagination, entries
  selector, "Showing X to Y of Z records", labelled cards on mobile.
- Timeline, membership card, empty state, accent stat card.

## Preferences (localStorage)
`ict-theme`, `ict-lang`, `ict-sidebar`, `ict-density`,
`ict-colour:--primary/--accent`. Restored on every page by layout.js.

## Rules
- Solid colours only; one accent; semantic colours for meaning.
- 44px touch targets; no horizontal overflow at 375px.
- Focus-visible outlines, aria labels, reduced-motion respected.
- Static only: actions persist on-device; never imply server sync.
