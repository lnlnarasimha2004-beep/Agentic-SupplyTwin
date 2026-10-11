# VoltEdge Electronics – modelled supply chain (case study)

VoltEdge Electronics is a FICTIONAL Indian consumer-electronics maker (smartphones and earbuds).
Locations are real cities and ports. Costs, transit times, capacities and risk scores are MODELLED
estimates generated from distance and transport mode - they are not real company data.
Say this openly in your presentation.

## Files
- locations.csv (24 nodes): 6 suppliers, 4 ports/air hubs, 3 factories, 5 warehouses, 6 retail clusters
- routes.csv (55 directed routes): sea, road, rail, air
- disruption_scenarios.csv (8 presets): cyclone, geopolitical, port congestion, flood, strike, fuel, cyber, lane block

## Columns
locations: id, name, type, city, country, lat, lng, capacity_per_week, reliability (0-1)
routes: route_id, from_id, to_id, mode, distance_km, cost_usd_per_batch, transit_days, risk_score (0-1)
scenarios: scenario_id, name, category, target_kind (node|edge|mode), target, effect (offline|degrade),
           cost_multiplier, added_days, description
           edge targets use "FROM>TO", several separated by ";"

## How the numbers were modelled
distance = great-circle km x mode factor (sea 1.35, road 1.25, rail 1.20, air 1.05)
cost = distance x rate per km (sea 0.34, road 0.85, rail 0.45, air 2.10 USD) + fixed handling fee, +/-5% noise
transit = handling days + distance / mode speed
risk = mode base risk + regional adders (e.g. Taiwan geopolitical, Chennai cyclone belt)
One "batch" = one standard shipment unit (about one 40ft container of mixed electronics).
