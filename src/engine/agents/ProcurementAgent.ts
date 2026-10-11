import type { AgentContext, AgentScore, CandidatePath } from "../types";

export function scoreProcurementAgent(
  candidate: CandidatePath,
  context: AgentContext,
): AgentScore {
  const supplier = candidate.metrics.supplier;
  if (context.offlineSupplierIds.has(supplier.id)) {
    return {
      score: 0,
      rationale: `Supplier ${supplier.id} is offline`,
      veto: `Supplier ${supplier.id} is offline`,
    };
  }

  const maxCapacity = Math.max(
    ...context.allCandidates.map((path) => path.metrics.supplier.capacity_per_week),
    1,
  );
  const capacityScore = supplier.capacity_per_week / maxCapacity;
  const reliabilityScore = supplier.reliability;

  return {
    score: reliabilityScore * 0.65 + capacityScore * 0.35,
    rationale: `Supplier ${supplier.id} reliability ${(supplier.reliability * 100).toFixed(1)}%, capacity ${supplier.capacity_per_week}`,
  };
}
