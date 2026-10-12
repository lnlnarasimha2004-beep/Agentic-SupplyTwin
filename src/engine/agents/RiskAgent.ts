import type { AgentContext, AgentScore, CandidatePath } from "../types";

export function scoreRiskAgent(
  candidate: CandidatePath,
  _context: AgentContext,
): AgentScore {
  const lowRiskScore = 1 - candidate.metrics.pathRisk;
  const reliabilityScore = candidate.metrics.pathReliability;
  const score = lowRiskScore * 0.6 + reliabilityScore * 0.4;

  return {
    score,
    rationale: `Path risk ${(candidate.metrics.pathRisk * 100).toFixed(1)}%, reliability ${(candidate.metrics.pathReliability * 100).toFixed(1)}% (score: ${(score * 100).toFixed(1)}%)`,
  };
}
