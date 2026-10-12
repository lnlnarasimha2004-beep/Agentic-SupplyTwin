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

  const maxCapacity =
    context.references?.maxCapacity ??
    (context.allCandidates.length > 0
      ? Math.max(
          ...context.allCandidates.map(
            (path) => path.metrics.supplier.capacity_per_week,
          ),
          1,
        )
      : supplier.capacity_per_week);

  const capacityScore =
    maxCapacity > 0
      ? Math.min(1, supplier.capacity_per_week / maxCapacity)
      : 1;
  const reliabilityScore = supplier.reliability;
  const score = reliabilityScore * 0.65 + capacityScore * 0.35;

  return {
    score,
    rationale: `Supplier ${supplier.id} reliability ${(supplier.reliability * 100).toFixed(1)}%, capacity ${supplier.capacity_per_week} (score: ${(score * 100).toFixed(1)}%)`,
  };
}
