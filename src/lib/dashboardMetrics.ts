import type { SupplyChainData, LocationNode, Route } from "../types/supply";
import type { DecisionResult } from "../engine/types";
import type { NetworkImpactResult } from "../engine/networkImpact";
import type { StatusTone } from "../components/ui/StatusBadge";
import type { DecisionStatus } from "./decisionWorkflow";

export interface FacilitiesOnlineResult {
  online: number;
  total: number;
}

export interface RoutesAvailableResult {
  available: number;
  total: number;
}

export interface RetailersAtRiskResult {
  affected: number;
  total: number;
  rate: number;
}

export interface NetworkCompositionResult {
  nodesByType: Record<string, number>;
  routesByMode: Record<string, number>;
  totalNodes: number;
  totalRoutes: number;
}

export interface DashboardAlert {
  id: string;
  kind:
    | "node_offline"
    | "route_offline"
    | "route_degraded"
    | "retailer_unreachable"
    | "retailer_rerouted"
    | "retailer_degraded";
  severity: "critical" | "warning" | "info";
  title: string;
  description: string;
  targetId: string;
}

/**
 * Total nodes minus nodes removed or offline in the last run (all online before any run).
 */
export function facilitiesOnline(
  data: SupplyChainData | null,
  lastResult: DecisionResult | null,
): FacilitiesOnlineResult {
  if (!data) return { online: 0, total: 0 };
  const total = data.locations.length;
  if (!lastResult) return { online: total, total };

  const removedNodeIds = new Set(
    lastResult.affectedAssets
      .filter((a) => a.kind === "removed_node")
      .map((a) => a.id),
  );

  const online = Math.max(0, total - removedNodeIds.size);
  return { online, total };
}

/**
 * Total routes minus removed routes in the last run (all available before any run).
 */
export function routesAvailable(
  data: SupplyChainData | null,
  lastResult: DecisionResult | null,
): RoutesAvailableResult {
  if (!data) return { available: 0, total: 0 };
  const total = data.routes.length;
  if (!lastResult) return { available: total, total };

  const removedRouteIds = new Set(
    lastResult.affectedAssets
      .filter((a) => a.kind === "removed_route")
      .map((a) => a.id),
  );

  const available = Math.max(0, total - removedRouteIds.size);
  return { available, total };
}

/**
 * Share of baseline candidate paths still available after the last run (100% before any run).
 */
export function routeAvailabilityPct(
  data: SupplyChainData | null,
  lastResult: DecisionResult | null,
  networkImpact: NetworkImpactResult | null,
): number {
  if (!data || !lastResult) return 100;
  if (networkImpact && networkImpact.totalBaselineCandidates > 0) {
    const availablePaths =
      networkImpact.totalBaselineCandidates - networkImpact.totalBaselineCandidatesLost;
    return Math.max(
      0,
      Math.min(100, (availablePaths / networkImpact.totalBaselineCandidates) * 100),
    );
  }
  const totalPaths =
    (lastResult.rankedCandidates?.length ?? 0) +
    (lastResult.baselineCandidatesLost ?? 0);
  if (totalPaths > 0) {
    const available = totalPaths - (lastResult.baselineCandidatesLost ?? 0);
    return Math.max(0, Math.min(100, (available / totalPaths) * 100));
  }
  return 100;
}

/**
 * Retailers affected / total from networkImpact, or null before a run.
 */
export function retailersAtRisk(
  networkImpact: NetworkImpactResult | null,
): RetailersAtRiskResult | null {
  if (!networkImpact) return null;
  return {
    affected: networkImpact.retailersAffected,
    total: networkImpact.totalRetailers,
    rate: networkImpact.retailersAffectedRate,
  };
}

/**
 * Modelled weekly exposure from networkImpact, labelled 'modelled', or null before a run.
 */
export function modelledWeeklyExposure(
  networkImpact: NetworkImpactResult | null,
): number | null {
  if (!networkImpact) return null;
  return networkImpact.estimatedWeeklyCostImpact;
}

/**
 * Counts of nodes by type and routes by mode.
 */
