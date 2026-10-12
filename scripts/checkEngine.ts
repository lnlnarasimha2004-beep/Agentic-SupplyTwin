import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { applyDisruption, runDecision, runNetworkImpact } from "../src/engine";
import { validateSupplyChainCsv } from "../src/lib/validate";
import type { DisruptionScenario, Route } from "../src/types/supply";

const dataDir = resolve(process.cwd(), "public", "data");
const { data } = validateSupplyChainCsv({
  locationsCsv: readFileSync(resolve(dataDir, "locations.csv"), "utf8"),
  routesCsv: readFileSync(resolve(dataDir, "routes.csv"), "utf8"),
  disruptionScenariosCsv: readFileSync(
    resolve(dataDir, "disruption_scenarios.csv"),
    "utf8",
  ),
});

const destinationId = "R1";
const scenario = (id: string) =>
  data.disruptionScenarios.find((candidate) => candidate.scenario_id === id)!;

const checks: { name: string; passed: boolean; detail?: string }[] = [];
const check = (name: string, passed: boolean, detail?: string) => {
  checks.push({ name, passed, detail });
};

const hasNode = (nodeId: string) => (candidate: { nodeIds: string[] }) =>
  candidate.nodeIds.includes(nodeId);
const hasEdge = (fromId: string, toId: string) => (candidate: { routes: Route[] }) =>
  candidate.routes.some((route) => route.from_id === fromId && route.to_id === toId);

// 1. Baseline determinism
const baselineA = runDecision({ data, destinationId });
const baselineB = runDecision({ data, destinationId });
check(
  "baseline run is deterministic",
  JSON.stringify(baselineA) === JSON.stringify(baselineB),
);

// 2. Scenario 'none' gives identical baseline and disrupted results
const noneScenario: DisruptionScenario = {
  scenario_id: "none",
  name: "Baseline No Disruption",
  category: "baseline",
  target_kind: "none",
  target: "",
  effect: "none",
  cost_multiplier: 1,
  added_days: 0,
  description: "No disruptions applied.",
};
const runNone = runDecision({ data, destinationId, scenario: noneScenario });
check(
  "scenario 'none' gives identical baseline and disrupted results",
  Boolean(
    runNone.disrupted &&
      runNone.baseline &&
      runNone.disrupted.pathId === runNone.baseline.pathId &&
      runNone.deltaCost === 0 &&
      runNone.deltaDays === 0 &&
      runNone.deltaCostPct === 0,
  ),
);

// 3. Scenario D01 removes P1 from every candidate
const d01 = runDecision({ data, destinationId, scenario: scenario("D01") });
check(
  "scenario D01 removes P1 from every candidate",
  d01.rankedCandidates.every((candidate) => !hasNode("P1")(candidate)),
);

// 4. Scenario D02 removes S2 from every candidate
const d02 = runDecision({ data, destinationId, scenario: scenario("D02") });
check(
  "scenario D02 removes S2 from every candidate",
  d02.rankedCandidates.every((candidate) => !hasNode("S2")(candidate)),
);

// 5. Scenario D05 degrades every road route and does not reduce best cost
const d05Scenario = scenario("D05");
const d05Applied = applyDisruption(data, d05Scenario);
const roadRoutesDegraded = data.routes
  .filter((route) => route.mode === "road")
  .every((original) => {
    const updated = d05Applied.data.routes.find((route) => route.route_id === original.route_id);
    return (
      updated &&
      updated.cost_usd_per_batch === original.cost_usd_per_batch * d05Scenario.cost_multiplier &&
      updated.transit_days === original.transit_days + d05Scenario.added_days
    );
  });
const d05 = runDecision({ data, destinationId, scenario: d05Scenario });
check(
  "scenario D05 degrades every road route and does not reduce best cost",
  roadRoutesDegraded &&
    Boolean(d05.disrupted && baselineA.disrupted) &&
    d05.disrupted!.metrics.totalCost >= baselineA.disrupted!.metrics.totalCost,
);

