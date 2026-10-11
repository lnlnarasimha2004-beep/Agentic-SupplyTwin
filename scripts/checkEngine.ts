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

const baselineA = runDecision({ data, destinationId });
const baselineB = runDecision({ data, destinationId });
check(
  "baseline run is deterministic",
  JSON.stringify(baselineA) === JSON.stringify(baselineB),
);

const d01 = runDecision({ data, destinationId, scenario: scenario("D01") });
check(
  "scenario D01 removes P1 from every candidate",
  d01.rankedCandidates.every((candidate) => !hasNode("P1")(candidate)),
);

const d02 = runDecision({ data, destinationId, scenario: scenario("D02") });
check(
  "scenario D02 removes S2 from every candidate",
  d02.rankedCandidates.every((candidate) => !hasNode("S2")(candidate)),
);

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

const d08 = runDecision({ data, destinationId, scenario: scenario("D08") });
check(
  "scenario D08 removes edge S1>P1 from every candidate",
  d08.rankedCandidates.every((candidate) => !hasEdge("S1", "P1")(candidate)),
);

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

check(
  "rank 1 candidate has the highest weighted score",
  baselineA.rankedCandidates.every(
    (candidate) =>
      !baselineA.rankedCandidates[0] ||
      baselineA.rankedCandidates[0].weightedScore >= candidate.weightedScore,
  ),
);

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

// Network impact tests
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

const netD02 = runNetworkImpact({ data, scenario: scenario("D02") });
const d02HasNoS2 = netD02.retailers.every((r) => {
  if (!r.disruptedBestPath) return true;
  return !r.disruptedBestPath.nodeIds.includes("S2");
});
check("scenario D02 never leaves S2 in any disrupted path across all retailers", d02HasNoS2);

const netNoDest = runNetworkImpact({ data, scenario: removeDestinationInbound });
const r1Impact = netNoDest.retailers.find((r) => r.retailerId === destinationId);
const otherRetailersComputed = netNoDest.retailers
  .filter((r) => r.retailerId !== destinationId)
  .some((r) => r.status !== "unreachable");
check(
  "scenario removing every route into one retailer marks it unreachable while others are still computed",
  Boolean(r1Impact && r1Impact.status === "unreachable" && otherRetailersComputed),
);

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

