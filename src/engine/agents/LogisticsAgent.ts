import type { AgentContext, AgentScore, CandidatePath } from "../types";

const normalizeLowIsGood = (value: number, values: number[]) => {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max === min) return 1;
  return (max - value) / (max - min);
};

export function scoreLogisticsAgent(
  candidate: CandidatePath,
  context: AgentContext,
): AgentScore {
  const daysScore = normalizeLowIsGood(
    candidate.metrics.totalDays,
    context.allCandidates.map((path) => path.metrics.totalDays),
  );
  const hopScore = normalizeLowIsGood(
    candidate.metrics.hops,
    context.allCandidates.map((path) => path.metrics.hops),
  );
  const score = daysScore * 0.85 + hopScore * 0.15;

  return {
    score,
    rationale: `${candidate.metrics.totalDays.toFixed(1)} days across ${candidate.metrics.hops} hops`,
  };
}
