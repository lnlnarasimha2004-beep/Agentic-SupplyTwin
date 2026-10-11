import { Building2, TrendingUp, AlertTriangle, Route as RouteIcon } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import type { RetailerImpact, RetailerImpactStatus } from "../engine";

const money = (value: number) => `$${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
const pct = (value: number) => `${(value * 100).toFixed(1)}%`;

interface NetworkImpactViewProps {
  onSelectRetailer?: (retailerId: string) => void;
  isMobileTab?: boolean;
}

const statusBadge = (status: RetailerImpactStatus) => {
  switch (status) {
    case "unaffected":
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-green-500/10 text-green-400 border border-green-500/20">
          Unaffected
        </span>
      );
    case "rerouted":
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
          Rerouted
        </span>
      );
    case "degraded":
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
          Degraded
        </span>
      );
    case "unreachable":
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-red-500/10 text-red-400 border border-red-500/20">
          Unreachable
        </span>
      );
  }
};

export default function NetworkImpactView({
  onSelectRetailer,
  isMobileTab,
}: NetworkImpactViewProps) {
  const { networkImpact, destinationId, selectRetailer, simulationStatus } = useAppContext();

  if (!networkImpact) {
    return (
      <div className="glass rounded-2xl p-8 text-center text-xs text-gray-400 border border-white/10 m-4 sm:m-6">
        {simulationStatus === "running"
          ? "Computing network-wide impact across all retailers..."
          : "Run a simulation to analyze network-wide retailer impact."}
      </div>
    );
  }

  const handleRowClick = (retailer: RetailerImpact) => {
    selectRetailer(retailer.retailerId);
    onSelectRetailer?.(retailer.retailerId);
  };

  return (
    <div className={`space-y-4 ${isMobileTab ? "p-4 sm:p-6 pb-28" : "px-4 sm:px-6 pb-6"}`}>
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {/* KPI 1: Retailers Affected */}
        <div className="glass p-3.5 sm:p-4 rounded-2xl border border-white/10">
          <div className="flex items-center gap-2 mb-1.5">
            <Building2 className="w-3.5 h-3.5 text-brand-blue" />
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400">
              Retailers Affected
            </span>
          </div>
          <p className="text-base sm:text-lg font-bold text-white">
            {networkImpact.retailersAffected} / {networkImpact.totalRetailers}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">
            {pct(networkImpact.retailersAffectedRate)} of network
          </p>
        </div>

        {/* KPI 2: Est. Weekly Cost Impact (modelled) */}
        <div className="glass p-3.5 sm:p-4 rounded-2xl border border-white/10">
          <div className="flex items-center gap-2 mb-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-brand-purple" />
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400">
              Est. Weekly Cost Impact
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <p className="text-base sm:text-lg font-bold text-white">
              {networkImpact.estimatedWeeklyCostImpact >= 0 ? "+" : ""}
              {money(networkImpact.estimatedWeeklyCostImpact)}
            </p>
          </div>
          <p className="text-[10px] font-semibold text-amber-400/90 mt-0.5">
            (modelled)
          </p>
        </div>

        {/* KPI 3: Worst-Hit Retailer */}
        <div className="glass p-3.5 sm:p-4 rounded-2xl border border-white/10">
          <div className="flex items-center gap-2 mb-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400">
              Worst-Hit Retailer
            </span>
          </div>
          <p className="text-xs sm:text-sm font-bold text-white truncate">
            {networkImpact.worstHitRetailer
              ? `${networkImpact.worstHitRetailer.retailerName} (${networkImpact.worstHitRetailer.retailerId})`
              : "None"}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5 truncate">
            {networkImpact.worstHitRetailer
              ? networkImpact.worstHitRetailer.status === "unreachable"
                ? "Status: Unreachable"
                : `+${money(networkImpact.worstHitRetailer.deltaCost)} / batch`
              : "All operational"}
          </p>
        </div>

        {/* KPI 4: Share of Routes Lost */}
        <div className="glass p-3.5 sm:p-4 rounded-2xl border border-white/10">
          <div className="flex items-center gap-2 mb-1.5">
            <RouteIcon className="w-3.5 h-3.5 text-yellow-400" />
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400">
              Candidate Routes Lost
            </span>
          </div>
          <p className="text-base sm:text-lg font-bold text-white">
            {pct(networkImpact.shareOfCandidatePathsLost)}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">
            {networkImpact.totalBaselineCandidatesLost} lost of {networkImpact.totalBaselineCandidates}
          </p>
        </div>
      </div>

      {/* Retailers Table & Stacked Cards */}
      <div className="glass rounded-2xl border border-white/10 overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-white/5">
          <h3 className="text-xs font-bold uppercase tracking-widest text-white">
            Retailer Network Impact Breakdown
          </h3>
          <span className="text-[11px] text-gray-400">
            Click row to inspect on map
          </span>
        </div>

        {/* Mobile View: Stacked Cards */}
        <div className="md:hidden p-3 space-y-3">
          {networkImpact.retailers.map((r) => {
            const isSelected = r.retailerId === destinationId;
            return (
              <div
                key={r.retailerId}
                onClick={() => handleRowClick(r)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer active:scale-[0.98] ${
                  isSelected
                    ? "border-brand-blue bg-brand-blue/15 shadow-lg shadow-brand-blue/10"
                    : "border-white/10 bg-white/[0.02] hover:border-white/20"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="font-bold text-xs text-white">
                    {r.retailerName} <span className="text-gray-400">({r.retailerId})</span>
                  </div>
                  {statusBadge(r.status)}
                </div>

                <div className="space-y-1.5 text-xs text-gray-300 mb-2.5">
                  <div className="flex justify-between">
                    <span className="text-gray-500 text-[11px]">Baseline:</span>
                    <span className="font-mono text-[11px] truncate max-w-[200px]">
                      {r.baselineBestPath?.pathId ?? "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 text-[11px]">New Route:</span>
                    <span className="font-mono text-[11px] truncate max-w-[200px]">
                      {r.disruptedBestPath?.pathId ?? "No route (unreachable)"}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/5 text-center text-xs">
                  <div className="p-1 rounded bg-white/[0.03]">
                    <span className="text-[10px] text-gray-400 block">Delta Cost</span>
                    <span
                      className={`font-semibold ${
                        r.deltaCost > 0 ? "text-red-400" : r.deltaCost < 0 ? "text-green-400" : "text-gray-300"
                      }`}
                    >
                      {r.status === "unreachable" ? "N/A" : `${r.deltaCost >= 0 ? "+" : ""}${money(r.deltaCost)}`}
                    </span>
                  </div>
                  <div className="p-1 rounded bg-white/[0.03]">
                    <span className="text-[10px] text-gray-400 block">Delta Days</span>
                    <span
                      className={`font-semibold ${
                        r.deltaDays > 0 ? "text-red-400" : r.deltaDays < 0 ? "text-green-400" : "text-gray-300"
                      }`}
                    >
                      {r.status === "unreachable" ? "N/A" : `${r.deltaDays >= 0 ? "+" : ""}${r.deltaDays.toFixed(1)}d`}
                    </span>
                  </div>
                </div>

                <div className="mt-2 text-right text-[10px] text-brand-blue font-semibold">
                  Tap to view route &rarr;
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop & Tablet: Wide Table */}
        <div className="hidden md:block overflow-x-auto custom-scrollbar">
          <table className="min-w-[700px] w-full text-left text-xs">
            <thead className="text-gray-500 uppercase bg-white/[0.02]">
              <tr>
                <th className="p-3">Retailer</th>
                <th className="p-3">Status</th>
                <th className="p-3">Baseline Route</th>
                <th className="p-3">New Route</th>
                <th className="p-3">Delta Cost</th>
                <th className="p-3">Delta Days</th>
              </tr>
            </thead>
            <tbody>
              {networkImpact.retailers.map((r) => {
                const isSelected = r.retailerId === destinationId;
                return (
                  <tr
                    key={r.retailerId}
                    onClick={() => handleRowClick(r)}
                    className={`border-t border-white/5 cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-brand-blue/15 font-semibold text-white"
                        : "hover:bg-white/[0.03] text-gray-200"
                    }`}
                  >
                    <td className="p-3">
                      <span className="font-bold text-white">{r.retailerName}</span>{" "}
                      <span className="text-gray-400 font-mono">({r.retailerId})</span>
                    </td>
                    <td className="p-3">{statusBadge(r.status)}</td>
                    <td className="p-3 font-mono text-[11px] text-gray-400 max-w-[200px] truncate">
                      {r.baselineBestPath?.pathId ?? "N/A"}
                    </td>
                    <td className="p-3 font-mono text-[11px] text-gray-300 max-w-[200px] truncate">
                      {r.disruptedBestPath?.pathId ?? (
                        <span className="text-red-400 italic">No feasible route</span>
                      )}
                    </td>
                    <td
                      className={`p-3 font-mono ${
                        r.status === "unreachable"
                          ? "text-gray-500"
                          : r.deltaCost > 0
                            ? "text-red-400"
                            : r.deltaCost < 0
                              ? "text-green-400"
                              : "text-gray-300"
                      }`}
                    >
                      {r.status === "unreachable" ? "N/A" : `${r.deltaCost >= 0 ? "+" : ""}${money(r.deltaCost)}`}
                    </td>
                    <td
                      className={`p-3 font-mono ${
                        r.status === "unreachable"
                          ? "text-gray-500"
                          : r.deltaDays > 0
                            ? "text-red-400"
                            : r.deltaDays < 0
                              ? "text-green-400"
                              : "text-gray-300"
                      }`}
                    >
                      {r.status === "unreachable" ? "N/A" : `${r.deltaDays >= 0 ? "+" : ""}${r.deltaDays.toFixed(1)}d`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

