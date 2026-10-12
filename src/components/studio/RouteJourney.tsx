import React, { useMemo } from "react";
import {
  PackageCheck,
  Ship,
  Factory,
  Boxes,
  Store,
  MapPin,
  Truck,
  Train,
  Plane,
  ArrowRight,
  ArrowDown,
  Sparkles,
} from "lucide-react";
import type { CandidatePath, RankedCandidate } from "../../engine/types";
import type { LocationNode, Route } from "../../types/supply";

export interface RouteJourneyProps {
  title?: string;
  badge?: React.ReactNode;
  candidate: CandidatePath | RankedCandidate | null;
  baselineCandidate?: CandidatePath | RankedCandidate | null;
  locations: LocationNode[];
  isBaseline?: boolean;
  className?: string;
}

const TYPE_COLORS: Record<string, string> = {
  supplier: "#22c55e",
  port: "#14b8a6",
  factory: "#0ea5e9",
  warehouse: "#a855f7",
  retailer: "#f97316",
};

const TYPE_ICONS: Record<string, React.ElementType> = {
  supplier: PackageCheck,
  port: Ship,
  factory: Factory,
  warehouse: Boxes,
  retailer: Store,
};

const MODE_ICONS: Record<string, React.ElementType> = {
  road: Truck,
  rail: Train,
  sea: Ship,
  air: Plane,
};

