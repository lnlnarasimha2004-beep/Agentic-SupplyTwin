import { Sparkles, ArrowRight, Download, CheckCircle2 } from "lucide-react";
import { motion } from "motion/react";
import { useAppContext } from "../context/AppContext";
import { toast } from "sonner";

const money = (value: number) => `$${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
const pct = (value: number) => `${(value * 100).toFixed(1)}%`;

const buildExplanation = (result: NonNullable<ReturnType<typeof useAppContext>["decisionResult"]>) => {
  if (!result.feasible || !result.disrupted) return result.explanation;
  const { facts } = result;
  const pieces = [
    `Selected ${facts.bestRoute}.`,
    `Cost ${money(facts.bestCost ?? 0)} and transit ${(facts.bestDays ?? 0).toFixed(1)} days.`,
    `Path risk ${pct(facts.bestRisk ?? 0)}.`,
  ];

  if (facts.runnerUpRoute) {
    pieces.push(
      `Runner-up ${facts.runnerUpRoute} is ${money(facts.costDifference ?? 0)} and ${(facts.daysDifference ?? 0).toFixed(1)} days different, with ${pct(facts.riskDifference ?? 0)} risk gap.`,
    );
  }

  return pieces.join(" ");
};

export default function AIEvaluation() {
  const { simulationStatus, decisionResult, scenarioId, weights } = useAppContext();
  const explanation = decisionResult ? buildExplanation(decisionResult) : "";

  const handleExport = () => {
    if (!decisionResult) {
      toast.error("No results to export. Run simulation first.");
      return;
    }

    const best = decisionResult.disrupted;
    const baseline = decisionResult.baseline;
    const report = [
      "Agentic SupplyTwin Simulation Report",
      "",
      `Scenario: ${scenarioId}`,
      `Weights: cost ${(weights.cost * 100).toFixed(0)}%, time ${(weights.time * 100).toFixed(0)}%, risk ${(weights.risk * 100).toFixed(0)}%, reliability ${(weights.reliability * 100).toFixed(0)}%`,
      "",
      best
        ? `Best route: ${best.pathId} | cost ${money(best.metrics.totalCost)} | days ${best.metrics.totalDays.toFixed(1)} | risk ${pct(best.metrics.pathRisk)}`
        : `Best route: ${decisionResult.explanation}`,
      baseline
        ? `Baseline: ${baseline.pathId} | cost ${money(baseline.metrics.totalCost)} | days ${baseline.metrics.totalDays.toFixed(1)}`
        : "Baseline: unavailable",
      `Delta: ${money(decisionResult.deltaCost)} | ${decisionResult.deltaDays.toFixed(1)} days`,
      "",
      "Top 5 alternatives:",
      ...decisionResult.rankedCandidates.slice(0, 5).map((candidate, index) =>
        `${index + 1}. ${candidate.pathId} | ${candidate.status} | score ${candidate.weightedScore.toFixed(3)} | cost ${money(candidate.metrics.totalCost)} | days ${candidate.metrics.totalDays.toFixed(1)}`,
      ),
      "",
      "Log:",
      ...decisionResult.log,
    ].join("\n");

    const element = document.createElement("a");
    const file = new Blob([report], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = `simulation-report-${new Date().getTime()}.txt`;
    document.body.appendChild(element);
    element.click();
    element.remove();
    URL.revokeObjectURL(element.href);
    toast.success("Simulation report exported successfully.");
  };

  const handleApprove = () => {
    if (!decisionResult?.disrupted) {
      toast.error("No strategy to approve.");
      return;
    }
    toast.success("Strategy Approved Successfully", {
      description: "The selected route has been accepted for this simulation.",
      icon: <CheckCircle2 className="w-4 h-4 text-green-500" />,
    });
  };

  return (
    <footer
      id="ai-evaluation"
      className="h-[200px] border-t border-white/5 p-6 flex gap-6 bg-gradient-to-t from-brand-blue/5 to-transparent"
    >
      <div className="flex-grow glass rounded-3xl p-5 flex gap-5 items-center relative overflow-hidden group">
        <motion.div
          animate={{ y: ["-100%", "300%"] }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
          className="absolute left-0 right-0 h-[2px] bg-brand-blue/30 blur-sm pointer-events-none"
        />

        <div className="w-12 h-12 rounded-xl bg-brand-blue/10 flex items-center justify-center border border-brand-blue/20 shrink-0">
          <Sparkles className="w-6 h-6 text-brand-blue" />
        </div>

        <div className="flex-grow min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <h2 className="text-[10px] font-bold uppercase tracking-widest text-brand-blue">
              AI Autonomous Reasoning
            </h2>
            <span className="px-1.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[8px] font-mono text-gray-500">
              Decision margin: {decisionResult ? pct(decisionResult.decisionMargin.gap) : "0.0%"}
            </span>
          </div>
          <p className="text-gray-300 leading-relaxed text-xs line-clamp-2 italic">
            {simulationStatus === "completed" ? (
              explanation || "Decision finalized."
            ) : simulationStatus === "running" ? (
              <>Scoring feasible routes with logistics, procurement, finance, and risk agents...</>
            ) : (
              <>Standing by for simulation parameters.</>
            )}
          </p>
        </div>

        <div className="flex gap-3 shrink-0 ml-4">
          <button
            onClick={handleExport}
            disabled={simulationStatus !== "completed"}
            className="px-3 h-9 bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed border border-white/10 rounded-xl text-[10px] font-bold flex items-center gap-2 transition-all group/btn"
          >
            Export <Download className="w-3 h-3 group-hover/btn:translate-y-0.5 transition-transform" />
          </button>
          <button
            onClick={handleApprove}
            disabled={simulationStatus !== "completed" || !decisionResult?.disrupted}
            className="px-4 h-9 bg-brand-blue hover:bg-blue-500 disabled:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed text-white rounded-xl text-[10px] font-bold flex items-center gap-2 hover:scale-[1.02] active:scale-95 transition-all shadow-lg shadow-brand-blue/20"
          >
            Approve Strategy <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="w-[380px] glass rounded-3xl p-5 flex flex-col justify-center border-dashed border-white/10 bg-transparent">
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
            Simulation Log
          </span>
          <div className="flex items-center gap-1.5">
            <div className="w-1 h-1 rounded-full bg-green-500 animate-pulse" />
            <span className="text-[9px] font-mono text-white/40 italic uppercase tracking-tighter">
              Engine Feed
            </span>
          </div>
        </div>
        <div className="font-mono text-[10px] space-y-2 opacity-70 max-h-28 overflow-y-auto custom-scrollbar pr-1">
          {decisionResult?.log.length ? (
            decisionResult.log.map((entry) => (
              <p key={entry} className="text-blue-400/80">{">"} {entry}</p>
            ))
          ) : (
            <p className={simulationStatus === "running" ? "text-brand-blue animate-pulse" : "animate-pulse"}>
              {simulationStatus === "running" ? "> Running decision engine..." : "> Awaiting input..."}
            </p>
          )}
        </div>
      </div>
    </footer>
  );
}