export function networkComposition(
  data: SupplyChainData | null,
): NetworkCompositionResult {
  if (!data) {
    return {
      nodesByType: {},
      routesByMode: {},
      totalNodes: 0,
      totalRoutes: 0,
    };
  }

  const nodesByType: Record<string, number> = {};
  for (const loc of data.locations) {
    const t = loc.type.trim().toLowerCase();
    nodesByType[t] = (nodesByType[t] ?? 0) + 1;
  }

  const routesByMode: Record<string, number> = {};
  for (const r of data.routes) {
    const m = r.mode.trim().toLowerCase();
    routesByMode[m] = (routesByMode[m] ?? 0) + 1;
  }

  return {
    nodesByType,
    routesByMode,
    totalNodes: data.locations.length,
    totalRoutes: data.routes.length,
  };
}

/**
 * Status tone helpers mapping values to tones.
 */
export function availabilityStatusTone(pct: number): StatusTone {
  if (pct >= 95) return "success";
  if (pct >= 80) return "warning";
  return "danger";
}

export function facilitiesStatusTone(
  online: number,
  total: number,
  hasRun: boolean,
): StatusTone {
  if (!hasRun) return "neutral";
  if (total === 0) return "neutral";
  const ratio = online / total;
  if (ratio >= 0.95) return "success";
  if (ratio >= 0.8) return "warning";
  return "danger";
}

export function retailersRiskStatusTone(
  atRisk: RetailersAtRiskResult | null,
): StatusTone {
  if (!atRisk) return "neutral";
  if (atRisk.affected === 0) return "success";
  if (atRisk.affected <= atRisk.total / 3) return "warning";
  return "danger";
}

export function exposureStatusTone(exposure: number | null): StatusTone {
  if (exposure === null) return "neutral";
  if (exposure <= 0) return "success";
  if (exposure < 50000) return "warning";
  return "danger";
}

export function decisionStatusTone(status?: DecisionStatus | string): StatusTone {
  if (!status) return "neutral";
  switch (status) {
    case "Approved":
      return "success";
    case "Rejected":
      return "danger";
    case "Pending approval":
      return "warning";
    case "Draft":
    default:
      return "neutral";
  }
}

/**
 * Alerts derived strictly from the last run results.
 */
export function deriveAlerts(
  lastResult: DecisionResult | null,
  networkImpact: NetworkImpactResult | null,
): DashboardAlert[] {
  if (!lastResult && !networkImpact) return [];
  const alerts: DashboardAlert[] = [];

  // Offline / degraded nodes and routes
  if (lastResult) {
    for (const asset of lastResult.affectedAssets) {
      if (asset.kind === "removed_node") {
        alerts.push({
          id: `node-off-${asset.id}`,
          kind: "node_offline",
          severity: "critical",
          title: `Facility Offline: ${asset.id}`,
          description: asset.description,
          targetId: asset.id,
        });
      } else if (asset.kind === "removed_route") {
        alerts.push({
          id: `route-off-${asset.id}`,
          kind: "route_offline",
          severity: "critical",
          title: `Corridor Closed: ${asset.id}`,
          description: asset.description,
          targetId: asset.id,
        });
      } else if (asset.kind === "degraded_route") {
        alerts.push({
          id: `route-deg-${asset.id}`,
          kind: "route_degraded",
          severity: "warning",
          title: `Corridor Congested: ${asset.id}`,
          description: asset.description,
          targetId: asset.id,
        });
      }
    }
  }

  // Retailer status alerts from networkImpact
  if (networkImpact) {
    for (const r of networkImpact.retailers) {
      if (r.status === "unreachable") {
        alerts.push({
          id: `ret-unreach-${r.retailerId}`,
          kind: "retailer_unreachable",
          severity: "critical",
          title: `Retailer Unreachable: ${r.retailerName} (${r.retailerId})`,
          description: "All inbound feasible corridors eliminated.",
          targetId: r.retailerId,
        });
      } else if (r.status === "rerouted") {
        alerts.push({
          id: `ret-reroute-${r.retailerId}`,
          kind: "retailer_rerouted",
          severity: "warning",
          title: `Retailer Rerouted: ${r.retailerName} (${r.retailerId})`,
          description: `Dispatched fallback path (+$${r.deltaCost.toFixed(0)}, +${r.deltaDays.toFixed(1)}d transit).`,
          targetId: r.retailerId,
        });
      } else if (r.status === "degraded") {
        alerts.push({
          id: `ret-deg-${r.retailerId}`,
          kind: "retailer_degraded",
          severity: "warning",
          title: `Retailer Degraded: ${r.retailerName} (${r.retailerId})`,
          description: `Transit prolonged by +${r.deltaDays.toFixed(1)} days.`,
          targetId: r.retailerId,
        });
      }
    }
  }

  return alerts;
}
