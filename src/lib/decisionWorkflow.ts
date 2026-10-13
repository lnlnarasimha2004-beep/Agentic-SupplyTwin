import type { DisruptionScenario } from "../types/supply";
import type { DecisionResult, DecisionWeights } from "../engine/types";
import type { NetworkImpactResult } from "../engine/networkImpact";

export type DecisionStatus = "Draft" | "Pending approval" | "Approved" | "Rejected";

export interface DecisionSnapshot {
  decisionResult: DecisionResult;
  networkImpact: NetworkImpactResult | null;
  scenario: DisruptionScenario | null;
  destinationId: string;
  weights: DecisionWeights;
}

export interface DecisionRecord {
  id: string;
  timestamp: number;
  scenario: DisruptionScenario | null;
  scenarioId: string;
  scenarioName: string;
  destinationId: string;
  destinationName: string;
  weights: DecisionWeights;
  bestRoute: string;
  deltas: {
    cost: number;
    days: number;
    costPct: number;
    daysPct: number;
  };
  networkImpactSummary: {
    totalRetailers: number;
    retailersAffected: number;
    retailersAffectedRate: number;
    estimatedWeeklyCostImpact: number;
    worstHitRetailer: string;
    shareOfCandidatePathsLost: number;
  };
  status: DecisionStatus;
  reviewer?: string;
  comment?: string;
  decidedAt?: number;
  isLocked: boolean;
  decisionResult: DecisionResult;
  networkImpactResult: NetworkImpactResult | null;
}

export interface ReviewDecisionInput {
  reviewer: string;
  comment?: string;
  decision: "Approved" | "Rejected";
}

export type WorkflowResult =
  | { success: true; record: DecisionRecord; error?: undefined }
  | { success: false; error: string; record?: undefined };

