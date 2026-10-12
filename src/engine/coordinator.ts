import { scoreFinanceAgent } from "./agents/FinanceAgent";
import { scoreLogisticsAgent } from "./agents/LogisticsAgent";
import { scoreProcurementAgent } from "./agents/ProcurementAgent";
import { scoreRiskAgent } from "./agents/RiskAgent";
import type {
  AgentContext,
  CandidateScores,
  CandidatePath,
  DecisionWeights,
  RankedCandidate,
  BaselineReferences,
} from "./types";

export const DEFAULT_WEIGHTS: DecisionWeights = {
  cost: 0.35,
  time: 0.25,
  risk: 0.25,
  reliability: 0.15,
};

export function normalizeWeights(weights?: Partial<DecisionWeights>): DecisionWeights {
  const merged = { ...DEFAULT_WEIGHTS, ...weights };
  const total = merged.cost + merged.time + merged.risk + merged.reliability;
  if (total <= 0) return DEFAULT_WEIGHTS;
  return {
    cost: merged.cost / total,
    time: merged.time / total,
    risk: merged.risk / total,
    reliability: merged.reliability / total,
  };
}

const combinedScore = (scores: CandidateScores, weights: DecisionWeights) =>
  scores.finance.score * weights.cost +
  scores.logistics.score * weights.time +
  scores.risk.score * weights.risk +
  scores.procurement.score * weights.reliability;

export function rankCandidates(
  candidates: CandidatePath[],
  weights: DecisionWeights,
  offlineSupplierIds = new Set<string>(),
  references?: BaselineReferences,
): RankedCandidate[] {
  const effectiveReferences: BaselineReferences = references ?? {
    refCost:
      candidates.length > 0
        ? Math.min(...candidates.map((c) => c.metrics.totalCost))
        : 0,
    refDays:
      candidates.length > 0
        ? Math.min(...candidates.map((c) => c.metrics.totalDays))
        : 0,
    refHops:
      candidates.length > 0
        ? Math.min(...candidates.map((c) => c.metrics.hops))
        : 0,
    maxCapacity:
      candidates.length > 0
        ? Math.max(...candidates.map((c) => c.metrics.supplier.capacity_per_week))
        : 1,
  };

  const context: AgentContext = {
    allCandidates: candidates,
    offlineSupplierIds,
    references: effectiveReferences,
  };

  return candidates
    .map<RankedCandidate>((candidate) => {
      const agentScores = {
        logistics: scoreLogisticsAgent(candidate, context),
        procurement: scoreProcurementAgent(candidate, context),
        finance: scoreFinanceAgent(candidate, context),
        risk: scoreRiskAgent(candidate, context),
      };
      const vetoed = Object.values(agentScores).some((score) => Boolean(score.veto));

      return {
        ...candidate,
        agentScores,
        weightedScore: vetoed ? 0 : combinedScore(agentScores, weights),
        status: vetoed ? "Vetoed" : "Viable",
      };
    })
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === "Vetoed" ? 1 : -1;
      if (b.weightedScore !== a.weightedScore) return b.weightedScore - a.weightedScore;
      if (a.metrics.totalCost !== b.metrics.totalCost) {
        return a.metrics.totalCost - b.metrics.totalCost;
      }
      if (a.metrics.totalDays !== b.metrics.totalDays) {
        return a.metrics.totalDays - b.metrics.totalDays;
      }
      return a.pathId.localeCompare(b.pathId);
    })
    .map((candidate, index) => ({
      ...candidate,
      status: candidate.status === "Vetoed" ? "Vetoed" : index === 0 ? "Optimal" : "Viable",
    }));
}
