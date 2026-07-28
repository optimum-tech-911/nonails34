# Codex handoff — L’Atelier

## Purpose

This repository is the complete frontend foundation for **L’Atelier**, a nail-salon team workspace. It converts the supplied textile/book-cover reference into a usable design system rather than treating the photograph as a literal page background.

## Current product scope

| Route | Surface | Main capabilities |
|---|---|---|
| `/` | Overview | KPIs, daily agenda, priorities, activity, revenue and booking rhythm |
| `/reservations` | Planning | Week/day/list modes, filters, conflict detection, create/edit/view appointment |
| `/messages` | Inbox | Conversation selection, unread/star states, templates and replies |
| `/clients` | CRM | Search, sort, create, export affordance, notes and client drawer |
| `/equipe` | Team | Workload, permissions, specialties and invitation UI |
| `/encaissement` | Checkout | Appointment selection, payment method, tips and transactions |
| `/services` | Catalogue | Create/edit, price, duration, deposit and online visibility |
| `/stock` | Inventory | Alerts, search, filters, item drawer and restocking |
| `/rapports` | Reports | Period filters, KPI cards and operational charts |
| `/parametres` | Settings | Identity, planning, notifications, payment and security controls |

## Architecture

- `src/components/AppShell.tsx` — shared layout, navigation, responsive menus and global shortcuts
- `src/components/AppDataContext.tsx` — local repository with typed mutations and persistence
- `src/components/UIContext.tsx` — modal/drawer state and toast notifications
- `src/components/AppointmentModal.tsx` — appointment creation/editing and overlap validation
- `src/components/AppointmentDrawer.tsx` — appointment details and status actions
- `src/components/ClientModal.tsx` / `ServiceModal.tsx` — creation and editing flows
- `src/pages/*` — route-level screens
- `src/data/mock.ts` — entity types and deterministic sample content
- `src/styles.css` + `src/enhancements.css` — centralized tokens, components and responsive system
- `public/_redirects` — Cloudflare Pages SPA fallback

## Recommended Supabase model

Preserve the current TypeScript entity shapes during the first backend pass.

- `profiles`
- `team_members`
- `team_permissions`
- `clients`
- `client_notes`
- `services`
- `appointments`
- `appointment_status_events`
- `conversations`
- `messages`
- `inventory_items`
- `inventory_movements`
- `transactions`
- `salon_settings`

Recommended implementation order:

1. Supabase Auth and `profiles`/`team_members` with RLS.
2. Appointments, clients and services repository adapters.
3. Realtime appointment/message subscriptions.
4. Inventory movements and checkout transactions.
5. Settings persistence, audit log and file storage for the logo.

Do not call Supabase directly from every visual component. Keep the existing context API or replace it with a small repository/query layer so components remain testable.

## Design rules to preserve

- Dusty lavender, warm ivory and muted botanical status colours
- Serif typography only for major editorial headings
- Floral/lace details only in decorative zones
- Clean, high-contrast operational surfaces for forms, tables and planning
- No neon, glassmorphism, strong gradients or excessive motion
- Use existing CSS custom properties instead of scattered hard-coded colours
- Preserve hover, pressed and visible keyboard-focus states
- Preserve `prefers-reduced-motion` handling
- Keep mobile controls reachable above the fixed bottom navigation

## Verification

Run:

```bash
npm run verify:ui
```

Latest verified result:

- TypeScript and production build: pass
- Browser interaction scenarios: 15/15 pass
- Routes × viewports: 30
- Console errors: 0
- Uncaught page errors: 0
- Horizontal overflow: 0
- Empty interactive controls: 0
- Duplicate IDs: 0
- axe WCAG A/AA violations: 0

The detailed machine-readable and Markdown reports are in `qa-artifacts/`.