const money = (val: number) => `$${val.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
const pct = (val: number) => `${(val * 100).toFixed(1)}%`;

export function generateVerdict(result: DecisionResult): string {
  if (!result.feasible || !result.disrupted) {
    return "No feasible supply route found reaching destination under current network disruptions.";
  }

  const isRouteChanged =
    Boolean(result.baseline) && result.disrupted.pathId !== result.baseline?.pathId;

  const costFormatted = `${result.deltaCost >= 0 ? "+" : ""}${money(result.deltaCost)}`;
  const daysFormatted = `${result.deltaDays >= 0 ? "+" : ""}${result.deltaDays.toFixed(1)} days`;

  if (!isRouteChanged) {
    if (result.deltaCost !== 0 || result.deltaDays !== 0) {
      return `Best route unchanged (${result.disrupted.pathId}); degraded conditions add ${costFormatted} and ${daysFormatted} versus baseline.`;
    }
    return `No change to the best route; baseline path (${result.disrupted.pathId}) remains optimal with zero cost or schedule deviation.`;
  }

  const supplierName = result.disrupted.metrics.supplier.name;
  return `Rerouted via ${supplierName} (${result.disrupted.pathId}); cost ${costFormatted} and ${daysFormatted} versus baseline.`;
}

export function formatDecisionReportText(params: {
  decision: DecisionRecord;
  snapshot?: DecisionSnapshot | null;
}): string {
  const { decision, snapshot } = params;
  const result = snapshot?.decisionResult ?? decision.decisionResult;
  const impact = snapshot?.networkImpact ?? decision.networkImpactResult;
  const best = result?.disrupted;
  const baseline = result?.baseline;
  const verdict = result ? generateVerdict(result) : "No result available";

  const networkSection = impact
    ? [
        "",
        "==================================================",
        "Network-Wide Impact Analysis",
        "==================================================",
        `Total Retailers: ${impact.totalRetailers}`,
        `Retailers Affected: ${impact.retailersAffected} / ${impact.totalRetailers} (${(impact.retailersAffectedRate * 100).toFixed(1)}%)`,
        `Estimated Weekly Cost Impact: ${money(impact.estimatedWeeklyCostImpact)}`,
        `Removed Nodes: ${impact.removedNodes.map((n) => `${n.name} (${n.id})`).join(", ") || "None"}`,
        `Routes Affected: ${impact.removedRoutesCount} removed, ${impact.degradedRoutesCount} degraded`,
      ]
    : [];

  const lines = [
    "Agentic SupplyTwin Simulation Report",
    `Decision ID: ${decision.id}`,
    `Status: ${decision.status}`,
    `Generated: ${new Date().toISOString()}`,
    "",
    `Scenario: ${decision.scenarioName}`,
    `Destination: ${decision.destinationName}`,
    `Weights: cost ${(decision.weights.cost * 100).toFixed(0)}%, time ${(decision.weights.time * 100).toFixed(0)}%, risk ${(decision.weights.risk * 100).toFixed(0)}%, reliability ${(decision.weights.reliability * 100).toFixed(0)}%`,
    "",
    `Verdict: ${verdict}`,
    "",
    best
      ? `Best route: ${best.pathId} | cost ${money(best.metrics.totalCost)} | transit ${best.metrics.totalDays.toFixed(1)}d | risk ${pct(best.metrics.pathRisk)}`
      : result
      ? `Best route: ${result.explanation}`
      : "Best route: unavailable",
    baseline
      ? `Baseline: ${baseline.pathId} | cost ${money(baseline.metrics.totalCost)} | transit ${baseline.metrics.totalDays.toFixed(1)}d`
      : "Baseline: unavailable",
    result ? `Delta: ${money(result.deltaCost)} | ${result.deltaDays.toFixed(1)} days` : "",
  ];

  if (decision.reviewer) {
    lines.push(
      "",
      `Reviewed by: ${decision.reviewer}`,
      decision.comment ? `Reviewer comment: "${decision.comment}"` : "",
    );
  }

  if (result) {
    lines.push(
      "",
      "Top Alternatives:",
      ...result.rankedCandidates.slice(0, 5).map(
        (c, idx) =>
          `${idx + 1}. ${c.pathId} | ${c.status} | score ${c.weightedScore.toFixed(3)} | cost ${money(c.metrics.totalCost)} | days ${c.metrics.totalDays.toFixed(1)}`,
      ),
      ...networkSection,
      "",
      "Log:",
      ...result.log,
    );
  }

  return lines.filter((l) => l !== undefined).join("\n");
}

export function createDecisionRecord(params: {
  id: string;
  scenario?: DisruptionScenario | null;
  scenarioId?: string;
  scenarioName: string;
  scenarioDescription?: string;
  destinationId: string;
  destinationName: string;
  weights: DecisionWeights;
  decisionResult: DecisionResult;
  networkImpactResult: NetworkImpactResult | null;
}): DecisionRecord {
  const {
    id,
    scenario = null,
    scenarioId,
    scenarioName,
    destinationId,
    destinationName,
    weights,
    decisionResult,
    networkImpactResult,
  } = params;

  const bestRoute =
    decisionResult.disrupted?.pathId ??
    (decisionResult.feasible ? "N/A" : "No feasible route");

  return {
    id,
    timestamp: Date.now(),
    scenario,
    scenarioId: scenarioId ?? (scenario ? scenario.scenario_id : "none"),
    scenarioName,
    destinationId,
    destinationName,
    weights: { ...weights },
    bestRoute,
    deltas: {
      cost: decisionResult.deltaCost,
      days: decisionResult.deltaDays,
      costPct: decisionResult.deltaCostPct,
      daysPct: decisionResult.deltaDaysPct,
    },
    networkImpactSummary: {
      totalRetailers: networkImpactResult?.totalRetailers ?? 0,
      retailersAffected: networkImpactResult?.retailersAffected ?? 0,
      retailersAffectedRate: networkImpactResult?.retailersAffectedRate ?? 0,
      estimatedWeeklyCostImpact: networkImpactResult?.estimatedWeeklyCostImpact ?? 0,
      worstHitRetailer: networkImpactResult?.worstHitRetailer
        ? `${networkImpactResult.worstHitRetailer.retailerName} (${networkImpactResult.worstHitRetailer.retailerId})`
        : "None",
      shareOfCandidatePathsLost: networkImpactResult?.shareOfCandidatePathsLost ?? 0,
    },
    status: "Draft",
    isLocked: false,
    decisionResult,
    networkImpactResult,
  };
}

export function submitForApproval(record: DecisionRecord): WorkflowResult {
  if (record.isLocked) {
    return { success: false, error: "Decision is locked and cannot be edited." };
  }
  if (record.status !== "Draft") {
    return { success: false, error: `Cannot submit decision with status '${record.status}'.` };
  }

  return {
    success: true,
    record: {
      ...record,
      status: "Pending approval",
    },
  };
}

export function reviewDecisionRecord(
  record: DecisionRecord,
  input: ReviewDecisionInput,
): WorkflowResult {
  if (record.isLocked) {
    return { success: false, error: "Decision is locked and cannot be edited." };
  }

  const trimmedReviewer = input.reviewer?.trim() ?? "";
  if (!trimmedReviewer) {
    return { success: false, error: "Reviewer name is required." };
  }
  if (trimmedReviewer.length > 60) {
    return { success: false, error: "Reviewer name must be 60 characters or fewer." };
  }

  const trimmedComment = input.comment?.trim() ?? "";
  if (trimmedComment.length > 200) {
    return { success: false, error: "Comment must be 200 characters or fewer." };
  }

  if (input.decision === "Rejected" && !trimmedComment) {
    return { success: false, error: "A comment is required when rejecting a strategy." };
  }

  return {
    success: true,
    record: {
      ...record,
      status: input.decision,
      reviewer: trimmedReviewer,
      comment: trimmedComment || undefined,
      decidedAt: Date.now(),
      isLocked: true,
    },
  };
}
