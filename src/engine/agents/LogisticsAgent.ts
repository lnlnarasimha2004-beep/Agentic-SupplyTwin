import type { AgentContext, AgentScore, CandidatePath } from "../types";

export function scoreLogisticsAgent(
  candidate: CandidatePath,
  context: AgentContext,
): AgentScore {
  const refDays =
    context.references?.refDays ??
    (context.allCandidates.length > 0
      ? Math.min(...context.allCandidates.map((path) => path.metrics.totalDays))
      : candidate.metrics.totalDays);
  const refHops =
    context.references?.refHops ??
    (context.allCandidates.length > 0
      ? Math.min(...context.allCandidates.map((path) => path.metrics.hops))
      : candidate.metrics.hops);

  const daysScore =
    candidate.metrics.totalDays > 0
      ? Math.min(1, refDays / candidate.metrics.totalDays)
      : 1;
  const hopScore =
    candidate.metrics.hops > 0
      ? Math.min(1, refHops / candidate.metrics.hops)
      : 1;
  const score = daysScore * 0.85 + hopScore * 0.15;

  return {
    score,
    rationale: `${candidate.metrics.totalDays.toFixed(1)} days across ${candidate.metrics.hops} hops (score ${(score * 100).toFixed(1)}% relative to undisrupted best route ${refDays.toFixed(1)}d)`,
  };
}
