# Agentic SupplyTwin

Agentic SupplyTwin is a browser-only multi-agent supply chain digital twin that allows operators to upload supply chain data, simulate disruption scenarios, and receive deterministic, explainable routing recommendations across a live network map without sending sensitive enterprise data to any external server.

## Tech Stack

- **Framework & Language**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS v4
- **Visualization & UI**: Leaflet, React Leaflet, React Flow, Motion, Sonner, Lucide React
- **Routing**: React Router v7

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment (Optional)

Create `.env.local` to optionally supply a CARTO basemap key:

```bash
# .env.local
VITE_CARTO_API_KEY=""
```

> If omitted, default raster map tiles load without an API key.

### 3. Run Development Server

```bash
npm run dev
```

Open the local server URL in your browser.

## Verification Scripts

Run the verification test suites before submitting changes:

```bash
# TypeScript type check
npm run lint

# Production bundle build
npm run build

# Verify demo dataset schema and network consistency
npm run check:data

# Verify multi-agent scoring and path enumeration
npm run check:engine

# Verify governance workflow and decision lifecycles
npm run check:workflow
```
