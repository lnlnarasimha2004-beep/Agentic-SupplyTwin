import type { Route, SupplyChainData } from "../types/supply";
import { withMetrics } from "./metrics";
import type { EnumerationResult, PathCandidate } from "./types";

const MAX_PATHS = 20000;
const typeOf = (type: string) => type.trim().toLowerCase();

export function enumeratePaths(
  data: SupplyChainData,
  destinationId: string,
  maxPaths = MAX_PATHS,
): EnumerationResult {
  const locationsById = new Map(data.locations.map((location) => [location.id, location]));
  const suppliers = data.locations
    .filter((location) => typeOf(location.type) === "supplier")
    .sort((a, b) => a.id.localeCompare(b.id));
  const destination = locationsById.get(destinationId);
  const destinationDemand = destination?.capacity_per_week ?? 0;
  const adjacency = new Map<string, Route[]>();
  let capped = false;

  for (const route of data.routes) {
    if (!locationsById.has(route.from_id) || !locationsById.has(route.to_id)) {
      continue;
    }
    adjacency.set(route.from_id, [...(adjacency.get(route.from_id) ?? []), route]);
  }

  for (const routes of adjacency.values()) {
    routes.sort((a, b) => {
      const keyA = `${a.to_id}:${a.route_id}`;
      const keyB = `${b.to_id}:${b.route_id}`;
      return keyA.localeCompare(keyB);
    });
  }

  const rawPaths: PathCandidate[] = [];

  const dfs = (
    currentId: string,
    nodeIds: string[],
    routes: Route[],
    visited: Set<string>,
  ) => {
    if (rawPaths.length >= maxPaths) {
      capped = true;
      return;
    }

    if (currentId === destinationId) {
      rawPaths.push({ nodeIds, routes });
      return;
    }

    for (const route of adjacency.get(currentId) ?? []) {
      if (visited.has(route.to_id)) continue;
      visited.add(route.to_id);
      dfs(route.to_id, [...nodeIds, route.to_id], [...routes, route], visited);
      visited.delete(route.to_id);
      if (capped) return;
    }
  };

  for (const supplier of suppliers) {
    if (supplier.id === destinationId) continue;
    dfs(supplier.id, [supplier.id], [], new Set([supplier.id]));
    if (capped) break;
  }

  return {
    paths: withMetrics(data, rawPaths, destinationDemand),
    capped,
  };
}
