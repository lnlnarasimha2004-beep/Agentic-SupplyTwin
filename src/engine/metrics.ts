import type { SupplyChainData } from "../types/supply";
import type { CandidatePath, PathCandidate, PathMetrics } from "./types";

export const pathToString = (nodeIds: string[]) => nodeIds.join(" > ");

export function computePathMetrics(
  data: SupplyChainData,
  path: PathCandidate,
): PathMetrics {
  const locationsById = new Map(data.locations.map((location) => [location.id, location]));
  const nodes = path.nodeIds
    .map((id) => locationsById.get(id))
    .filter((node): node is NonNullable<typeof node> => Boolean(node));
  const supplier = nodes[0];
  const riskSurvival = path.routes.reduce(
    (product, route) => product * (1 - route.risk_score),
    1,
  );
  const reliability = nodes.reduce(
    (product, node) => product * node.reliability,
    1,
  );
  const capacities = nodes.map((node) => node.capacity_per_week);

  return {
    totalCost: path.routes.reduce((sum, route) => sum + route.cost_usd_per_batch, 0),
    totalDays: path.routes.reduce((sum, route) => sum + route.transit_days, 0),
    pathRisk: 1 - riskSurvival,
    pathReliability: reliability,
    minCapacity: capacities.length ? Math.min(...capacities) : 0,
    hops: path.routes.length,
    modesUsed: [...new Set(path.routes.map((route) => route.mode))].sort(),
    supplier,
  };
}

export function withMetrics(
  data: SupplyChainData,
  paths: PathCandidate[],
  destinationDemand: number,
): CandidatePath[] {
  return paths.map((path) => {
    const metrics = computePathMetrics(data, path);
    return {
      ...path,
      pathId: pathToString(path.nodeIds),
      metrics,
      warning:
        metrics.minCapacity < destinationDemand
          ? `Path capacity ${metrics.minCapacity} is below destination demand ${destinationDemand}`
          : undefined,
    };
  });
}
