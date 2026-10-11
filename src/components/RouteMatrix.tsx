import { useState } from "react";
import { Route, Network } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import NetworkImpactView from "./NetworkImpactView";

const money = (value: number) => `$${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
const pct = (value: number) => `${(value * 100).toFixed(1)}%`;

interface RouteMatrixProps {
  onSelectCandidate?: (pathId: string) => void;
  isMobileTab?: boolean;
}

export default function RouteMatrix({ onSelectCandidate, isMobileTab }: RouteMatrixProps = {}) {
  const { decisionResult, simulationStatus, previewPathId, setPreviewPathId } = useAppContext();
  const [activeView, setActiveView] = useState<"matrix" | "impact">("matrix");
  const candidates = decisionResult?.rankedCandidates ?? [];

  const handleCardClick = (pathId: string) => {
    setPreviewPathId(previewPathId === pathId ? null : pathId);
    onSelectCandidate?.(pathId);
  };

  const segmentedToggle = (
    <div className="flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10 shrink-0">
      <button
        type="button"
        onClick={() => setActiveView("matrix")}
        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 min-h-[36px] ${
          activeView === "matrix"
            ? "bg-brand-blue text-white shadow-md shadow-brand-blue/20"
            : "text-gray-400 hover:text-white"
        }`}
      >
        <Route className="w-3.5 h-3.5" />
        Route Matrix
      </button>
      <button
        type="button"
        onClick={() => setActiveView("impact")}
        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 min-h-[36px] ${
          activeView === "impact"
            ? "bg-brand-blue text-white shadow-md shadow-brand-blue/20"
            : "text-gray-400 hover:text-white"
        }`}
      >
        <Network className="w-3.5 h-3.5" />
        Network Impact
      </button>
    </div>
  );

  if (isMobileTab) {
    return (
      <div className="space-y-4">
        {/* Mobile top segmented toggle */}
        <div className="px-4 pt-4 sm:px-6 sm:pt-6 flex justify-center">
          {segmentedToggle}
        </div>

        {activeView === "impact" ? (
          <NetworkImpactView isMobileTab={true} onSelectRetailer={onSelectCandidate} />
        ) : (
          <section className="p-4 sm:p-6 pb-28 space-y-4 pt-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Route className="w-4 h-4 text-brand-blue" />
                <h2 className="text-xs font-bold uppercase tracking-widest text-white">
                  Candidate Routes
                </h2>
              </div>
              <span className="text-xs font-mono text-gray-400">
                {candidates.length} options
              </span>
            </div>

            {candidates.length > 0 ? (
              <div className="space-y-3">
                {candidates.map((candidate) => (
                  <div
                    key={candidate.pathId}
                    onClick={() => handleCardClick(candidate.pathId)}
                    className={`glass p-4 rounded-2xl border transition-all cursor-pointer active:scale-[0.98] ${
                      previewPathId === candidate.pathId
                        ? "border-brand-blue bg-brand-blue/15 shadow-lg shadow-brand-blue/20"
                        : "border-white/10 hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                          candidate.status === "Optimal"
                            ? "bg-green-500/10 text-green-400 border border-green-500/20"
                            : candidate.status === "Vetoed"
                              ? "bg-red-500/10 text-red-400 border border-red-500/20"
                              : "bg-white/5 text-gray-300 border border-white/10"
                        }`}
                      >
                        {candidate.status}
                      </span>
                      <span className="text-xs font-mono font-bold text-white">
                        Score: {pct(candidate.weightedScore)}
                      </span>
                    </div>

                    <p className="text-xs font-semibold text-gray-200 mb-3 break-all leading-snug">
                      {candidate.pathId}
                    </p>

                    <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-white/5 text-center">
                      <div className="p-1.5 rounded-lg bg-white/[0.03]">
                        <p className="text-[10px] text-gray-400 uppercase font-bold">Cost</p>
                        <p className="text-xs font-bold text-white mt-0.5">{money(candidate.metrics.totalCost)}</p>
                      </div>
                      <div className="p-1.5 rounded-lg bg-white/[0.03]">
                        <p className="text-[10px] text-gray-400 uppercase font-bold">Days</p>
                        <p className="text-xs font-bold text-white mt-0.5">{candidate.metrics.totalDays.toFixed(1)}d</p>
                      </div>
                      <div className="p-1.5 rounded-lg bg-white/[0.03]">
                        <p className="text-[10px] text-gray-400 uppercase font-bold">Risk</p>
                        <p className="text-xs font-bold text-white mt-0.5">{pct(candidate.metrics.pathRisk)}</p>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-end text-[11px] text-brand-blue font-semibold">
                      Tap to preview on map &rarr;
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="glass rounded-2xl p-6 text-center text-xs text-gray-400 border border-white/10">
                {simulationStatus === "running"
                  ? "Scoring candidate routes..."
                  : "Run a simulation to populate candidate routes."}
              </div>
            )}
          </section>
        )}
      </div>
    );
  }

  return (
    <section className="px-4 sm:px-6 pb-6">
      {activeView === "impact" ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">
              Network Optimization & Impact
            </h2>
            {segmentedToggle}
          </div>
          <NetworkImpactView isMobileTab={false} onSelectRetailer={onSelectCandidate} />
        </div>
      ) : (
        <div className="glass rounded-2xl border border-white/10 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
            <div className="flex items-center gap-2">
              <Route className="w-4 h-4 text-brand-blue" />
              <h2 className="text-xs font-bold uppercase tracking-widest text-white">
                Multi-Route Optimization Matrix
              </h2>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-xs text-gray-400 hidden sm:inline">
                {candidates.length} candidates
              </span>
              {segmentedToggle}
            </div>
          </div>

          {/* Stacked cards for mobile below md */}
          <div className="md:hidden p-3 space-y-3">
            {candidates.length > 0 ? (
              candidates.map((candidate) => (
                <div
                  key={candidate.pathId}
                  onClick={() => handleCardClick(candidate.pathId)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    previewPathId === candidate.pathId
                      ? "border-brand-blue bg-brand-blue/15"
                      : "border-white/10 bg-white/[0.02]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        candidate.status === "Optimal"
                          ? "bg-green-500/10 text-green-400 border border-green-500/20"
                          : candidate.status === "Vetoed"
                            ? "bg-red-500/10 text-red-400 border border-red-500/20"
                            : "bg-white/5 text-gray-300 border border-white/10"
                      }`}
                    >
                      {candidate.status}
                    </span>
                    <span className="text-xs font-mono font-bold text-white">
                      Score: {pct(candidate.weightedScore)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-200 mb-2 truncate">{candidate.pathId}</p>
                  <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
                    <div className="p-1 rounded bg-white/5">
                      <span className="text-[10px] text-gray-400 block">Cost</span>
                      <span className="font-semibold text-white">{money(candidate.metrics.totalCost)}</span>
                    </div>
                    <div className="p-1 rounded bg-white/5">
                      <span className="text-[10px] text-gray-400 block">Days</span>
                      <span className="font-semibold text-white">{candidate.metrics.totalDays.toFixed(1)}</span>
                    </div>
                    <div className="p-1 rounded bg-white/5">
                      <span className="text-[10px] text-gray-400 block">Risk</span>
                      <span className="font-semibold text-white">{pct(candidate.metrics.pathRisk)}</span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="p-4 text-center text-xs text-gray-400">
                {simulationStatus === "running" ? "Scoring candidate routes..." : "Run a simulation to populate the matrix."}
              </p>
            )}
          </div>

          {/* Wide table for md and desktop */}
          <div className="hidden md:block overflow-x-auto custom-scrollbar">
            <table className="min-w-[900px] w-full text-left text-xs">
              <thead className="text-gray-500 uppercase bg-white/[0.02]">
                <tr>
                  <th className="p-3">Status</th>
                  <th className="p-3">Route</th>
                  <th className="p-3">Cost</th>
                  <th className="p-3">Days</th>
                  <th className="p-3">Risk</th>
                  <th className="p-3">Logistics</th>
                  <th className="p-3">Procurement</th>
                  <th className="p-3">Finance</th>
                  <th className="p-3">Risk Agent</th>
                  <th className="p-3">Score</th>
                </tr>
              </thead>
              <tbody>
                {candidates.length > 0 ? (
                  candidates.map((candidate) => (
                    <tr
                      key={candidate.pathId}
                      onMouseEnter={() => setPreviewPathId(candidate.pathId)}
                      onMouseLeave={() => setPreviewPathId(null)}
                      onClick={() => setPreviewPathId(previewPathId === candidate.pathId ? null : candidate.pathId)}
                      className={`border-t border-white/5 cursor-pointer transition-colors ${
                        previewPathId === candidate.pathId ? "bg-brand-blue/10" : "hover:bg-white/[0.03]"
                      }`}
                    >
                      <td className="p-3">
                        <span
                          className={`px-2 py-1 rounded-md text-[10px] font-bold ${
                            candidate.status === "Optimal"
                              ? "bg-green-500/10 text-green-400 border border-green-500/20"
                              : candidate.status === "Vetoed"
                                ? "bg-red-500/10 text-red-400 border border-red-500/20"
                                : "bg-white/5 text-gray-300 border border-white/10"
                          }`}
                        >
                          {candidate.status}
                        </span>
                      </td>
                      <td className="p-3 text-gray-200 max-w-[280px] truncate">{candidate.pathId}</td>
                      <td className="p-3 text-gray-300">{money(candidate.metrics.totalCost)}</td>
                      <td className="p-3 text-gray-300">{candidate.metrics.totalDays.toFixed(1)}</td>
                      <td className="p-3 text-gray-300">{pct(candidate.metrics.pathRisk)}</td>
                      <td className="p-3 text-gray-300">{pct(candidate.agentScores.logistics.score)}</td>
                      <td className="p-3 text-gray-300">{pct(candidate.agentScores.procurement.score)}</td>
                      <td className="p-3 text-gray-300">{pct(candidate.agentScores.finance.score)}</td>
                      <td className="p-3 text-gray-300">{pct(candidate.agentScores.risk.score)}</td>
                      <td className="p-3 text-white font-bold">{pct(candidate.weightedScore)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={10} className="p-5 text-center text-gray-500">
                      {simulationStatus === "running"
                        ? "Scoring candidate routes..."
                        : "Run a simulation to populate the matrix."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
