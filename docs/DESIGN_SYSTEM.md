# Agentic SupplyTwin Design System

## 1. Design Tokens

### Spacing & Grid
- **Base Grid:** 8px harmonic grid (`4px` / `8px` / `16px` / `24px` / `32px` / `48px` / `64px`).
- **Touch Targets:** Minimum 44x44px for thumb tap zones on mobile devices.
- **Layout Margins:**
  - Mobile (<768px): 16px (`p-4`)
  - Tablet (768-1023px): 24px (`p-6`)
  - Desktop (1024px+): 32px (`p-8`)

### Typography
- **Primary Body / UI:** `Inter`, ui-sans-serif, system-ui, sans-serif.
- **Numbers / Metrics / Identifiers:** `JetBrains Mono`, SFMono-Regular, monospace.
- **Scale:**
  - Micro: `text-[10px]` (status chips, badges)
  - Caption / Mono: `text-xs` (12px)
  - Body: `text-sm` (14px)
  - Subhead: `text-base` (16px)
  - Section Title: `text-lg` (18px)
  - Page Heading: `text-xl` to `text-2xl` (20-24px)
  - Hero Display: `text-3xl` to `text-5xl` (clamp)

### Color Palette & Semantic Tones
- **Canvas / Background:** `#0a0a0c` (`bg-app-bg`)
- **Panel Surface:** `rgba(20, 20, 23, 0.85)` (`bg-panel-bg`)
- **Panel Border:** `rgba(255, 255, 255, 0.08)`
- **Brand Blue (Logistics / Actions):** `#0ea5e9` (`text-brand-blue`, `border-brand-blue/30`)
- **Brand Purple (Risk / Procurement):** `#a855f7` (`text-brand-purple`, `border-brand-purple/30`)
- **Semantic Tones:**
  - `success`: `#22c55e` (green-500) - Approved strategies, unaffected nodes, high reliability (>90%)
  - `info`: `#0ea5e9` (brand-blue) - Rerouted paths, system status, informative notices
  - `warning`: `#f59e0b` (amber-500) - Degraded routes, pending approvals, medium risk
  - `danger`: `#ef4444` (red-500) - Outages, unreachable nodes, rejected decisions
  - `neutral`: `rgba(255, 255, 255, 0.6)` - Draft status, generic meta tags
  - `accent`: `#a855f7` (brand-purple) - Custom incidents, AI autonomous insights

### Border Radii
- Small Elements (Chips, Inputs): `rounded-xl` (12px)
- Cards & Containers: `rounded-2xl` (16px)
- Hero Cards & Dialogs: `rounded-3xl` (24px)
- Circular Buttons & Pills: `rounded-full` (9999px)

### Elevation & Glass Layers
- **Level 1 (Subtle):** `bg-white/[0.03] border border-white/5`
- **Level 2 (Glass Surface):** `glass` (`bg-panel-bg backdrop-blur-xl border border-white/10 shadow-2xl`)
- **Level 3 (Interactive / Highlight):** `border-brand-blue/30 shadow-xl shadow-brand-blue/10`
- **Focus Rings:** `focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:outline-none`

---

## 2. Component Kit Usage Guidelines

| Component | Purpose & When to Use |
| :--- | :--- |
| `PageHeader` | Top of every page. Renders title, subtitle, breadcrumbs navigation, and top-level action buttons. |
| `Card` | Structural content container. Available in `default` (solid), `glass` (translucent blur), and `highlighted` (glowing border). |
| `KpiTile` | High-level KPI indicators. Displays label, large formatted value, delta badge with tone (`good` / `bad` / `neutral`), and category icon. |
| `StatusBadge` | Inline status indicators for workflows, entity health, and disruption states across 6 semantic tones with optional pulse animation. |
| `SegmentedControl` | Toggle between 2 to 4 mutually exclusive views or tabs in place (e.g. Route Matrix vs Network Impact). Keyboard accessible via arrow keys. |
| `Tabs` | Horizontal tab bar for larger section switching with accessible WAI-ARIA tablist/tab structure. |
| `EmptyState` | Informative zero-state placeholder when a list is empty or an area is awaiting data. Displays icon, title, description, and primary CTA. |
| `Skeleton` | Content loading placeholder matching component silhouettes. |
| `Drawer` | Slide-over inspector panel. Displays as a right-hand sheet on desktop ($\ge 768px$) and an ergonomic bottom sheet on mobile ($< 768px$). |
| `DataTable<T>` | Universal table for tabular data with $>6$ rows. Features typed columns, search filtering, column sorting, pagination (10/25/50/All), sticky header, horizontal scroll container, and optional `renderMobileCard` for responsive card stacks below 768px. |

