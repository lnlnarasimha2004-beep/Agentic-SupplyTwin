import {
  Sparkles,
  ArrowRight,
  Download,
  CheckCircle2,
  ChevronDown,
  FileText,
  Clock,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { useAppContext } from "../context/AppContext";
import { toast } from "sonner";
import DecisionReviewModal from "./DecisionReviewModal";
import ActionPlanView from "./ActionPlanView";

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

interface AIEvaluationProps {
  variant?: "footer" | "embedded";
}

export default function AIEvaluation({ variant = "footer" }: AIEvaluationProps) {
  const {
    simulationStatus,
    decisionResult,
    scenarioId,
    weights,
    networkImpact,
    currentDecision,
    submitDecisionForApproval,
    logAuditEvent,
  } = useAppContext();
  const [logOpen, setLogOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isActionPlanOpen, setIsActionPlanOpen] = useState(false);
  const explanation = decisionResult ? buildExplanation(decisionResult) : "";

  const handleExport = () => {
    if (!decisionResult) {
      toast.error("No results to export. Run simulation first.");
      return;
    }

    const best = decisionResult.disrupted;
    const baseline = decisionResult.baseline;
    const networkSection = networkImpact
      ? [
          "",
          "==================================================",
          "Network-Wide Impact Analysis",
          "==================================================",
          `Total Retailers: ${networkImpact.totalRetailers}`,
          `Retailers Affected: ${networkImpact.retailersAffected} / ${networkImpact.totalRetailers} (${(networkImpact.retailersAffectedRate * 100).toFixed(1)}%)`,
          `  - Unaffected: ${networkImpact.unaffectedCount}`,
          `  - Rerouted: ${networkImpact.reroutedCount}`,
          `  - Degraded: ${networkImpact.degradedCount}`,
          `  - Unreachable: ${networkImpact.unreachableCount}`,
          `Estimated Weekly Cost Impact (modelled): ${money(networkImpact.estimatedWeeklyCostImpact)}`,
          `Worst-Hit Retailer: ${networkImpact.worstHitRetailer ? `${networkImpact.worstHitRetailer.retailerName} (${networkImpact.worstHitRetailer.retailerId}) | Status: ${networkImpact.worstHitRetailer.status} | Delta Cost: ${money(networkImpact.worstHitRetailer.deltaCost)}` : "None"}`,
          `Candidate Paths Lost: ${networkImpact.totalBaselineCandidatesLost} / ${networkImpact.totalBaselineCandidates} (${(networkImpact.shareOfCandidatePathsLost * 100).toFixed(1)}%)`,
          `Removed Nodes: ${networkImpact.removedNodes.map((n) => `${n.name} (${n.id})`).join(", ") || "None"}`,
          `Routes Affected: ${networkImpact.removedRoutesCount} removed, ${networkImpact.degradedRoutesCount} degraded`,
          "",
          "Retailer Breakdown Table:",
          "Retailer | Status | Baseline Route | Disrupted Route | Delta Cost | Delta Days",
          ...networkImpact.retailers.map(
            (r) =>
              `${r.retailerName} (${r.retailerId}) | ${r.status} | ${r.baselineBestPath?.pathId ?? "N/A"} | ${r.disruptedBestPath?.pathId ?? "No feasible route"} | ${r.status === "unreachable" ? "N/A" : money(r.deltaCost)} | ${r.status === "unreachable" ? "N/A" : `${r.deltaDays.toFixed(1)}d`}`,
          ),
        ]
      : [];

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
      ...networkSection,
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
    logAuditEvent("report_exported", `Simulation report exported for scenario ${scenarioId}`);
    toast.success("Simulation report exported successfully.");
  };

  const handleApprovalClick = () => {
    if (!decisionResult?.disrupted || !currentDecision) {
      toast.error("No strategy to approve. Run simulation first.");
      return;
    }

    if (currentDecision.status === "Approved" || currentDecision.status === "Rejected") {
      toast.info(`Decision is already ${currentDecision.status.toLowerCase()} and locked.`);
      return;
    }

    if (currentDecision.status === "Draft") {
      submitDecisionForApproval();
      setIsReviewModalOpen(true);
      return;
    }

    if (currentDecision.status === "Pending approval") {
      setIsReviewModalOpen(true);
    }
  };

  const renderStatusBadge = () => {
    if (!currentDecision) return null;
    switch (currentDecision.status) {
      case "Approved":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-500/15 border border-green-500/30 text-[10px] font-mono font-bold text-green-400">
            <CheckCircle2 className="w-3 h-3" /> Approved
          </span>
        );
      case "Rejected":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/15 border border-red-500/30 text-[10px] font-mono font-bold text-red-400">
            <XCircle className="w-3 h-3" /> Rejected
          </span>
        );
      case "Pending approval":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10px] font-mono font-bold text-amber-400">
            <Clock className="w-3 h-3" /> Pending Review
          </span>
        );
      case "Draft":
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-gray-400">
            Draft
          </span>
        );
    }
  };

  const renderApproveButton = (className: string) => {
    const isCompleted = simulationStatus === "completed" && Boolean(decisionResult?.disrupted);
    const status = currentDecision?.status;

    if (status === "Approved") {
      return (
        <button
          disabled
          className={`${className} bg-green-500/15 text-green-400 border border-green-500/30 cursor-default opacity-90`}
        >
          <CheckCircle2 className="w-4 h-4" /> Approved
        </button>
      );
    }

    if (status === "Rejected") {
      return (
        <button
          disabled
          className={`${className} bg-red-500/15 text-red-400 border border-red-500/30 cursor-default opacity-90`}
        >
          <XCircle className="w-4 h-4" /> Rejected
        </button>
      );
    }

    if (status === "Pending approval") {
      return (
        <button
          onClick={handleApprovalClick}
          disabled={!isCompleted}
          className={`${className} bg-amber-500 hover:bg-amber-600 disabled:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed text-black font-extrabold shadow-lg shadow-amber-500/20 cursor-pointer`}
        >
          Review Decision <ArrowRight className="w-4 h-4" />
        </button>
      );
    }

    return (
      <button
        onClick={handleApprovalClick}
        disabled={!isCompleted}
        className={`${className} bg-brand-blue hover:bg-blue-500 disabled:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed text-white shadow-lg shadow-brand-blue/20 cursor-pointer`}
      >
        Approve Strategy <ArrowRight className="w-4 h-4" />
      </button>
    );
  };

  if (variant === "embedded") {
    return (
      <>
        <div className="space-y-4">
          {/* AI Reasoning Card */}
          <div className="glass rounded-2xl p-5 border border-white/10 relative overflow-hidden group">
            <div className="flex items-start gap-3.5 mb-3">
              <div className="w-10 h-10 rounded-xl bg-brand-blue/10 flex items-center justify-center border border-brand-blue/20 shrink-0">
                <Sparkles className="w-5 h-5 text-brand-blue" />
              </div>
              <div className="min-w-0 flex-grow">
                <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-brand-blue">
                    AI Autonomous Reasoning
                  </h2>
                  <div className="flex items-center gap-1.5">
                    {renderStatusBadge()}
                    <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-gray-400">
                      Margin: {decisionResult ? pct(decisionResult.decisionMargin.gap) : "0.0%"}
                    </span>
                  </div>
                </div>
                <p className="text-gray-300 leading-relaxed text-xs italic">
                  {simulationStatus === "completed" ? (
                    explanation || "Decision finalized."
                  ) : simulationStatus === "running" ? (
                    <>Scoring feasible routes with logistics, procurement, finance, and risk agents...</>
                  ) : (
                    <>Standing by for simulation parameters.</>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 w-full pt-3 border-t border-white/5">
              {currentDecision && (
                <button
                  onClick={() => setIsActionPlanOpen(true)}
                  className="w-full h-11 min-h-[44px] bg-brand-purple/15 hover:bg-brand-purple/25 text-brand-purple border border-brand-purple/30 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <FileText className="w-4 h-4" /> Generate Action Plan
                </button>
              )}
              <button
                onClick={handleExport}
                disabled={simulationStatus !== "completed"}
                className="w-full h-11 min-h-[44px] bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed border border-white/10 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                Export Report <Download className="w-4 h-4" />
              </button>
              {renderApproveButton(
                "w-full h-11 min-h-[44px] rounded-xl text-xs font-bold flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-98 transition-all",
              )}
            </div>
          </div>

          {/* Simulation Log Collapsible Section */}
          <div className="glass rounded-2xl border border-white/10 overflow-hidden">
            <button
              type="button"
              onClick={() => setLogOpen(!logOpen)}
              className="w-full min-h-[44px] px-4 py-3 flex items-center justify-between text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                  Simulation Log
                </span>
                <div className="flex items-center gap-1.5 ml-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-[10px] font-mono text-white/40 italic uppercase">
                    Engine Feed
                  </span>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-gray-400 transition-transform ${logOpen ? "rotate-180" : ""}`}
              />
            </button>
            {logOpen && (
              <div className="p-4 pt-1 border-t border-white/5 font-mono text-xs space-y-2 opacity-80 max-h-48 overflow-y-auto custom-scrollbar">
                {decisionResult?.log.length ? (
                  decisionResult.log.map((entry) => (
                    <p key={entry} className="text-blue-400/80">
                      {">"} {entry}
                    </p>
                  ))
                ) : (
                  <p
                    className={
                      simulationStatus === "running"
                        ? "text-brand-blue animate-pulse"
                        : "animate-pulse text-gray-500"
                    }
                  >
                    {simulationStatus === "running"
                      ? "> Running decision engine..."
                      : "> Awaiting input..."}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        <DecisionReviewModal
          isOpen={isReviewModalOpen}
          onClose={() => setIsReviewModalOpen(false)}
        />
        <ActionPlanView
          isOpen={isActionPlanOpen}
          onClose={() => setIsActionPlanOpen(false)}
        />
      </>
    );
  }

  return (
    <>
      <footer
        id="ai-evaluation"
        className="h-[200px] border-t border-white/5 p-6 flex gap-6 bg-gradient-to-t from-brand-blue/5 to-transparent"
      >
        <div className="flex-grow glass rounded-3xl p-5 flex gap-5 items-center relative overflow-hidden group">
          <motion.div
            animate={{ y: ["-100%", "300%"] }}
            transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
            className="hidden sm:block absolute left-0 right-0 h-[2px] bg-brand-blue/30 blur-sm pointer-events-none"
          />

          <div className="w-12 h-12 rounded-xl bg-brand-blue/10 flex items-center justify-center border border-brand-blue/20 shrink-0">
            <Sparkles className="w-6 h-6 text-brand-blue" />
          </div>

          <div className="flex-grow min-w-0">
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <h2 className="text-xs font-bold uppercase tracking-widest text-brand-blue">
                AI Autonomous Reasoning
              </h2>
              {renderStatusBadge()}
              <span className="px-1.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-gray-500">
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

          <div className="flex gap-2.5 items-center shrink-0 ml-4">
            {currentDecision && (
              <button
                onClick={() => setIsActionPlanOpen(true)}
                className="px-3 h-10 min-h-[40px] bg-brand-purple/15 hover:bg-brand-purple/25 text-brand-purple border border-brand-purple/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                title="Generate operational action plan"
              >
                <FileText className="w-3.5 h-3.5" /> Action Plan
              </button>
            )}
            <button
              onClick={handleExport}
              disabled={simulationStatus !== "completed"}
              className="px-3 h-10 min-h-[40px] bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed border border-white/10 rounded-xl text-xs font-bold flex items-center gap-2 transition-all group/btn cursor-pointer"
            >
              Export <Download className="w-3.5 h-3.5 group-hover/btn:translate-y-0.5 transition-transform" />
            </button>
            {renderApproveButton(
              "px-4 h-10 min-h-[40px] rounded-xl text-xs font-bold flex items-center gap-2 hover:scale-[1.02] active:scale-95 transition-all",
            )}
          </div>
        </div>

        <div className="w-[380px] glass rounded-3xl p-5 flex flex-col justify-center border-dashed border-white/10 bg-transparent shrink-0">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
              Simulation Log
            </span>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[10px] font-mono text-white/40 italic uppercase tracking-tighter">
                Engine Feed
              </span>
            </div>
          </div>
          <div className="font-mono text-xs space-y-2 opacity-70 max-h-28 overflow-y-auto custom-scrollbar pr-1">
            {decisionResult?.log.length ? (
              decisionResult.log.map((entry) => (
                <p key={entry} className="text-blue-400/80">
                  {">"} {entry}
                </p>
              ))
            ) : (
              <p className={simulationStatus === "running" ? "text-brand-blue animate-pulse" : "animate-pulse"}>
                {simulationStatus === "running" ? "> Running decision engine..." : "> Awaiting input..."}
              </p>
            )}
          </div>
        </div>
      </footer>

      <DecisionReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
      />
      <ActionPlanView
        isOpen={isActionPlanOpen}
        onClose={() => setIsActionPlanOpen(false)}
      />
    </>
  );
}
