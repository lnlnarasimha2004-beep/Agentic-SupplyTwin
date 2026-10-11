import type { AgentContext, AgentScore, CandidatePath } from "../types";

const normalizeLowIsGood = (value: number, values: number[]) => {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max === min) return 1;
  return (max - value) / (max - min);
};

export function scoreFinanceAgent(
  candidate: CandidatePath,
  context: AgentContext,
): AgentScore {
  const score = normalizeLowIsGood(
    candidate.metrics.totalCost,
    context.allCandidates.map((path) => path.metrics.totalCost),
  );

  return {
    score,
    rationale: `Total cost $${candidate.metrics.totalCost.toFixed(0)}`,
  };
}
