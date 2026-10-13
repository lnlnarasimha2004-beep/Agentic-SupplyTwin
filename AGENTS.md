# Agentic SupplyTwin - project notes for coding agents

Stack: React 19 + TypeScript + Vite + Tailwind 4, react-router-dom, motion, sonner, reactflow, leaflet/react-leaflet. No backend yet.

Purpose: upload any company's supply chain data, simulate disruptions, get explainable multi-agent routing decisions on a real map.

Route Map:
- `/login`: Authentication page (uses `useAuth()`, currently prototype credentials `Lakki` / `Lakki1234`).
- `/welcome`: Landing page (`IntroPage`) introducing the multi-agent digital twin.
- `/setup`: Data onboarding (`DataOnboarding`) for demo loading or custom CSV mapping.
- `/app`: Authenticated shell (`AppShell`) with child pages:
  - `/app`: Command Center (high-level network KPIs and live monitoring).
  - `/app/map`: Dedicated full-viewport Network Map.
  - `/app/simulate`: Simulation Studio (guided 3-stage studio: Configure, Evaluate, Results Overview).
  - `/app/decisions`: Decisions & Governance (formal decision records, approvals, action plans).
  - `/app/data`: Data Hub (dataset summary, facility and route `DataTable` explorers).
  - `/app/audit`: Audit & Security (chronological activity log, CSV exports).
  - `/app/settings`: Settings (operator profile, active session, data clearance).

Studio Structure (`src/components/studio/`):
- `ConfigureStage.tsx`: 12-col responsive configuration (scenario card grid with category filter chips, custom incident trigger, impact analysis, searchable destination retailer list, normalized weight sliders with presets, and sticky mobile run button).
- `EvaluateStage.tsx`: Orchestrated multi-agent progression cards (Logistics, Procurement, Finance, Risk, Coordinator) with live engine feed and skeleton loaders.
- `ResultsStage.tsx`: Post-simulation overview (verdict headline, 6 KPI tiles, baseline comparison, compact map card, rule-based explanation, and governance action bar).
- `RouteJourney.tsx`: Multi-leg path visualizer (horizontal desktop chain, vertical mobile stack, node chips, mode connectors with costs/transit days, and detour highlighting).

App Shell Structure (`src/components/shell/`):
- `AppShell.tsx`: Outer layout container.
- `SideNav.tsx`: Left sidebar for desktop 1024px+ (collapsible between 264px and 72px rail, saved in `localStorage["supplytwin_sidebar_collapsed"]`) and tablet 768-1023px (72px icon rail only).
- `TopBar.tsx`: Sticky header with breadcrumbs, dataset status chip, global Run Simulation button, notifications bell, and profile dropdown.
- `MobileTabBar.tsx`: Bottom navigation bar below 768px with Home, Map, Simulate, Decisions, and "More" sheet.

Component Kit (`src/components/ui/`):
- `PageHeader`, `Card`, `KpiTile`, `StatusBadge`, `SegmentedControl`, `Tabs`, `EmptyState`, `Skeleton`, `Drawer`, `DataTable`.
- Full token documentation lives in `docs/DESIGN_SYSTEM.md`.

Architecture:
- src/types/supply.ts: LocationNode, Route, DisruptionScenario, SupplyChainData
- src/lib/: parseCsv, validate, toGraph, auditLog, decisionWorkflow, actionPlan, dashboardMetrics
- src/engine/: pure TS decision engine. applyDisruption, enumeratePaths, agents/ (Logistics, Procurement, Finance, Risk), coordinator, runDecision, runNetworkImpact. Deterministic, no Math.random.
- src/context/: AppContext.tsx (supply data, simulation status, decision result, audit log), AuthContext.tsx (`useAuth()` prototype login)
- src/components/: reusable domain & UI components
- public/data/: demo dataset v2 (VoltEdge Electronics, modelled, fictional company, 23 locations, 48 routes, 8 scenarios). Never import it directly; only the demo button loads it.
- scripts/: checkSampleData.ts, checkEngine.ts, checkWorkflow.ts

Rules:
- All data processing stays in the browser. Never persist uploaded data. Never send it to any server.
- Decisions must be deterministic and explainable; no invented numbers in UI text.
- Do not match on label text; use node ids and type.
- Keep the dark glass visual style.
- Whole page scrolls as a normal document; NO fixed-height app shell with nested scroll regions (only wide tables may scroll horizontally inside their own container).
- Any table with more than 6 rows uses `DataTable`.
- Only UI preference allowed in localStorage is sidebar collapsed state (`supplytwin_sidebar_collapsed`).
- Route guards: not logged in -> `/login`; logged in but no dataset loaded -> `/setup` (except `/app/settings`).
- Before finishing any task run: `npm run lint`, `npm run build`, `npm run check:data`, `npm run check:engine`, `npm run check:workflow`.
- Map tiles need VITE_CARTO_API_KEY in .env.local (never commit it).

Roadmap: Phase 0-3 done (types/parser, upload onboarding, decision engine, map). Phase 4 done (mobile layout & tablet drawer). Phase 5 done (disruption workflow + roles + audit log + action plan). UI-A done (multi-page application shell, routing, component kit, Data Hub). UI-B done (real Command Center with 5 KPI tiles, compact preview, active alerts, quick runs; dedicated Network Map with full-bleed viewport, layers/filters, inspection Drawer, result strip). UI-C1 done (Simulation Studio guided workflow: Configure, Evaluate, Results Overview, RouteJourney). UI-D1 done (Decisions & Governance in-memory registry, approval workflow, 4-tab decision Drawer, deep linking; Audit & Security with 5 KPIs, Table/Timeline views, CWE-1236 CSV export, client storage self-check). Next: UI-C2 Results full tabs (Routes Matrix, Network Impact, Financials, Audit Log), Phase 6 secure backend + opt-in anonymised AI explanations, Phase 7 deploy.

Pre-review cleanup: login demo-credential helper removed, Security Controls shows implemented controls only, audit trail wording changed to "chronological", noise overlay now self-contained, README rewritten.