import type { DisruptionScenario } from "../types/supply";
import type { DecisionResult, DecisionWeights } from "../engine/types";
import type { NetworkImpactResult } from "../engine/networkImpact";

export type DecisionStatus = "Draft" | "Pending approval" | "Approved" | "Rejected";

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
