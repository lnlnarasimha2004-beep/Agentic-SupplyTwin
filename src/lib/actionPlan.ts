import type { DecisionRecord } from "../context/AppContext";

export interface ActionPlanData {
  header: {
    decisionId: string;
    decisionStatus: string;
    timestamp: string;
    incidentName: string;
    scenarioDescription: string;
    reviewer?: string;
    comment?: string;
  };
  summary: {
    removedNodes: string[];
    removedRoutes: string[];
    degradedRoutes: string[];
    retailersAffected: number;
    totalRetailers: number;
    retailersAffectedRate: number;
    estimatedWeeklyCostImpact: number;
  };
  actions: {
    logistics: Array<{
      retailerId: string;
      retailerName: string;
      status: string;
      fromRoute: string;
      toRoute: string;
      deltaCost: number;
      deltaDays: number;
    }>;
    procurement: {
      removedSuppliers: string[];
      activeSuppliers: string[];
      notes: string[];
    };
    finance: {
      totalDeltaCostPerBatch: number;
      estimatedWeeklyCostImpact: number;
      worstHitRetailer: string;
      notes: string[];
    };
    risk: {
      highRiskLegs: Array<{
        routeId: string;
        fromId: string;
        toId: string;
        mode: string;
        riskScore: number;
      }>;
      notes: string[];
    };
  };
  retailers: Array<{
    retailerId: string;
    retailerName: string;
    baselineRoute: string;
    newRoute: string;
    deltaCost: number;
    deltaDays: number;
    status: string;
  }>;
  assumptions: string;
}

