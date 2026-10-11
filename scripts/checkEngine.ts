import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { applyDisruption, runDecision } from "../src/engine";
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

for (const result of checks) {
  console.log(`${result.passed ? "PASS" : "FAIL"} ${result.name}${result.detail ? ` - ${result.detail}` : ""}`);
}

if (checks.some((result) => !result.passed)) {
  process.exitCode = 1;
}
