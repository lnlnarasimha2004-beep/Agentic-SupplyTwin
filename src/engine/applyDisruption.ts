import type { DisruptionScenario, Route, SupplyChainData } from "../types/supply";
import type { AppliedEffect, ModifiedNetwork } from "./types";

const cloneData = (data: SupplyChainData): SupplyChainData => ({
  locations: data.locations.map((location) => ({ ...location })),
  routes: data.routes.map((route) => ({ ...route })),
  disruptionScenarios: data.disruptionScenarios.map((scenario) => ({ ...scenario })),
});

const splitTargets = (target: string) =>
  target
    .split(";")
    .map((entry) => entry.trim())
    .filter(Boolean);

const routeKey = (route: Route) => `${route.from_id}>${route.to_id}`;

export function applyDisruption(
  data: SupplyChainData,
  scenario: DisruptionScenario | null,
): ModifiedNetwork {
  const network = cloneData(data);
  const effects: AppliedEffect[] = [];

  if (!scenario || scenario.scenario_id === "none") {
    return { data: network, effects };
  }

  const targets = splitTargets(scenario.target);
  const targetSet = new Set(targets);

  if (scenario.target_kind === "node" && scenario.effect === "offline") {
    const beforeRoutes = network.routes;
    network.locations = network.locations.filter((location) => {
      if (!targetSet.has(location.id)) return true;
      effects.push({
        kind: "removed_node",
        id: location.id,
        description: `Removed node ${location.id}`,
      });
      return false;
    });
    network.routes = beforeRoutes.filter((route) => {
      const removed = targetSet.has(route.from_id) || targetSet.has(route.to_id);
      if (removed) {
        effects.push({
          kind: "removed_route",
          id: route.route_id,
          description: `Removed route ${route.from_id}>${route.to_id}`,
        });
      }
      return !removed;
    });
    return { data: network, effects };
  }

  if (scenario.target_kind === "edge") {
    if (scenario.effect === "offline") {
      network.routes = network.routes.filter((route) => {
        const removed = targetSet.has(routeKey(route));
        if (removed) {
          effects.push({
            kind: "removed_route",
            id: route.route_id,
            description: `Removed route ${route.from_id}>${route.to_id}`,
          });
        }
        return !removed;
      });
    } else if (scenario.effect === "degrade") {
      network.routes = network.routes.map((route) => {
        if (!targetSet.has(routeKey(route))) return route;
        effects.push({
          kind: "degraded_route",
          id: route.route_id,
          description: `Degraded route ${route.from_id}>${route.to_id}`,
        });
        return {
          ...route,
          cost_usd_per_batch: route.cost_usd_per_batch * scenario.cost_multiplier,
          transit_days: route.transit_days + scenario.added_days,
        };
      });
    }
    return { data: network, effects };
  }

  if (scenario.target_kind === "mode" && scenario.effect === "degrade") {
    network.routes = network.routes.map((route) => {
      if (!targetSet.has(route.mode)) return route;
      effects.push({
        kind: "degraded_route",
        id: route.route_id,
        description: `Degraded ${route.mode} route ${route.from_id}>${route.to_id}`,
      });
      return {
        ...route,
        cost_usd_per_batch: route.cost_usd_per_batch * scenario.cost_multiplier,
        transit_days: route.transit_days + scenario.added_days,
      };
    });
  }

  return { data: network, effects };
}