const typeOf = (type: string) => type.trim().toLowerCase();
const money = (val: number) => `$${val.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

export default function RouteJourney({
  title,
  badge,
  candidate,
  baselineCandidate,
  locations,
  isBaseline = false,
  className = "",
}: RouteJourneyProps) {
  const locationMap = useMemo(() => {
    return new Map<string, LocationNode>(locations.map((loc) => [loc.id, loc]));
  }, [locations]);

  const baselineNodeIds = useMemo(() => {
    if (!baselineCandidate) return new Set<string>();
    return new Set(baselineCandidate.nodeIds);
  }, [baselineCandidate]);

  const baselineRouteIds = useMemo(() => {
    if (!baselineCandidate) return new Set<string>();
    return new Set(baselineCandidate.routes.map((r) => r.route_id));
  }, [baselineCandidate]);

  if (!candidate || candidate.nodeIds.length === 0) {
    return (
      <div className={`p-4 rounded-2xl glass border border-white/10 text-center text-xs text-gray-500 ${className}`}>
        No route path candidates available.
      </div>
    );
  }

  const { nodeIds, routes } = candidate;

  return (
    <div className={`rounded-2xl glass border border-white/10 p-4 sm:p-5 ${className}`}>
      {(title || badge) && (
        <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-white/5 flex-wrap">
          {title && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-300">
                {title}
              </span>
              <span className="text-[11px] font-mono text-gray-500">({candidate.pathId})</span>
            </div>
          )}
          {badge && <div>{badge}</div>}
        </div>
      )}

      {/* DESKTOP VIEW: Horizontal Step Chain */}
      <div className="hidden md:flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
        {nodeIds.map((nodeId, idx) => {
          const loc = locationMap.get(nodeId);
          const typeKey = loc ? typeOf(loc.type) : "location";
          const Icon = TYPE_ICONS[typeKey] ?? MapPin;
          const nodeColor = TYPE_COLORS[typeKey] ?? "#0ea5e9";
          const isNodeChanged =
            !isBaseline &&
            Boolean(baselineCandidate) &&
            (!baselineNodeIds.has(nodeId) || baselineCandidate?.nodeIds[idx] !== nodeId);

          const route = routes[idx] as Route | undefined;
          const ModeIcon = route ? MODE_ICONS[route.mode.toLowerCase()] ?? Truck : null;
          const isLegChanged =
            !isBaseline &&
            Boolean(baselineCandidate) &&
            Boolean(route) &&
            (!baselineRouteIds.has(route!.route_id) ||
              baselineCandidate?.routes[idx]?.route_id !== route!.route_id);

          return (
            <React.Fragment key={`${nodeId}-${idx}`}>
              {/* Node Card */}
              <div
                className={`relative shrink-0 flex items-center gap-2.5 p-3 rounded-xl border transition-all ${
                  isNodeChanged
                    ? "bg-amber-500/10 border-amber-500/40 shadow-lg shadow-amber-500/5 ring-1 ring-amber-500/30"
                    : "bg-white/[0.03] border-white/10 hover:border-white/20"
                }`}
              >
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-md text-white"
                  style={{ backgroundColor: nodeColor }}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 pr-1">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-bold text-white truncate max-w-[120px]">
                      {loc?.name ?? nodeId}
                    </p>
                    {isNodeChanged && (
                      <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        Detour
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-gray-400 font-mono truncate">
                    {loc?.id ?? nodeId} • {loc?.city ?? loc?.type ?? "Node"}
                  </p>
                </div>
              </div>

              {/* Connector Leg */}
              {route && (
                <div className="shrink-0 flex flex-col items-center justify-center px-1">
                  <div
                    className={`flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-mono font-semibold ${
                      isLegChanged
                        ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                        : "bg-white/5 text-gray-400 border-white/10"
                    }`}
                  >
                    {ModeIcon && <ModeIcon className="w-3 h-3" />}
                    <span>{money(route.cost_usd_per_batch)}</span>
                    <span className="text-gray-500">•</span>
                    <span>{route.transit_days}d</span>
                  </div>
                  <div className="flex items-center text-gray-500 my-0.5">
                    <div
                      className={`h-[1px] w-6 ${
                        isLegChanged ? "bg-amber-500/60" : "bg-white/20"
                      }`}
                    />
                    <ArrowRight
                      className={`w-3.5 h-3.5 -ml-1 ${
                        isLegChanged ? "text-amber-400" : "text-gray-400"
                      }`}
                    />
                  </div>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* MOBILE VIEW: Vertical Step Chain */}
      <div className="md:hidden space-y-2">
        {nodeIds.map((nodeId, idx) => {
          const loc = locationMap.get(nodeId);
          const typeKey = loc ? typeOf(loc.type) : "location";
          const Icon = TYPE_ICONS[typeKey] ?? MapPin;
          const nodeColor = TYPE_COLORS[typeKey] ?? "#0ea5e9";
          const isNodeChanged =
            !isBaseline &&
            Boolean(baselineCandidate) &&
            (!baselineNodeIds.has(nodeId) || baselineCandidate?.nodeIds[idx] !== nodeId);

          const route = routes[idx] as Route | undefined;
          const ModeIcon = route ? MODE_ICONS[route.mode.toLowerCase()] ?? Truck : null;
          const isLegChanged =
            !isBaseline &&
            Boolean(baselineCandidate) &&
            Boolean(route) &&
            (!baselineRouteIds.has(route!.route_id) ||
              baselineCandidate?.routes[idx]?.route_id !== route!.route_id);

          return (
            <React.Fragment key={`m-${nodeId}-${idx}`}>
              {/* Node Card */}
              <div
                className={`flex items-center gap-3 p-3 rounded-xl border ${
                  isNodeChanged
                    ? "bg-amber-500/10 border-amber-500/40 shadow-sm ring-1 ring-amber-500/30"
                    : "bg-white/[0.03] border-white/10"
                }`}
              >
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-md text-white"
                  style={{ backgroundColor: nodeColor }}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-bold text-white truncate">
                      {loc?.name ?? nodeId}
                    </p>
                    {isNodeChanged && (
                      <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        Detour
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-400 font-mono">
                    {loc?.id ?? nodeId} • {loc?.city ?? loc?.type ?? "Node"}
                  </p>
                </div>
              </div>

              {/* Vertical Connector Leg */}
              {route && (
                <div className="flex items-center gap-3 pl-4 py-0.5">
                  <div className="flex flex-col items-center text-gray-500">
                    <div
                      className={`w-[2px] h-3 ${
                        isLegChanged ? "bg-amber-500/60" : "bg-white/20"
                      }`}
                    />
                    <ArrowDown
                      className={`w-3.5 h-3.5 ${
                        isLegChanged ? "text-amber-400" : "text-gray-400"
                      }`}
                    />
                  </div>
                  <div
                    className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-semibold ${
                      isLegChanged
                        ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                        : "bg-white/5 text-gray-400 border-white/10"
                    }`}
                  >
                    {ModeIcon && <ModeIcon className="w-3 h-3" />}
                    <span>{route.mode.toUpperCase()}</span>
                    <span className="text-gray-500">•</span>
                    <span>{money(route.cost_usd_per_batch)}</span>
                    <span className="text-gray-500">•</span>
                    <span>{route.transit_days}d</span>
                  </div>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Summary Footer for the journey */}
      <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] font-mono text-gray-400 flex-wrap gap-2">
        <span>{routes.length} transit legs • {nodeIds.length} facilities</span>
        <div className="flex items-center gap-3">
          <span>Cost: <strong className="text-white">{money(candidate.metrics.totalCost)}</strong></span>
          <span>Transit: <strong className="text-white">{candidate.metrics.totalDays.toFixed(1)} days</strong></span>
          <span>Risk: <strong className="text-white">{(candidate.metrics.pathRisk * 100).toFixed(1)}%</strong></span>
        </div>
      </div>
    </div>
  );
}

