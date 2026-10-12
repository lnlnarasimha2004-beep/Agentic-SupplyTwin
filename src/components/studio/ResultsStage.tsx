import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  FileText,
  Download,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  ArrowUpRight,
  RotateCcw,
  Sparkles,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  Layers,
  ChevronRight,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { Card, KpiTile, StatusBadge, type StatusTone } from "../ui";
import RouteJourney from "./RouteJourney";
import MapView from "../MapView";
import DecisionReviewModal from "../DecisionReviewModal";
import ActionPlanView from "../ActionPlanView";
import { useAppContext } from "../../context/AppContext";
import type { DecisionResult } from "../../engine/types";
import type { DecisionStatus } from "../../lib/decisionWorkflow";

interface ResultsStageProps {
  result: DecisionResult;
  onNewSimulation: () => void;
}

const money = (val: number) => `$${val.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
const pct = (val: number) => `${(val * 100).toFixed(1)}%`;

function generateVerdict(result: DecisionResult): string {
  if (!result.feasible || !result.disrupted) {
    return "No feasible supply route found reaching destination under current network disruptions.";
  }

  const isRouteChanged =
    Boolean(result.baseline) && result.disrupted.pathId !== result.baseline?.pathId;

  const costFormatted = `${result.deltaCost >= 0 ? "+" : ""}${money(result.deltaCost)}`;
  const daysFormatted = `${result.deltaDays >= 0 ? "+" : ""}${result.deltaDays.toFixed(1)} days`;

  if (!isRouteChanged) {
    if (result.deltaCost !== 0 || result.deltaDays !== 0) {
      return `Best route unchanged (${result.disrupted.pathId}); degraded conditions add ${costFormatted} and ${daysFormatted} versus baseline.`;
    }
    return `No change to the best route; baseline path (${result.disrupted.pathId}) remains optimal with zero cost or schedule deviation.`;
  }

  const supplierName = result.disrupted.metrics.supplier.name;
  return `Rerouted via ${supplierName} (${result.disrupted.pathId}); cost ${costFormatted} and ${daysFormatted} versus baseline.`;
}

export default function ResultsStage({ result, onNewSimulation }: ResultsStageProps) {
  const {
    supplyData,
    destinationId,
    scenarioId,
    weights,
    networkImpact,
    currentDecision,
    submitDecisionForApproval,
    logAuditEvent,
  } = useAppContext();

  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isActionPlanOpen, setIsActionPlanOpen] = useState(false);

  const best = result.disrupted;
  const baseline = result.baseline;
  const isRouteChanged = Boolean(best && baseline && best.pathId !== baseline.pathId);

  const verdict = useMemo(() => generateVerdict(result), [result]);

  const destinationNode = useMemo(() => {
    return supplyData?.locations.find((l) => l.id === destinationId);
  }, [supplyData, destinationId]);

  const destinationName = destinationNode
    ? `${destinationNode.name} (${destinationNode.id})`
    : destinationId;

  const decisionId = currentDecision?.id ?? "DEC-001";
  const decisionStatus: DecisionStatus = currentDecision?.status ?? "Draft";

  const statusTone: StatusTone =
    decisionStatus === "Approved"
      ? "success"
      : decisionStatus === "Rejected"
      ? "danger"
      : decisionStatus === "Pending approval"
      ? "warning"
      : "neutral";

  // Export report as txt
  const handleExport = () => {
    if (!result) return;
    const networkSection = networkImpact
      ? [
          "",
          "==================================================",
          "Network-Wide Impact Analysis",
          "==================================================",
          `Total Retailers: ${networkImpact.totalRetailers}`,
          `Retailers Affected: ${networkImpact.retailersAffected} / ${networkImpact.totalRetailers} (${(networkImpact.retailersAffectedRate * 100).toFixed(1)}%)`,
          `Estimated Weekly Cost Impact: ${money(networkImpact.estimatedWeeklyCostImpact)}`,
          `Removed Nodes: ${networkImpact.removedNodes.map((n) => `${n.name} (${n.id})`).join(", ") || "None"}`,
          `Routes Affected: ${networkImpact.removedRoutesCount} removed, ${networkImpact.degradedRoutesCount} degraded`,
        ]
      : [];

    const report = [
      "Agentic SupplyTwin Simulation Report",
      `Decision ID: ${decisionId}`,
      `Status: ${decisionStatus}`,
      `Generated: ${new Date().toISOString()}`,
      "",
      `Scenario: ${currentDecision?.scenarioName ?? scenarioId}`,
      `Destination: ${destinationName}`,
      `Weights: cost ${(weights.cost * 100).toFixed(0)}%, time ${(weights.time * 100).toFixed(0)}%, risk ${(weights.risk * 100).toFixed(0)}%, reliability ${(weights.reliability * 100).toFixed(0)}%`,
      "",
      `Verdict: ${verdict}`,
      "",
      best
        ? `Best route: ${best.pathId} | cost ${money(best.metrics.totalCost)} | transit ${best.metrics.totalDays.toFixed(1)}d | risk ${pct(best.metrics.pathRisk)}`
        : `Best route: ${result.explanation}`,
      baseline
        ? `Baseline: ${baseline.pathId} | cost ${money(baseline.metrics.totalCost)} | transit ${baseline.metrics.totalDays.toFixed(1)}d`
        : "Baseline: unavailable",
      `Delta: ${money(result.deltaCost)} | ${result.deltaDays.toFixed(1)} days`,
      "",
      "Top Alternatives:",
      ...result.rankedCandidates.slice(0, 5).map(
        (c, idx) =>
          `${idx + 1}. ${c.pathId} | ${c.status} | score ${c.weightedScore.toFixed(3)} | cost ${money(c.metrics.totalCost)} | days ${c.metrics.totalDays.toFixed(1)}`,
      ),
      ...networkSection,
      "",
      "Log:",
      ...result.log,
    ].join("\n");

    const element = document.createElement("a");
    const file = new Blob([report], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = `simulation-report-${decisionId}.txt`;
    document.body.appendChild(element);
    element.click();
    element.remove();
    URL.revokeObjectURL(element.href);
    logAuditEvent("report_exported", `Simulation report exported for decision ${decisionId}`);
    toast.success("Simulation report exported successfully.");
  };

  const handleApprovalClick = () => {
    if (!result.disrupted || !currentDecision) {
      toast.error("No strategy to approve.");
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

  // Deltas for KPIs
  const costDeltaText = `${result.deltaCost >= 0 ? "+" : ""}${money(result.deltaCost)} (${result.deltaCost >= 0 ? "+" : ""}${(result.deltaCostPct * 100).toFixed(1)}%)`;
  const costDeltaTone: "good" | "bad" | "neutral" =
    result.deltaCost > 0 ? "bad" : result.deltaCost < 0 ? "good" : "neutral";

  const daysDeltaText = `${result.deltaDays >= 0 ? "+" : ""}${result.deltaDays.toFixed(1)}d (${result.deltaDays >= 0 ? "+" : ""}${(result.deltaDaysPct * 100).toFixed(1)}%)`;
  const daysDeltaTone: "good" | "bad" | "neutral" =
    result.deltaDays > 0 ? "bad" : result.deltaDays < 0 ? "good" : "neutral";

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Headline Card */}
      <Card className="p-5 sm:p-6 border-brand-blue/30 bg-gradient-to-br from-brand-blue/[0.08] via-transparent to-brand-purple/[0.04]">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-xs font-mono font-bold text-brand-blue tracking-wider">
                {decisionId}
              </span>
              <StatusBadge tone={statusTone} size="sm">
                {decisionStatus}
              </StatusBadge>
              <span className="text-gray-500">•</span>
              <span className="text-xs text-gray-300 font-medium">
                {currentDecision?.scenarioName ?? (result.scenario ? result.scenario.name : "No disruption")}
              </span>
            </div>

            <h2 className="text-lg sm:text-2xl font-black tracking-tight text-white">
              Destination: {destinationName}
            </h2>

            <p className="text-xs sm:text-sm font-medium text-blue-200/90 leading-relaxed max-w-3xl pt-1">
              {verdict}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onNewSimulation}
              className="h-10 min-h-[40px] px-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-bold text-gray-200 hover:text-white flex items-center gap-2 transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New simulation</span>
            </button>
          </div>
        </div>
      </Card>

      {/* 2. KPI Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <KpiTile
          label="Best Route"
          value={best?.pathId ?? "N/A"}
          subtitle={`${best?.routes.length ?? 0} transit legs`}
          accent="blue"
        />
        <KpiTile
          label="Supplier"
          value={best?.metrics.supplier.name ?? "N/A"}
          subtitle={`${best?.metrics.supplier.city ?? ""}, ${best?.metrics.supplier.country ?? ""}`}
          accent="green"
        />
        <KpiTile
          label="Total Cost"
          value={best ? money(best.metrics.totalCost) : "N/A"}
          delta={costDeltaText}
          deltaTone={costDeltaTone}
          accent="blue"
        />
        <KpiTile
          label="Total Days"
          value={best ? `${best.metrics.totalDays.toFixed(1)} d` : "N/A"}
          delta={daysDeltaText}
          deltaTone={daysDeltaTone}
          accent="purple"
        />
        <KpiTile
          label="Path Risk"
          value={best ? pct(best.metrics.pathRisk) : "N/A"}
          subtitle="Multi-modal exposure"
          accent="purple"
        />
        <KpiTile
          label="Decision Margin"
          value={pct(result.decisionMargin.gap)}
          subtitle={`${result.decisionMargin.viableCandidates} viable candidates`}
          accent="blue"
        />
      </div>

      {/* 3. Route Journey & Comparison */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300">
            Route Architecture & Leg Breakdown
          </h3>
          {isRouteChanged ? (
            <StatusBadge tone="warning" size="sm">
              Path Detour Active
            </StatusBadge>
          ) : (
            <StatusBadge tone="success" size="sm">
              Optimal Baseline Retained
            </StatusBadge>
          )}
        </div>

        {isRouteChanged && baseline ? (
          /* Side by side comparison when route changed */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <RouteJourney
              title="Baseline Route"
              badge={<StatusBadge tone="neutral" size="sm">Baseline</StatusBadge>}
              candidate={baseline}
              locations={supplyData?.locations ?? []}
              isBaseline={true}
            />
            <RouteJourney
              title="Disrupted / Rerouted Route"
              badge={
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono text-amber-400 font-bold px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                    {costDeltaText}
                  </span>
                  <span className="text-[10px] font-mono text-amber-400 font-bold px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                    {daysDeltaText}
                  </span>
                </div>
              }
              candidate={best}
              baselineCandidate={baseline}
              locations={supplyData?.locations ?? []}
            />
          </div>
        ) : (
          /* Single journey when route is unchanged */
          <div className="space-y-3">
            <RouteJourney
              title="Selected Optimal Route"
              badge={
                <span className="text-[10px] font-mono font-bold text-green-400 px-2 py-0.5 rounded bg-green-500/10 border border-green-500/20">
                  Best route unchanged
                </span>
              }
              candidate={best}
              baselineCandidate={baseline}
              locations={supplyData?.locations ?? []}
            />
            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 flex items-center gap-2 text-xs text-gray-400">
              <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
              <span>
                Baseline route was unaffected by the disruption parameters and retained highest multi-agent score.
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 4. Compact Map Card & Explanation Card (2 Columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Compact Map Card (7 Cols) */}
        <Card className="lg:col-span-7 p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300">
                  Network Path Visualization
                </h3>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Interactive spatial display with chosen route highlighted
                </p>
              </div>

              <Link
                to="/app/map"
                className="h-8 px-3 rounded-lg border border-brand-blue/30 bg-brand-blue/10 hover:bg-brand-blue/20 text-brand-blue text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
              >
                <span>Open full map</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Compact Map View */}
            <div className="h-[280px] sm:h-[340px] rounded-xl overflow-hidden border border-white/10 relative">
              <MapView compact={true} readOnly={true} />
            </div>
          </div>
        </Card>

        {/* Explanation & Scoring Card (5 Cols) */}
        <Card className="lg:col-span-5 p-4 sm:p-5 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-brand-blue" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-brand-blue">
                Rule-Based Decision Explanation
              </h3>
            </div>

            <p className="text-xs text-gray-200 leading-relaxed bg-white/[0.02] p-3.5 rounded-xl border border-white/5">
              {result.explanation}
            </p>

            {/* Runner-Up Comparison */}
            {result.facts.runnerUpRoute && (
              <div className="mt-3.5 p-3.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                  Runner-Up Comparison
                </span>
                <p className="text-xs text-gray-300">
                  Runner-up candidate <strong className="text-white font-mono">{result.facts.runnerUpRoute}</strong> was evaluated:
                </p>
                <div className="grid grid-cols-3 gap-2 text-center pt-1 font-mono text-[11px]">
                  <div className="p-2 rounded-lg bg-white/5">
                    <span className="text-gray-400 block text-[10px]">Cost Gap</span>
                    <strong className="text-white">+{money(result.facts.costDifference ?? 0)}</strong>
                  </div>
                  <div className="p-2 rounded-lg bg-white/5">
                    <span className="text-gray-400 block text-[10px]">Transit Gap</span>
                    <strong className="text-white">+{(result.facts.daysDifference ?? 0).toFixed(1)}d</strong>
                  </div>
                  <div className="p-2 rounded-lg bg-white/5">
                    <span className="text-gray-400 block text-[10px]">Risk Gap</span>
                    <strong className="text-white">{pct(result.facts.riskDifference ?? 0)}</strong>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Agent Score Cards for Disrupted Best */}
          {best && (
            <div className="pt-3 border-t border-white/5 space-y-1.5">
              <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider block mb-2">
                Agent Composite Ratings
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs font-mono">
                <div className="p-2 rounded-lg bg-brand-blue/10 border border-brand-blue/20">
                  <span className="text-[10px] text-brand-blue block">Logistics</span>
                  <span className="font-bold text-white">{(best.agentScores.logistics.score * 100).toFixed(0)}%</span>
                </div>
                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                  <span className="text-[10px] text-emerald-400 block truncate">Procurement</span>
                  <span className="font-bold text-white">{(best.agentScores.procurement.score * 100).toFixed(0)}%</span>
                </div>
                <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
                  <span className="text-[10px] text-amber-400 block">Finance</span>
                  <span className="font-bold text-white">{(best.agentScores.finance.score * 100).toFixed(0)}%</span>
                </div>
                <div className="p-2 rounded-lg bg-brand-purple/10 border border-brand-purple/20">
                  <span className="text-[10px] text-brand-purple block">Risk</span>
                  <span className="font-bold text-white">{(best.agentScores.risk.score * 100).toFixed(0)}%</span>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* 5. Affected Assets Summary */}
      <Card className="p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300">
            Affected Infrastructure & Asset Status
          </h3>
          <span className="text-[10px] font-mono text-gray-500">
            {result.affectedAssets.length} impacts identified
          </span>
        </div>

        {result.affectedAssets.length === 0 ? (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-xs text-green-300">
            <CheckCircle2 className="w-4 h-4" />
            <span>0 network facilities or transit corridors disrupted under this scenario.</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 flex-wrap">
            {result.affectedAssets.map((asset) => {
              const tone: StatusTone = asset.kind === "degraded_route" ? "warning" : "danger";
              if (asset.kind === "removed_node") {
                const loc = supplyData?.locations.find((l) => l.id === asset.id);
                return (
                  <StatusBadge key={`${asset.kind}-${asset.id}`} tone={tone} size="md">
                    <span>{loc ? `${loc.name} Offline` : `Node ${asset.id} Offline`}</span>
                    <span className="text-[10px] opacity-75 font-mono">({asset.id})</span>
                  </StatusBadge>
                );
              }

              const r = supplyData?.routes.find((rt) => rt.route_id === asset.id);
              if (r) {
                const fromLoc = supplyData?.locations.find((l) => l.id === r.from_id);
                const toLoc = supplyData?.locations.find((l) => l.id === r.to_id);
                const fromName = fromLoc?.name ?? r.from_id;
                const toName = toLoc?.name ?? r.to_id;
                const statusWord = asset.kind === "removed_route" ? "Blocked" : "Degraded";
                return (
                  <StatusBadge key={`${asset.kind}-${asset.id}`} tone={tone} size="md">
                    <span>{fromName} &gt; {toName} ({r.mode}) {statusWord}</span>
                    <span className="text-[10px] opacity-75 font-mono">({asset.id})</span>
                  </StatusBadge>
                );
              }

              return (
                <StatusBadge key={`${asset.kind}-${asset.id}`} tone={tone} size="md">
                  {asset.kind === "removed_route"
                    ? `Route ${asset.id} Blocked`
                    : `Route ${asset.id} Degraded`}
                </StatusBadge>
              );
            })}
          </div>
        )}
      </Card>

      {/* 6. Actions Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl glass border border-white/10">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onNewSimulation}
            className="h-11 min-h-[44px] px-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-bold text-gray-300 hover:text-white flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>New simulation</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="h-11 min-h-[44px] px-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-bold text-gray-200 hover:text-white flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export Report</span>
          </button>

          {currentDecision && (
            <button
              type="button"
              onClick={() => setIsActionPlanOpen(true)}
              className="h-11 min-h-[44px] px-4 rounded-xl border border-brand-purple/30 bg-brand-purple/15 hover:bg-brand-purple/25 text-xs font-bold text-brand-purple flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Action Plan</span>
            </button>
          )}

          {decisionStatus === "Approved" ? (
            <button
              disabled
              className="h-11 min-h-[44px] px-5 rounded-xl bg-green-500/15 border border-green-500/30 text-green-400 text-xs font-bold flex items-center justify-center gap-2 cursor-default"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Approved</span>
            </button>
          ) : decisionStatus === "Rejected" ? (
            <button
              disabled
              className="h-11 min-h-[44px] px-5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-bold flex items-center justify-center gap-2 cursor-default"
            >
              <XCircle className="w-4 h-4" />
              <span>Rejected</span>
            </button>
          ) : decisionStatus === "Pending approval" ? (
            <button
              type="button"
              onClick={handleApprovalClick}
              className="h-11 min-h-[44px] px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
            >
              <Clock className="w-4 h-4" />
              <span>Review Decision</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleApprovalClick}
              className="h-11 min-h-[44px] px-5 rounded-xl bg-brand-blue hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-brand-blue/20 transition-all cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>Submit for Approval</span>
            </button>
          )}
        </div>
      </div>

      {/* Review Decision Modal */}
      <DecisionReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
      />

      {/* Action Plan Modal */}
      <ActionPlanView
        isOpen={isActionPlanOpen}
        onClose={() => setIsActionPlanOpen(false)}
      />
    </div>
  );
}

