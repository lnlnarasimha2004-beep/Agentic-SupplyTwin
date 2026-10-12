import type { DisruptionScenario, SupplyChainData } from "../types/supply";
import { applyDisruption } from "./applyDisruption";
import { normalizeWeights, rankCandidates } from "./coordinator";
import { enumeratePaths } from "./enumeratePaths";
import type {
  BaselineReferences,
  DecisionResult,
  DecisionWeights,
  RankedCandidate,
} from "./types";

type RunDecisionInput = {
  data: SupplyChainData;
  scenario?: DisruptionScenario | null;
  destinationId: string;
  weights?: Partial<DecisionWeights>;
  baselineReferences?: BaselineReferences;
};

const logAt = (index: number, message: string) =>
  `T+${String(index).padStart(3, "0")}ms ${message}`;

const pctDelta = (delta: number, base: number) => (base === 0 ? 0 : delta / base);

const effectSummary = (
  scenario: DisruptionScenario | null,
  effects: ReturnType<typeof applyDisruption>["effects"],
) => {
  if (!scenario || scenario.scenario_id === "none") return "Applied no disruption";
  const removedNodes = effects.filter((effect) => effect.kind === "removed_node").length;
  const removedRoutes = effects.filter((effect) => effect.kind === "removed_route").length;
  const degradedRoutes = effects.filter((effect) => effect.kind === "degraded_route").length;
  const parts = [
    removedNodes ? `removed ${removedNodes} nodes` : "",
    removedRoutes ? `removed ${removedRoutes} routes` : "",
    degradedRoutes ? `degraded ${degradedRoutes} routes` : "",
  ].filter(Boolean);

  return `Applied scenario ${scenario.scenario_id}: ${parts.join(", ") || "no matching assets"}`;
};

const offlineSupplierIds = (scenario: DisruptionScenario | null) => {
  if (
    !scenario ||
    scenario.scenario_id === "none" ||
    scenario.target_kind !== "node" ||
    scenario.effect !== "offline"
  ) {
    return new Set<string>();
  }
  return new Set(
    scenario.target
      .split(";")
      .map((target) => target.trim())
      .filter(Boolean),
  );
};

const routeSet = (candidates: RankedCandidate[]) =>
  new Set(candidates.map((candidate) => candidate.pathId));

const factsFor = (ranked: RankedCandidate[]) => {
  const best = ranked[0];
  const runnerUp = ranked[1];
  if (!best) return {};

  return {
    bestRoute: best.pathId,
    runnerUpRoute: runnerUp?.pathId,
    bestCost: best.metrics.totalCost,
    runnerUpCost: runnerUp?.metrics.totalCost,
    costDifference: runnerUp
      ? runnerUp.metrics.totalCost - best.metrics.totalCost
      : undefined,
    bestDays: best.metrics.totalDays,
    runnerUpDays: runnerUp?.metrics.totalDays,
    daysDifference: runnerUp
      ? runnerUp.metrics.totalDays - best.metrics.totalDays
      : undefined,
    bestRisk: best.metrics.pathRisk,
    runnerUpRisk: runnerUp?.metrics.pathRisk,
    riskDifference: runnerUp
      ? runnerUp.metrics.pathRisk - best.metrics.pathRisk
      : undefined,
  };
};

const noPathResult = (
  data: SupplyChainData,
  scenario: DisruptionScenario | null,
  weights: DecisionWeights,
  log: string[],
  affectedAssets: ReturnType<typeof applyDisruption>["effects"],
  baselineRanked: RankedCandidate[],
  explanation: string,
): DecisionResult => ({
  feasible: false,
  explanation,
  baseline: baselineRanked[0] ?? null,
  disrupted: null,
  rankedCandidates: [],
  deltaCost: 0,
  deltaDays: 0,
  deltaCostPct: 0,
  deltaDaysPct: 0,
  affectedAssets,
  baselineCandidatesLost: baselineRanked.length,
  decisionMargin: {
    gap: 0,
    viableCandidates: 0,
  },
  log,
  facts: {},
  network: data,
  scenario,
  weights,
});

