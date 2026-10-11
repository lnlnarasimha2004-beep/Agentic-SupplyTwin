import type { DisruptionScenario, LocationNode, SupplyChainData } from "../types/supply";
import { applyDisruption } from "./applyDisruption";
import { runDecision } from "./index";
import type { DecisionResult, DecisionWeights, RankedCandidate } from "./types";

export type RetailerImpactStatus = "unaffected" | "rerouted" | "degraded" | "unreachable";

export interface RetailerImpact {
  retailerId: string;
  retailerName: string;
  retailer: LocationNode;
  baselineBestPath: RankedCandidate | null;
  disruptedBestPath: RankedCandidate | null;
  status: RetailerImpactStatus;
  deltaCost: number;
  deltaDays: number;
  deltaCostPct: number;
  deltaPct: number;
  decisionResult: DecisionResult;
}

export interface NetworkImpactAggregates {
  totalRetailers: number;
  retailersAffected: number;
  retailersAffectedRate: number;
  unaffectedCount: number;
  reroutedCount: number;
  degradedCount: number;
  unreachableCount: number;
  worstHitRetailer: RetailerImpact | null;
  totalBaselineCandidates: number;
  totalBaselineCandidatesLost: number;
  shareOfCandidatePathsLost: number;
  estimatedWeeklyCostImpact: number;
  removedNodes: LocationNode[];
  removedSuppliers: LocationNode[];
  removedPorts: LocationNode[];
  removedFactories: LocationNode[];
  removedWarehouses: LocationNode[];
  removedRoutesCount: number;
  degradedRoutesCount: number;
}

export interface NetworkImpactResult extends NetworkImpactAggregates {
  scenario: DisruptionScenario | null;
  retailers: RetailerImpact[];
  timestamp: number;
}

export interface RunNetworkImpactInput {
  data: SupplyChainData;
  scenario?: DisruptionScenario | null;
  weights?: Partial<DecisionWeights>;
}

const typeOf = (type: string) => type.trim().toLowerCase();