const money = (val: number) => `$${val.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
const pct = (val: number) => `${(val * 100).toFixed(1)}%`;

export function generateActionPlan(decision: DecisionRecord): ActionPlanData {
  const { decisionResult, networkImpactResult } = decision;

  // Affected assets
  const removedNodes = (decisionResult?.affectedAssets ?? [])
    .filter((a) => a.kind === "removed_node")
    .map((a) => a.id);
  const removedRoutes = (decisionResult?.affectedAssets ?? [])
    .filter((a) => a.kind === "removed_route")
    .map((a) => a.id);
  const degradedRoutes = (decisionResult?.affectedAssets ?? [])
    .filter((a) => a.kind === "degraded_route")
    .map((a) => a.id);

  // Logistics actions
  const retailerImpacts = networkImpactResult?.retailers ?? [];
  const logisticsActions = retailerImpacts
    .filter((r) => r.status !== "unaffected")
    .map((r) => ({
      retailerId: r.retailerId,
      retailerName: r.retailerName,
      status: r.status,
      fromRoute: r.baselineBestPath?.pathId ?? "N/A",
      toRoute: r.disruptedBestPath?.pathId ?? "No route (unreachable)",
      deltaCost: r.deltaCost,
      deltaDays: r.deltaDays,
    }));

  // Procurement
  const removedSuppliers = networkImpactResult?.removedSuppliers.map(
    (s) => `${s.name} (${s.id})`,
  ) ?? [];

  const activeSupplierSet = new Set<string>();
  retailerImpacts.forEach((r) => {
    if (r.disruptedBestPath?.metrics.supplier) {
      const sup = r.disruptedBestPath.metrics.supplier;
      activeSupplierSet.add(`${sup.name} (${sup.id})`);
    }
  });
  const activeSuppliers = Array.from(activeSupplierSet);

  const procurementNotes = [
    removedSuppliers.length > 0
      ? `Suppliers offline or removed: ${removedSuppliers.join(", ")}.`
      : "All baseline suppliers remain operational.",
    activeSuppliers.length > 0
      ? `Active primary suppliers servicing reallocated network: ${activeSuppliers.join(", ")}.`
      : "No viable supplier paths available for reachable demand.",
  ];

  // Finance
  const worstHit = networkImpactResult?.worstHitRetailer;
  const financeNotes = [
    `Single-batch destination delta: ${decision.deltas.cost >= 0 ? "+" : ""}${money(decision.deltas.cost)} (${(decision.deltas.costPct * 100).toFixed(1)}%).`,
    `Network-wide estimated weekly cost impact: ${money(decision.networkImpactSummary.estimatedWeeklyCostImpact)} (modelled estimate).`,
    worstHit
      ? `Highest cost variance: ${worstHit.retailerName} (${worstHit.retailerId}) at ${worstHit.status === "unreachable" ? "Unreachable (stockout risk)" : `${worstHit.deltaCost >= 0 ? "+" : ""}${money(worstHit.deltaCost)}/batch`}.`
      : "No retailer suffered cost increases.",
  ];

  // Risk legs
  const legMap = new Map<string, { routeId: string; fromId: string; toId: string; mode: string; riskScore: number }>();
  retailerImpacts.forEach((r) => {
    if (r.disruptedBestPath?.routes) {
      r.disruptedBestPath.routes.forEach((route) => {
        if (!legMap.has(route.route_id)) {
          legMap.set(route.route_id, {
            routeId: route.route_id,
            fromId: route.from_id,
            toId: route.to_id,
            mode: route.mode,
            riskScore: route.risk_score,
          });
        }
      });
    }
  });

  const highRiskLegs = Array.from(legMap.values())
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 5);

  const riskNotes = [
    highRiskLegs.length > 0
      ? `Highest risk leg in chosen paths: ${highRiskLegs[0].fromId} > ${highRiskLegs[0].toId} (${pct(highRiskLegs[0].riskScore)} risk).`
      : "No risk data available.",
    `Destination selected path risk: ${pct(decisionResult?.disrupted?.metrics.pathRisk ?? 0)}.`,
  ];

  // All retailers
  const retailers = retailerImpacts.map((r) => ({
    retailerId: r.retailerId,
    retailerName: r.retailerName,
    baselineRoute: r.baselineBestPath?.pathId ?? "N/A",
    newRoute: r.disruptedBestPath?.pathId ?? "Unreachable",
    deltaCost: r.deltaCost,
    deltaDays: r.deltaDays,
    status: r.status,
  }));

  return {
    header: {
      decisionId: decision.id,
      decisionStatus: decision.status,
      timestamp: new Date(decision.timestamp).toISOString(),
      incidentName: decision.scenarioName,
      scenarioDescription: decision.scenario?.description || "No disruption applied.",
      reviewer: decision.reviewer,
      comment: decision.comment,
    },
    summary: {
      removedNodes,
      removedRoutes,
      degradedRoutes,
      retailersAffected: decision.networkImpactSummary.retailersAffected,
      totalRetailers: decision.networkImpactSummary.totalRetailers,
      retailersAffectedRate: decision.networkImpactSummary.retailersAffectedRate,
      estimatedWeeklyCostImpact: decision.networkImpactSummary.estimatedWeeklyCostImpact,
    },
    actions: {
      logistics: logisticsActions,
      procurement: {
        removedSuppliers,
        activeSuppliers,
        notes: procurementNotes,
      },
      finance: {
        totalDeltaCostPerBatch: decision.deltas.cost,
        estimatedWeeklyCostImpact: decision.networkImpactSummary.estimatedWeeklyCostImpact,
        worstHitRetailer: decision.networkImpactSummary.worstHitRetailer,
        notes: financeNotes,
      },
      risk: {
        highRiskLegs,
        notes: riskNotes,
      },
    },
    retailers,
    assumptions: "Costs, times and risk scores come from the uploaded dataset and are modelled.",
  };
}

export function formatActionPlanText(plan: ActionPlanData): string {
  const lines: string[] = [];

  lines.push("================================================================================");
  lines.push("              AGENTIC SUPPLYTWIN - OPERATIONAL ACTION PLAN                      ");
  lines.push("================================================================================");
  lines.push("");
  lines.push(`Decision ID:    ${plan.header.decisionId}`);
  lines.push(`Status:         ${plan.header.decisionStatus.toUpperCase()}`);
  lines.push(`Date (ISO):     ${plan.header.timestamp}`);
  lines.push(`Incident:       ${plan.header.incidentName}`);
  lines.push(`Description:    ${plan.header.scenarioDescription}`);
  if (plan.header.reviewer) {
    lines.push(`Reviewer:       ${plan.header.reviewer}`);
  }
  if (plan.header.comment) {
    lines.push(`Review Comment: ${plan.header.comment}`);
  }
  lines.push("");
  lines.push("--------------------------------------------------------------------------------");
  lines.push("1. SITUATION SUMMARY");
  lines.push("--------------------------------------------------------------------------------");
  lines.push(`Retailers Affected:          ${plan.summary.retailersAffected} of ${plan.summary.totalRetailers} (${(plan.summary.retailersAffectedRate * 100).toFixed(1)}%)`);
  lines.push(`Modelled Weekly Cost Impact: ${money(plan.summary.estimatedWeeklyCostImpact)} (modelled estimate)`);
  lines.push(`Removed Nodes:               ${plan.summary.removedNodes.join(", ") || "None"}`);
  lines.push(`Removed Routes:              ${plan.summary.removedRoutes.join(", ") || "None"}`);
  lines.push(`Degraded Routes:             ${plan.summary.degradedRoutes.join(", ") || "None"}`);
  lines.push("");
  lines.push("--------------------------------------------------------------------------------");
  lines.push("2. RECOMMENDED ACTIONS BY OWNER");
  lines.push("--------------------------------------------------------------------------------");
  lines.push("");
  lines.push("[ LOGISTICS ]");
  if (plan.actions.logistics.length === 0) {
    lines.push("  - No rerouting required; all retail channels maintain baseline schedules.");
  } else {
    plan.actions.logistics.forEach((action) => {
      lines.push(`  * ${action.retailerName} (${action.retailerId}) - [${action.status.toUpperCase()}]:`);
      lines.push(`      From: ${action.fromRoute}`);
      lines.push(`      To:   ${action.toRoute}`);
      lines.push(`      Cost Delta: ${action.status === "unreachable" ? "N/A" : money(action.deltaCost)} | Transit Delta: ${action.status === "unreachable" ? "N/A" : `${action.deltaDays.toFixed(1)} days`}`);
    });
  }
  lines.push("");
  lines.push("[ PROCUREMENT ]");
  plan.actions.procurement.notes.forEach((note) => lines.push(`  * ${note}`));
  lines.push("");
  lines.push("[ FINANCE ]");
  plan.actions.finance.notes.forEach((note) => lines.push(`  * ${note}`));
  lines.push("");
  lines.push("[ RISK ]");
  plan.actions.risk.notes.forEach((note) => lines.push(`  * ${note}`));
  if (plan.actions.risk.highRiskLegs.length > 0) {
    lines.push("  * Priority transit legs requiring monitoring:");
    plan.actions.risk.highRiskLegs.forEach((leg) => {
      lines.push(`      Route ${leg.routeId} (${leg.fromId} > ${leg.toId}, ${leg.mode}): Risk score ${(leg.riskScore * 100).toFixed(1)}%`);
    });
  }
  lines.push("");
  lines.push("--------------------------------------------------------------------------------");
  lines.push("3. NETWORK RETAILERS BREAKDOWN");
  lines.push("--------------------------------------------------------------------------------");
  lines.push("Retailer | Status | Baseline Route | New Route | Delta Cost | Delta Days");
  plan.retailers.forEach((r) => {
    lines.push(
      `${r.retailerName} (${r.retailerId}) | ${r.status} | ${r.baselineRoute} | ${r.newRoute} | ${r.status === "unreachable" ? "N/A" : money(r.deltaCost)} | ${r.status === "unreachable" ? "N/A" : `${r.deltaDays.toFixed(1)}d`}`,
    );
  });
  lines.push("");
  lines.push("--------------------------------------------------------------------------------");
  lines.push(`ASSUMPTIONS: ${plan.assumptions}`);
  lines.push("================================================================================");

  return lines.join("\r\n");
}