export function runDecision({
  data,
  scenario = null,
  destinationId,
  weights: requestedWeights,
  baselineReferences,
}: RunDecisionInput): DecisionResult {
  const weights = normalizeWeights(requestedWeights);
  const log: string[] = [];
  let logIndex = 0;

  const baselineEnumeration = enumeratePaths(data, destinationId);
  const references: BaselineReferences = baselineReferences ?? {
    refCost:
      baselineEnumeration.paths.length > 0
        ? Math.min(...baselineEnumeration.paths.map((p) => p.metrics.totalCost))
        : 0,
    refDays:
      baselineEnumeration.paths.length > 0
        ? Math.min(...baselineEnumeration.paths.map((p) => p.metrics.totalDays))
        : 0,
    refHops:
      baselineEnumeration.paths.length > 0
        ? Math.min(...baselineEnumeration.paths.map((p) => p.metrics.hops))
        : 0,
    maxCapacity:
      baselineEnumeration.paths.length > 0
        ? Math.max(
            ...baselineEnumeration.paths.map(
              (p) => p.metrics.supplier.capacity_per_week,
            ),
          )
        : 1,
  };

  const baselineRanked = rankCandidates(
    baselineEnumeration.paths,
    weights,
    new Set<string>(),
    references,
  );

  log.push(
    logAt(
      logIndex++,
      `Baseline enumerated ${baselineEnumeration.paths.length} paths${baselineEnumeration.capped ? " (cap hit)" : ""}`,
    ),
  );

  const applied = applyDisruption(data, scenario);
  log.push(logAt(logIndex++, effectSummary(scenario, applied.effects)));

  const disruptedEnumeration = enumeratePaths(applied.data, destinationId);
  log.push(
    logAt(
      logIndex++,
      `Enumerated ${disruptedEnumeration.paths.length} paths${disruptedEnumeration.capped ? " (cap hit)" : ""}`,
    ),
  );

  if (disruptedEnumeration.paths.length === 0) {
    const explanation = `No feasible path reaches destination ${destinationId}. The selected scenario removes all usable supplier-to-destination routes or the destination is disconnected.`;
    log.push(logAt(logIndex++, explanation));
    return noPathResult(
      applied.data,
      scenario,
      weights,
      log,
      applied.effects,
      baselineRanked,
      explanation,
    );
  }

  const ranked = rankCandidates(
    disruptedEnumeration.paths,
    weights,
    offlineSupplierIds(scenario),
    references,
  );
  log.push(logAt(logIndex++, `Logistics agent scored ${ranked.length} paths`));
  log.push(logAt(logIndex++, `Procurement agent scored ${ranked.length} paths`));
  log.push(logAt(logIndex++, `Finance agent scored ${ranked.length} paths`));
  log.push(logAt(logIndex++, `Risk agent scored ${ranked.length} paths`));

  const viable = ranked.filter((candidate) => candidate.status !== "Vetoed");
  const best = viable[0] ?? null;

  if (!best) {
    const explanation = `No feasible path reaches destination ${destinationId}. All candidates were vetoed by the agents.`;
    log.push(logAt(logIndex++, explanation));
    return noPathResult(
      applied.data,
      scenario,
      weights,
      log,
      applied.effects,
      baselineRanked,
      explanation,
    );
  }

  const baselineBest = baselineRanked.find((candidate) => candidate.status !== "Vetoed") ?? null;
  const baselinePaths = routeSet(baselineRanked);
  const disruptedPaths = routeSet(ranked);
  const baselineCandidatesLost = [...baselinePaths].filter(
    (pathId) => !disruptedPaths.has(pathId),
  ).length;
  const runnerUp = viable[1];
  const deltaCost = baselineBest ? best.metrics.totalCost - baselineBest.metrics.totalCost : 0;
  const deltaDays = baselineBest ? best.metrics.totalDays - baselineBest.metrics.totalDays : 0;
  const decisionGap = runnerUp
    ? Math.max(0, Math.min(1, best.weightedScore - runnerUp.weightedScore))
    : 1;

  log.push(logAt(logIndex++, `Selected ${best.pathId}`));

  return {
    feasible: true,
    explanation: `Selected ${best.pathId} with cost $${best.metrics.totalCost.toFixed(0)}, ${best.metrics.totalDays.toFixed(1)} days, and ${(best.metrics.pathRisk * 100).toFixed(1)}% path risk.`,
    baseline: baselineBest,
    disrupted: best,
    rankedCandidates: ranked.slice(0, 20),
    deltaCost,
    deltaDays,
    deltaCostPct: baselineBest ? pctDelta(deltaCost, baselineBest.metrics.totalCost) : 0,
    deltaDaysPct: baselineBest ? pctDelta(deltaDays, baselineBest.metrics.totalDays) : 0,
    affectedAssets: applied.effects,
    baselineCandidatesLost,
    decisionMargin: {
      gap: decisionGap,
      viableCandidates: viable.length,
    },
    log,
    facts: factsFor(viable),
    network: applied.data,
    scenario,
    weights,
  };
}

export type {
  DecisionResult,
  DecisionWeights,
  RankedCandidate,
  BaselineReferences,
} from "./types";
export { applyDisruption } from "./applyDisruption";
export { enumeratePaths } from "./enumeratePaths";
export { DEFAULT_WEIGHTS, normalizeWeights, rankCandidates } from "./coordinator";
export { runNetworkImpact } from "./networkImpact";
export type {
  RetailerImpactStatus,
  RetailerImpact,
  NetworkImpactAggregates,
  NetworkImpactResult,
  RunNetworkImpactInput,
} from "./networkImpact";
