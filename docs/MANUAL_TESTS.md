# Agentic SupplyTwin - Manual Test Protocol

This document details test procedures for verifying stability, preventing blank-screen regressions, and ensuring proper navigation and data integrity across the platform.

---

## Test Environment Prerequisites

1. Start development server: `npm run dev`
2. Open modern browser (Chrome, Firefox, Safari, or Edge)
3. Navigate to `http://localhost:5173/login`
4. Log in using prototype credentials:
   - **Operator ID**: `Lakki`
   - **Password**: `Lakki1234`
5. On the Data Onboarding screen (`/setup`), click **"Load VoltEdge Electronics Demo"**
6. Verify redirect to the Command Center (`/app`) with 23 facilities and 48 corridors loaded

---

## Flow 1: Simulation Studio Browser Back / Forward Navigation (Flow B.1)

### Context & Suspect
Navigating via browser Back or Forward while on `/app/simulate` previously risked a blank screen due to:
- Unmounted Leaflet map instances executing queued `map.invalidateSize()` or `map.fitBounds()` timeouts.
- Unhandled render state when transitioning between stages without active decision results.

### Test Steps
1. From Command Center (`/app`), click **"Run Simulation"** in the top bar or sidebar to navigate to `/app/simulate`.
2. Configure or run a disruption scenario (e.g., `D01: Cyclone hits Chennai Port`).
3. Allow the simulation to progress through Stage 2 (Evaluate) to Stage 3 (Results).
4. Click the browser's native **Back** button.
5. Verify page renders cleanly without blank screen or console errors.
6. Click the browser's native **Forward** button back to `/app/simulate`.
7. Verify Stage 3 (Results) or the appropriate derived stage renders immediately without error.
8. In Results stage, click **"New simulation"** to return to Configure, then press browser **Back** and **Forward**.

### Expected Result
- No blank screens at any navigation point.
- Leaflet map cleans up safely with no `Cannot read properties of null` or `Map container is already initialized` exceptions.
- The top-level and inner `ErrorBoundary` catch any unexpected failure and provide "Go to Command Center" and "Reload" recovery options.

---

## Flow 2: Command Center Run Simulation Actions (Flow B.2)

### Context & Suspect
Command Center offers multiple simulation triggers:
- Top banner: **"Run Baseline Simulation Now"**
- Active Alerts empty state: **"Simulate Stress Scenario"**
- Quick Scenario Run card: **"Simulate Scenario"**
- Page Header: **"Run Simulation"**
- Upstream Partners / Run History: **Re-run action**

Previously, these triggered the engine while remaining on Command Center, causing intermediate null states (`decisionResult = null`, `networkImpact = null`) during the 600ms engine delay, which could blank dependent cards or leave the user unaware of evaluation progress.

### Test Steps
1. Navigate to Command Center (`/app`).
2. Click **"Run Baseline Simulation Now"** on the quick-start banner.
   - Verify immediate navigation to `/app/simulate`.
   - Verify Stage 2 (Evaluate) displays agent cards progressing through evaluation.
   - Verify transition to Stage 3 (Results) showing baseline verdict and metrics.
3. Return to Command Center (`/app`).
4. Select a scenario in the Quick Run card (e.g., `D02: Geopolitical Export Restrictions`), pick a target destination (e.g., `R1 - VoltEdge Store Tokyo`), and click **"Simulate Scenario"**.
   - Verify immediate navigation to `/app/simulate`.
   - Verify evaluation choreography completes in ≤ 2.5 seconds.
   - Verify results render with updated scenario details.
5. Return to Command Center (`/app`) and trigger any history item re-run button.
   - Verify navigation to `/app/simulate` and immediate execution.

### Expected Result
- All run triggers smoothly navigate to `/app/simulate`.
- Multi-agent evaluation choreography runs without freeze.
- Results stage presents correct verdict, KPI deltas, RouteJourney, and compact map.
- Quick Run decision weights show **Transit** percentage correctly (e.g., `25%` or `35%`), never `Transit NaN%`.
- Disruption Scenario select never displays empty parentheses `()`.

---

## Flow 3: Sidebar Navigation from Simulation Studio to Command Center (Flow B.3)

### Context & Suspect
Switching routes via the desktop sidebar or tablet rail while a simulation is active or displaying results previously triggered race conditions between Leaflet map teardown in `ResultsStage` and map initialization in `CommandCenterPage`.

### Test Steps
1. Navigate to `/app/simulate` and run a simulation.
2. In Stage 3 (Results), observe the compact map card.
3. Click **"Command Center"** in the left sidebar (`SideNav`).
4. Observe the transition to `/app`.
5. Check browser developer console for Leaflet or React errors.
6. From Command Center, click **"Simulate"** in the sidebar.

### Expected Result
- Immediate, seamless route transition with no blank screen.
- Both map containers clean up their resize observers and timers cleanly.
- Error boundary is not triggered.

---

## Flow 4: Governance and Audit Page Links to Simulation Studio (Flow B.4)

### Context & Suspect
- Decisions page (`/app/decisions`) action button: **"Open Simulation Studio"** and **"Review Active Decision"**.
- Audit page (`/app/audit`) action button: **"View Audit Log in Simulation Studio"** and **"Inspect Live Simulation Audit"**.

### Test Steps
1. Navigate to `/app/decisions`.
2. Click **"Open Simulation Studio"** in the registry card or header.
3. Verify `/app/simulate` loads directly into Results stage (if a decision exists) or Configure stage (if no decision exists).
4. Navigate to `/app/audit`.
5. Click **"View Audit Log in Simulation Studio"**.
6. Verify `/app/simulate` loads correctly.
7. Verify audit event counter in `/app/audit` displays a realistic number of events (e.g., 2–10 events), not 260+ spam events.

### Expected Result
- Clean navigation to `/app/simulate` with zero blanking.
- No re-render loops or runaway audit logging.

---

## Flow 5: Data Integrity & Visual Label Verification (Section E)

### Test Steps
1. **Command Center - Quick Run Weights**:
   - Check the **Transit** weight box in Quick Scenario Run.
   - Verify it displays a valid percentage (e.g. `25%`), never `NaN%`.
2. **Command Center - Supplier Health**:
   - Examine the **Supplier Health & Reliability** card.
   - Verify suppliers display their true loaded dataset reliabilities:
     - S1 (Shenzhen Silicon Hub): `93%`
     - S2 (Kyoto Sensor Tech): `90%`
     - S3 (Bavaria Precision Micro): `95%`
     - S4 (Seoul Semiconductor): `88%`
   - Verify it does NOT show a uniform default `85%` for all suppliers.
3. **Simulation Studio - Results Stage**:
   - Run simulation for `D01: Cyclone hits Chennai Port`.
   - In the rule-based explanation card, check the Agent Composite Ratings grid.
   - Verify the second agent is labelled **"Procurement"**, not truncated to `"Procure"`.
   - Check the **Affected Infrastructure & Asset Status** card.
   - Verify affected routes display human-readable corridors such as:
     - `Chennai Port > Sriperumbudur Factory (road) Blocked (E09)`
     - `Shenzhen Silicon Hub > Chennai Port (sea) Blocked (E01)`
   - Verify raw route IDs are displayed only as secondary text in parentheses.

### Expected Result
- All labels and statistics reflect authentic dataset values and adhere to design system token guidelines.