// 6. Scenario D08 removes edge from every candidate (dynamic target)
const d08Scenario = scenario("D08");
const [d08From, d08To] = d08Scenario.target.split(">");
const d08Dest = "R2";
const d08 = runDecision({ data, destinationId: d08Dest, scenario: d08Scenario });
check(
  `scenario D08 removes edge ${d08Scenario.target} from every candidate`,
  d08.rankedCandidates.every((candidate) => !hasEdge(d08From, d08To)(candidate)),
);

// 7. Infeasible scenario when all routes into destination removed
const routesIntoDestination = data.routes
  .filter((route) => route.to_id === destinationId)
  .map((route) => `${route.from_id}>${route.to_id}`)
  .join(";");
const removeDestinationInbound: DisruptionScenario = {
  scenario_id: "TEST_NO_DEST",
  name: "Remove destination inbound",
  category: "test",
  target_kind: "edge",
  target: routesIntoDestination,
  effect: "offline",
  cost_multiplier: 1,
  added_days: 0,
  description: "Test scenario removing all routes into the destination.",
};
const noDestination = runDecision({
  data,
  destinationId,
  scenario: removeDestinationInbound,
});
check(
  "made-up scenario removing every route into destination is infeasible",
  noDestination.feasible === false,
);

// 8. Highest rank candidate has highest weighted score
check(
  "rank 1 candidate has the highest weighted score",
  baselineA.rankedCandidates.every(
    (candidate) =>
      !baselineA.rankedCandidates[0] ||
      baselineA.rankedCandidates[0].weightedScore >= candidate.weightedScore,
  ),
);

// 9. Cost-only weight picks cheapest path
const costOnly = runDecision({
  data,
  destinationId,
  weights: { cost: 1, time: 0, risk: 0, reliability: 0 },
});
const cheapestCost = Math.min(
  ...costOnly.rankedCandidates
    .filter((candidate) => candidate.status !== "Vetoed")
    .map((candidate) => candidate.metrics.totalCost),
);
check(
  "weights {cost:1} picks the cheapest path",
  costOnly.disrupted?.metrics.totalCost === cheapestCost,
);

// 10. Time-only weight picks fastest path
const timeOnly = runDecision({
  data,
  destinationId,
  weights: { cost: 0, time: 1, risk: 0, reliability: 0 },
});
const fastestDays = Math.min(
  ...timeOnly.rankedCandidates
    .filter((candidate) => candidate.status !== "Vetoed")
    .map((candidate) => candidate.metrics.totalDays),
);
check(
  "weights {time:1} picks the fastest path",
  timeOnly.disrupted?.metrics.totalDays === fastestDays,
);

// 11. No-rank-reversal test across all retailers
const retailerNodes = data.locations.filter((l) => l.type === "retailer");
let rankReversalDetected = false;
for (const ret of retailerNodes) {
  const baseRun = runDecision({ data, destinationId: ret.id });
  const baseBest = baseRun.disrupted;
  if (!baseBest) continue;
  const bestNodeIds = new Set(baseBest.nodeIds);

  for (const loc of data.locations) {
    if (bestNodeIds.has(loc.id)) continue;

    const removeLocScenario: DisruptionScenario = {
      scenario_id: `RM_${loc.id}`,
      name: `Remove ${loc.id}`,
      category: "test",
      target_kind: "node",
      target: loc.id,
      effect: "offline",
      cost_multiplier: 1,
      added_days: 0,
      description: `Test removal of unused node ${loc.id}`,
    };

    const disRun = runDecision({ data, destinationId: ret.id, scenario: removeLocScenario });
    if (
      !disRun.disrupted ||
      disRun.disrupted.pathId !== baseBest.pathId ||
      disRun.disrupted.metrics.totalCost !== baseBest.metrics.totalCost ||
      disRun.disrupted.metrics.totalDays !== baseBest.metrics.totalDays
    ) {
      rankReversalDetected = true;
      break;
    }
  }
  if (rankReversalDetected) break;
}
check(
  "no-rank-reversal: removing a node not on baseline best path leaves best path, cost and days identical",
  !rankReversalDetected,
);

// 12. Network impact tests
const t0 = performance.now();
const netBaseline = runNetworkImpact({ data, scenario: null });
const netBaselineDuration = performance.now() - t0;

