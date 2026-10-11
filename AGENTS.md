# Agentic SupplyTwin - project notes for coding agents

Stack: React 19 + TypeScript + Vite + Tailwind 4, motion, sonner, reactflow, leaflet/react-leaflet. No backend yet.

Purpose: upload any company's supply chain data, simulate disruptions, get explainable multi-agent routing decisions on a real map.

Architecture:
- src/types/supply.ts: LocationNode, Route, DisruptionScenario, SupplyChainData
- src/lib/: parseCsv, validate, toGraph (adapter to React Flow)
- src/engine/: pure TS decision engine. applyDisruption, enumeratePaths, agents/ (Logistics, Procurement, Finance, Risk), coordinator, runDecision. Deterministic, no Math.random.
- src/context/AppContext.tsx: app state (supplyData, scenario, destination, weights, decisionResult)
- src/components/: DataOnboarding + onboarding/UploadDataFlow, MapView (default), DigitalTwin (Map/Graph toggle), Sidebar, InsightsPanel, RouteMatrix, AIEvaluation, Navbar
- public/data/: demo dataset (VoltEdge Electronics, modelled, fictional company). Never import it directly; only the demo button loads it.
- scripts/: checkSampleData.ts, checkEngine.ts

Rules:
- All data processing stays in the browser. Never persist uploaded data. Never send it to any server.
- Decisions must be deterministic and explainable; no invented numbers in UI text.
- Do not match on label text; use node ids and type.
- Keep the dark glass visual style.
- Before finishing any task run: npm run lint, npm run build, npm run check:data, npm run check:engine.
- Map tiles need VITE_CARTO_API_KEY in .env.local (never commit it).

Roadmap: Phase 0-3 done (types/parser, upload onboarding, decision engine, map). Next: Phase 4 mobile layout, Phase 5 disruption workflow + roles + audit log, Phase 6 secure backend + opt-in anonymised AI explanations, Phase 7 deploy.