# L’Atelier — salon admin frontend

A production-shaped React frontend for a nail salon team workspace. The visual system translates the supplied embroidered book-cover reference into a calm, tactile admin experience: dusty mauve, warm ivory, restrained floral details, editorial headings, and clean operational surfaces.

## Product surfaces

- `/` — overview, live priorities, daily agenda, revenue progress, recent activity and weekly rhythm
- `/reservations` — week/day/list planning, search, staff and status filters, booking conflict detection and appointment details
- `/messages` — unified client/team inbox, unread and starred states, reply templates and conversation history
- `/clients` — searchable CRM, client creation, sorting, export affordance and detailed history drawer
- `/equipe` — workload, occupancy, specialties, roles, permissions and invitation flow
- `/encaissement` — unpaid appointments, payment method, tips, totals and transaction history
- `/services` — service creation/editing, visibility, pricing, deposits and catalogue insights
- `/stock` — stock alerts, supplier details, filters and restocking controls
- `/rapports` — revenue, bookings, services and team performance reports
- `/parametres` — salon identity, opening hours, booking rules, reminders, payments and security

## Interaction quality

- Responsive desktop, tablet and mobile layouts
- Persistent local demo state through `localStorage`
- Complete appointment, client and service creation flows
- Keyboard shortcuts: `⌘/Ctrl + K` for search and `⌘/Ctrl + N` for a new appointment
- Hover, pressed, active, loading-adjacent and keyboard-focus states
- Accessible labels, semantic dialogs, skip link and reduced-motion support
- Cloudflare Pages SPA fallback in `public/_redirects`

## Run locally

```bash
npm install
npm run dev
```

## Build and verification

```bash
npm run typecheck
npm run build
npm run verify:ui
```

`npm run verify:ui` performs a production build, 15 browser interaction checks, 30 route/viewport visual checks, structural overflow checks and automated WCAG A/AA testing with axe-core.

## Data layer

The frontend currently uses typed demo data in `src/data/mock.ts` and mutations in `src/components/AppDataContext.tsx`. The interface is deliberately separated from the eventual backend so Supabase queries, RLS and Edge Functions can replace the local repository without redesigning the pages.

## Key files

- `src/components/AppShell.tsx` — navigation, responsive shell and global utilities
- `src/components/AppDataContext.tsx` — typed local data repository and mutations
- `src/components/UIContext.tsx` — global dialogs, drawers and notifications
- `src/pages/*` — route-level product surfaces
- `src/styles.css` — original base design system
- `src/enhancements.css` — complete responsive and interaction refinement layer
- `scripts/verify-*.mjs` — automated browser QA
- `qa-artifacts/QA_REPORT.md` — latest verification report
- `CODEX_HANDOFF.md` — backend and continuation notes
