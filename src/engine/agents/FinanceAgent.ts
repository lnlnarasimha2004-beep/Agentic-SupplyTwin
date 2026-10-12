import type { AgentContext, AgentScore, CandidatePath } from "../types";

export function scoreFinanceAgent(
  candidate: CandidatePath,
  context: AgentContext,
): AgentScore {
  const refCost =
    context.references?.refCost ??
    (context.allCandidates.length > 0
      ? Math.min(...context.allCandidates.map((path) => path.metrics.totalCost))
      : candidate.metrics.totalCost);

  const pathCost = candidate.metrics.totalCost;
  const score = pathCost > 0 ? Math.min(1, refCost / pathCost) : 1;

  return {
    score,
    rationale: `Total cost $${pathCost.toFixed(0)} (score ${(score * 100).toFixed(1)}% relative to undisrupted best route $${refCost.toFixed(0)})`,
  };
}
