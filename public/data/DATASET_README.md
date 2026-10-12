# VoltEdge Electronics - modelled supply chain, version 2

VoltEdge Electronics is a FICTIONAL Indian consumer-electronics maker. Locations are real cities and ports.
Costs, transit times, capacities and risk scores are MODELLED estimates (distance x mode rates, with
supplier-specific price advantages). They are not real company data. Say this openly in your review.

## What changed from v1
- Imports-only supply base (4 suppliers): Shenzhen, Hsinchu, Cheongju, Hanoi. India's electronics assembly
  depends on imported components, so port and supplier disruptions now matter.
- Added a Pune assembly plant (F4) so western India has a natural gateway (JNPT) and plant.
- Regional structure: Chennai gateway serves the south and east, JNPT/Mundra serve west and north.
- Air freight is only available from the chipset supplier (S2), at a realistic premium.
- Scenario D08 now targets the Shenzhen to JNPT lane (S1>P2), because that lane is actually used.

## Contents
23 locations: 4 suppliers, 4 ports/air hubs, 4 factories, 5 warehouses, 6 retail clusters
48 routes: sea, road, rail, air
8 disruption scenarios (same ids as v1)

## Expected behaviour (approximate, from an independent re-implementation; your engine may differ slightly)
Baseline: southern and eastern retailers (R1, R4, R6) are served from Hsinchu (S2) via Chennai Port;
Mumbai, Hyderabad and Delhi (R2, R5, R3) from Shenzhen (S1) via JNPT.

| Scenario | Retailers affected | What you should see |
|---|---|---|
| D01 Chennai cyclone | R1, R4, R6 | rerouted, cost up, days up |
| D02 Taiwan tension | R1, R4, R6 | rerouted to another supplier, cost up |
| D03 Shenzhen congestion | R2, R3, R5 | rerouted away from S1 lanes |
| D04 Mumbai flood | R2 | rerouted via another hub, largest cost jump |
| D05 truckers' strike | all six | same routes, cost and days up |
| D06 fuel surge | all six | same routes, cost up |
| D07 Gurugram cyber attack | R3 | rerouted |
| D08 Shenzhen-JNPT lane blocked | R2, R3, R5 | rerouted |

Note: a disruption can occasionally show lower cost with more days (or the reverse). The engine optimises a
weighted score of cost, time, risk and reliability, so the new best route may trade one for another.

## Columns
locations: id, name, type, city, country, lat, lng, capacity_per_week, reliability (0-1)
routes: route_id, from_id, to_id, mode, distance_km, cost_usd_per_batch, transit_days, risk_score (0-1)
scenarios: scenario_id, name, category, target_kind (node|edge|mode), target, effect (offline|degrade),
           cost_multiplier, added_days, description. Edge targets use "FROM>TO", several separated by ";"