export function runNetworkImpact({
  data,
  scenario = null,
  weights,
}: RunNetworkImpactInput): NetworkImpactResult {
  const activeScenario = !scenario || scenario.scenario_id === "none" ? null : scenario;
  const applied = applyDisruption(data, activeScenario);

  const removedNodeIds = new Set(
    applied.effects
      .filter((effect) => effect.kind === "removed_node")
      .map((effect) => effect.id),
  );

  const removedNodes = data.locations.filter((loc) => removedNodeIds.has(loc.id));
  const removedSuppliers = removedNodes.filter((loc) => typeOf(loc.type) === "supplier");
  const removedPorts = removedNodes.filter((loc) => typeOf(loc.type) === "port");
  const removedFactories = removedNodes.filter((loc) => typeOf(loc.type) === "factory");
  const removedWarehouses = removedNodes.filter((loc) => typeOf(loc.type) === "warehouse");
  const removedRoutesCount = applied.effects.filter((e) => e.kind === "removed_route").length;
  const degradedRoutesCount = applied.effects.filter((e) => e.kind === "degraded_route").length;

  const retailerNodes = data.locations.filter((loc) => typeOf(loc.type) === "retailer");

  let totalBaselineCandidates = 0;
  let totalBaselineCandidatesLost = 0;

  const retailers: RetailerImpact[] = retailerNodes.map((retailer) => {
    const decisionResult = runDecision({
      data,
      scenario: activeScenario,
      destinationId: retailer.id,
      weights,
    });

    const baselineBest = decisionResult.baseline;
    const disruptedBest = decisionResult.disrupted;

    totalBaselineCandidates += decisionResult.baselineCandidatesLost + (decisionResult.feasible ? decisionResult.rankedCandidates.length : 0);
    totalBaselineCandidatesLost += decisionResult.baselineCandidatesLost;

    let status: RetailerImpactStatus = "unaffected";

    if (!activeScenario) {
      status = "unaffected";
    } else if (!decisionResult.feasible || !disruptedBest) {
      status = "unreachable";
    } else if (!baselineBest) {
      status = "unaffected";
    } else if (
      disruptedBest.pathId === baselineBest.pathId &&
      disruptedBest.metrics.totalCost === baselineBest.metrics.totalCost &&
      disruptedBest.metrics.totalDays === baselineBest.metrics.totalDays
    ) {
      status = "unaffected";
    } else if (disruptedBest.pathId !== baselineBest.pathId) {
      status = "rerouted";
    } else if (
      disruptedBest.metrics.totalCost > baselineBest.metrics.totalCost ||
      disruptedBest.metrics.totalDays > baselineBest.metrics.totalDays
    ) {
      status = "degraded";
    } else {
      status = "unaffected";
    }

    const deltaCost = status === "unreachable" ? 0 : decisionResult.deltaCost;
    const deltaDays = status === "unreachable" ? 0 : decisionResult.deltaDays;
    const deltaCostPct = status === "unreachable" ? 0 : decisionResult.deltaCostPct;

    return {
      retailerId: retailer.id,
      retailerName: retailer.name,
      retailer,
      baselineBestPath: baselineBest,
      disruptedBestPath: disruptedBest,
      status,
      deltaCost,
      deltaDays,
      deltaCostPct,
      deltaPct: deltaCostPct,
      decisionResult,
    };
  });

  const totalRetailers = retailers.length;
  const unaffectedCount = retailers.filter((r) => r.status === "unaffected").length;
  const reroutedCount = retailers.filter((r) => r.status === "rerouted").length;
  const degradedCount = retailers.filter((r) => r.status === "degraded").length;
  const unreachableCount = retailers.filter((r) => r.status === "unreachable").length;
  const retailersAffected = reroutedCount + degradedCount + unreachableCount;
  const retailersAffectedRate = totalRetailers > 0 ? retailersAffected / totalRetailers : 0;

  // Worst-hit retailer: largest cost delta, with unreachable counting as worst
  let worstHitRetailer: RetailerImpact | null = null;
  if (retailersAffected > 0) {
    const unreachables = retailers.filter((r) => r.status === "unreachable");
    if (unreachables.length > 0) {
      // Pick the unreachable retailer with highest capacity or first
      worstHitRetailer = unreachables.reduce((prev, curr) =>
        (curr.retailer.capacity_per_week || 0) > (prev.retailer.capacity_per_week || 0) ? curr : prev,
      );
    } else {
      // Pick reachable retailer with largest deltaCost
      worstHitRetailer = retailers
        .filter((r) => r.status !== "unaffected")
        .reduce((prev, curr) => (curr.deltaCost > prev.deltaCost ? curr : prev));
    }
  }

  // estimatedWeeklyCostImpact = sum of (deltaCost x retailer.capacity_per_week) for reachable retailers
  const estimatedWeeklyCostImpact = retailers
    .filter((r) => r.status !== "unreachable")
    .reduce((sum, r) => sum + r.deltaCost * (r.retailer.capacity_per_week || 0), 0);

  const shareOfCandidatePathsLost =
    totalBaselineCandidates > 0 ? totalBaselineCandidatesLost / totalBaselineCandidates : 0;

  return {
    scenario: activeScenario,
    retailers,
    totalRetailers,
    retailersAffected,
    retailersAffectedRate,
    unaffectedCount,
    reroutedCount,
    degradedCount,
    unreachableCount,
    worstHitRetailer,
    totalBaselineCandidates,
    totalBaselineCandidatesLost,
    shareOfCandidatePathsLost,
    estimatedWeeklyCostImpact,
    removedNodes,
    removedSuppliers,
    removedPorts,
    removedFactories,
    removedWarehouses,
    removedRoutesCount,
    degradedRoutesCount,
    timestamp: Date.now(),
  };
}

