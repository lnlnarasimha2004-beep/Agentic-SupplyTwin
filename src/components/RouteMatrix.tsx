import { Route } from "lucide-react";
import { useAppContext } from "../context/AppContext";

const money = (value: number) => `$${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
const pct = (value: number) => `${(value * 100).toFixed(1)}%`;

export default function RouteMatrix() {
  const { decisionResult, simulationStatus, previewPathId, setPreviewPathId } = useAppContext();
  const candidates = decisionResult?.rankedCandidates ?? [];

  return (
    <section className="px-6 pb-6">
      <div className="glass rounded-2xl border border-white/10 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            <Route className="w-4 h-4 text-brand-blue" />
            <h2 className="text-[10px] font-bold uppercase tracking-widest text-white">
              Multi-Route Optimization Matrix
            </h2>
          </div>
          <span className="text-[10px] text-gray-500">
            {candidates.length} candidates
          </span>
        </div>
        <div className="overflow-x-auto custom-scrollbar">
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
    </section>
  );
}