check(
  "network impact scenario 'none' gives all retailers unaffected and zero impact",
  netBaseline.totalRetailers > 0 &&
    netBaseline.retailersAffected === 0 &&
    netBaseline.estimatedWeeklyCostImpact === 0 &&
    netBaseline.retailers.every((r) => r.status === "unaffected" && r.deltaCost === 0 && r.deltaDays === 0),
);

check(
  "network impact completes within 1000ms",
  netBaselineDuration < 1000,
  `took ${netBaselineDuration.toFixed(1)}ms`,
);

let allScenariosPassed = true;
for (const id of ["D01", "D02", "D03", "D04", "D05", "D06", "D07", "D08"]) {
  try {
    const sc = scenario(id);
    const res = runNetworkImpact({ data, scenario: sc });
    if (!res || res.retailers.length === 0) {
      allScenariosPassed = false;
    }
  } catch {
    allScenariosPassed = false;
  }
}
check("network impact runs D01..D08 without errors", allScenariosPassed);

// 13. Every one of D01..D08 changes at least one retailer's route, cost or days
const allScenariosChangeAtLeastOne = ["D01", "D02", "D03", "D04", "D05", "D06", "D07", "D08"].every((id) => {
  const res = runNetworkImpact({ data, scenario: scenario(id) });
  return res.retailersAffected > 0;
});
check(
  "every one of D01..D08 changes at least one retailer route, cost or days",
  allScenariosChangeAtLeastOne,
);

// 14. D01 changes no retailer whose baseline path avoids P1
const netD01 = runNetworkImpact({ data, scenario: scenario("D01") });
const d01AvoidsP1Respected = netD01.retailers.every((r) => {
  const avoidsP1 = !r.baselineBestPath?.nodeIds.includes("P1");
  return avoidsP1 ? r.status === "unaffected" : true;
});
check(
  "D01 changes no retailer whose baseline path avoids P1",
  d01AvoidsP1Respected,
);

// 15. D02 changes no retailer whose baseline path avoids S2
const netD02 = runNetworkImpact({ data, scenario: scenario("D02") });
const d02AvoidsS2Respected = netD02.retailers.every((r) => {
  const avoidsS2 = !r.baselineBestPath?.nodeIds.includes("S2");
  return avoidsS2 ? r.status === "unaffected" : true;
});
check(
  "D02 changes no retailer whose baseline path avoids S2",
  d02AvoidsS2Respected,
);

const d02HasNoS2 = netD02.retailers.every((r) => {
  if (!r.disruptedBestPath) return true;
  return !r.disruptedBestPath.nodeIds.includes("S2");
});
check("scenario D02 never leaves S2 in any disrupted path across all retailers", d02HasNoS2);

// 16. Inbound removal unreachable check
const netNoDest = runNetworkImpact({ data, scenario: removeDestinationInbound });
const r1Impact = netNoDest.retailers.find((r) => r.retailerId === destinationId);
const otherRetailersComputed = netNoDest.retailers
  .filter((r) => r.retailerId !== destinationId)
  .some((r) => r.status !== "unreachable");
check(
  "scenario removing every route into one retailer marks it unreachable while others are still computed",
  Boolean(r1Impact && r1Impact.status === "unreachable" && otherRetailersComputed),
);

// 17. Aggregates check
check(
  "network impact aggregate counts equal the sum of per-retailer statuses",
  netD02.unaffectedCount + netD02.reroutedCount + netD02.degradedCount + netD02.unreachableCount ===
    netD02.totalRetailers &&
    netD02.retailersAffected === netD02.reroutedCount + netD02.degradedCount + netD02.unreachableCount &&
    netD02.unaffectedCount === netD02.retailers.filter((r) => r.status === "unaffected").length &&
    netD02.reroutedCount === netD02.retailers.filter((r) => r.status === "rerouted").length &&
    netD02.degradedCount === netD02.retailers.filter((r) => r.status === "degraded").length &&
    netD02.unreachableCount === netD02.retailers.filter((r) => r.status === "unreachable").length,
);

for (const result of checks) {
  console.log(`${result.passed ? "PASS" : "FAIL"} ${result.name}${result.detail ? ` - ${result.detail}` : ""}`);
}

if (checks.some((result) => !result.passed)) {
  process.exitCode = 1;
}
