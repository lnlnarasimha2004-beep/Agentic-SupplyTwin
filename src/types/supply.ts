export type LocationNode = {
  id: string;
  name: string;
  type: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  capacity_per_week: number;
  reliability: number;
};

export type Route = {
  route_id: string;
  from_id: string;
  to_id: string;
  mode: string;
  distance_km: number;
  cost_usd_per_batch: number;
  transit_days: number;
  risk_score: number;
};

export type DisruptionScenario = {
  scenario_id: string;
  name: string;
  category: string;
  target_kind: "node" | "edge" | "mode" | string;
  target: string;
  effect: "offline" | "degrade" | string;
  cost_multiplier: number;
  added_days: number;
  description: string;
};

export type SupplyChainData = {
  locations: LocationNode[];
  routes: Route[];
  disruptionScenarios: DisruptionScenario[];
};
