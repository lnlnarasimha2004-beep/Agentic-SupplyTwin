import { useEffect, useMemo, useRef } from "react";
import { Printer, Download, X, FileText, CheckCircle2, Clock, XCircle, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useAppContext } from "../context/AppContext";
import { generateActionPlan, formatActionPlanText } from "../lib/actionPlan";
import type { DecisionRecord, DecisionSnapshot } from "../lib/decisionWorkflow";

const money = (val: number) => `$${val.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

interface ActionPlanViewProps {
  isOpen: boolean;
  onClose: () => void;
  decision?: DecisionRecord | null;
  snapshot?: DecisionSnapshot | null;
}

export default function ActionPlanView({ isOpen, onClose, decision, snapshot }: ActionPlanViewProps) {
  const { currentDecision, logAuditEvent } = useAppContext();
  const loggedDecisionIdRef = useRef<string | null>(null);

  const activeDecision = decision ?? currentDecision;

  const effectiveDecision = useMemo(() => {
    if (!activeDecision) return null;
    if (snapshot) {
      return {
        ...activeDecision,
        decisionResult: activeDecision.decisionResult ?? snapshot.decisionResult,
        networkImpactResult: activeDecision.networkImpactResult ?? snapshot.networkImpact,
      };
    }
    return activeDecision;
  }, [activeDecision, snapshot]);

  useEffect(() => {
    if (isOpen && effectiveDecision) {
      if (loggedDecisionIdRef.current !== effectiveDecision.id) {
        loggedDecisionIdRef.current = effectiveDecision.id;
        logAuditEvent(
          "action_plan_generated",
          `Operational action plan generated for decision ${effectiveDecision.id} (${effectiveDecision.scenarioName})`,
        );
      }
    } else if (!isOpen) {
      loggedDecisionIdRef.current = null;
    }
  }, [isOpen, effectiveDecision, logAuditEvent]);

  const plan = useMemo(() => {
    if (!effectiveDecision) return null;
    return generateActionPlan(effectiveDecision);
  }, [effectiveDecision]);

  if (!isOpen || !plan || !effectiveDecision) return null;

  const handleDownloadTxt = () => {
    const text = formatActionPlanText(plan);
    const element = document.createElement("a");
    const file = new Blob([text], { type: "text/plain;charset=utf-8" });
    element.href = URL.createObjectURL(file);
    element.download = `ActionPlan-${plan.header.decisionId}.txt`;
    document.body.appendChild(element);
    element.click();
    element.remove();
    URL.revokeObjectURL(element.href);
    toast.success("Action plan downloaded as .txt");
  };

  const handlePrint = () => {
    window.print();
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case "Approved":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-500/10 text-green-400 border border-green-500/20">
            <CheckCircle2 className="w-3.5 h-3.5" /> Approved
          </span>
        );
      case "Rejected":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-500/10 text-red-400 border border-red-500/20">
            <XCircle className="w-3.5 h-3.5" /> Rejected
          </span>
        );
      case "Pending approval":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Clock className="w-3.5 h-3.5" /> Pending Approval
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-white/10 text-gray-300 border border-white/20">
            Draft
          </span>
        );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="action-plan-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto"
    >
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #action-plan-printable, #action-plan-printable * {
            visibility: visible !important;
          }
          #action-plan-printable {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 24px !important;
            background: #ffffff !important;
            color: #000000 !important;
            box-shadow: none !important;
            border: none !important;
          }
          #action-plan-printable table {
            color: #000000 !important;
            border-color: #cccccc !important;
          }
          #action-plan-printable th, #action-plan-printable td {
            color: #000000 !important;
            border-color: #cccccc !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="relative w-full max-w-4xl h-full sm:h-auto max-h-[100dvh] sm:max-h-[92vh] glass rounded-none sm:rounded-2xl border-0 sm:border border-white/10 bg-neutral-950 flex flex-col shadow-2xl">
        {/* Top Sticky Bar */}
        <div className="no-print p-4 sm:p-5 border-b border-white/10 flex items-center justify-between gap-3 bg-neutral-950/90 backdrop-blur shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-blue/15 border border-brand-blue/30 flex items-center justify-center text-brand-blue shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 id="action-plan-title" className="text-sm font-bold text-white truncate">
                Operational Action Plan - {plan.header.decisionId}
              </h2>
              <p className="text-[11px] text-gray-400 truncate">
                Generated from deterministic multi-agent routing simulation
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handlePrint}
              className="h-10 min-h-[44px] px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4 text-brand-blue" />
              <span className="hidden sm:inline">Print / Save as PDF</span>
              <span className="sm:hidden">Print</span>
            </button>
            <button
              onClick={handleDownloadTxt}
              className="h-10 min-h-[44px] px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-gray-300 hover:text-white flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">.TXT</span>
            </button>
            <button
              onClick={onClose}
              className="w-10 h-10 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
              aria-label="Close Action Plan"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Printable Document Content */}
        <div
          id="action-plan-printable"
          className="p-5 sm:p-8 overflow-y-auto custom-scrollbar flex-grow space-y-6 text-gray-200 print:text-black print:bg-white text-xs leading-relaxed"
        >
          {/* Header */}
          <div className="border-b border-white/10 print:border-black/20 pb-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-mono uppercase text-brand-blue print:text-blue-700 tracking-wider font-semibold">
                  Agentic SupplyTwin Enterprise Action Plan
                </p>
                <h1 className="text-lg sm:text-xl font-black text-white print:text-black mt-1">
                  {plan.header.incidentName}
                </h1>
                <p className="text-gray-400 print:text-gray-700 text-xs mt-1">
                  {plan.header.scenarioDescription}
                </p>
              </div>
              <div className="text-right shrink-0">
                <div className="mb-1.5">{statusBadge(plan.header.decisionStatus)}</div>
                <p className="text-[11px] font-mono text-gray-400 print:text-gray-700">
                  ID: {plan.header.decisionId}
                </p>
                <p className="text-[11px] font-mono text-gray-400 print:text-gray-700">
                  {new Date(plan.header.timestamp).toLocaleString()}
                </p>
              </div>
            </div>

            {(plan.header.reviewer || plan.header.comment) && (
              <div className="mt-3.5 p-3 rounded-xl bg-white/[0.03] print:bg-gray-100 border border-white/10 print:border-gray-300">
                {plan.header.reviewer && (
                  <p className="font-semibold text-white print:text-black">
                    Reviewed By: <span className="font-normal">{plan.header.reviewer}</span>
                  </p>
                )}
                {plan.header.comment && (
                  <p className="text-gray-300 print:text-gray-800 italic mt-0.5">
                    Reviewer Comment: &ldquo;{plan.header.comment}&rdquo;
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Section 1: Situation Summary */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-brand-blue print:text-blue-800">
              1. Situation Summary
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-white/[0.02] print:bg-gray-50 border border-white/5 print:border-gray-200">
                <p className="text-[10px] text-gray-400 print:text-gray-600 uppercase font-semibold">Retailers Affected</p>
                <p className="text-base font-bold text-white print:text-black mt-0.5">
                  {plan.summary.retailersAffected} of {plan.summary.totalRetailers}
                </p>
                <p className="text-[10px] text-gray-400 print:text-gray-600">
                  ({(plan.summary.retailersAffectedRate * 100).toFixed(1)}% of network)
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.02] print:bg-gray-50 border border-white/5 print:border-gray-200">
                <p className="text-[10px] text-gray-400 print:text-gray-600 uppercase font-semibold">Weekly Cost Impact</p>
                <p className="text-base font-bold text-white print:text-black mt-0.5">
                  {money(plan.summary.estimatedWeeklyCostImpact)}
                </p>
                <p className="text-[10px] text-amber-400 print:text-amber-700 font-medium">
                  (modelled estimate)
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.02] print:bg-gray-50 border border-white/5 print:border-gray-200 col-span-2 sm:col-span-1">
                <p className="text-[10px] text-gray-400 print:text-gray-600 uppercase font-semibold">Direct Asset Impact</p>
                <p className="text-xs font-bold text-white print:text-black mt-1">
                  {plan.summary.removedNodes.length} nodes offline, {plan.summary.removedRoutes.length} routes blocked, {plan.summary.degradedRoutes.length} degraded
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: Recommended Actions by Owner */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-brand-blue print:text-blue-800">
              2. Recommended Actions by Functional Owner
            </h3>

            {/* Logistics */}
            <div className="p-4 rounded-xl bg-white/[0.02] print:bg-gray-50 border border-white/5 print:border-gray-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs uppercase tracking-wider text-white print:text-black">
                  [ Logistics Team ]
                </span>
                <span className="text-[10px] font-mono text-gray-400 print:text-gray-600">
                  Rerouting Execution
                </span>
              </div>
              {plan.actions.logistics.length === 0 ? (
                <p className="text-xs text-gray-400 print:text-gray-600">
                  No rerouting required; all destination routes maintain normal transit schedules.
                </p>
              ) : (
                <div className="space-y-2">
                  {plan.actions.logistics.map((act) => (
                    <div
                      key={act.retailerId}
                      className="p-2.5 rounded-lg bg-white/[0.02] print:bg-white border border-white/5 print:border-gray-200 space-y-1"
                    >
                      <div className="flex justify-between items-baseline">
                        <span className="font-semibold text-white print:text-black">
                          {act.retailerName} ({act.retailerId})
                        </span>
                        <span className="text-[10px] uppercase font-bold text-amber-400 print:text-amber-800">
                          {act.status}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-gray-400 print:text-gray-600 truncate">
                        From: {act.fromRoute}
                      </p>
                      <p className="font-mono text-[11px] text-gray-200 print:text-gray-900 truncate">
                        To: {act.toRoute}
                      </p>
                      <p className="text-[11px] text-gray-400 print:text-gray-600">
                        Variance: {act.status === "unreachable" ? "Route Severed" : `${act.deltaCost >= 0 ? "+" : ""}${money(act.deltaCost)} cost | ${act.deltaDays >= 0 ? "+" : ""}${act.deltaDays.toFixed(1)} transit days`}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Procurement */}
            <div className="p-4 rounded-xl bg-white/[0.02] print:bg-gray-50 border border-white/5 print:border-gray-200 space-y-2">
              <span className="font-bold text-xs uppercase tracking-wider text-white print:text-black">
                [ Procurement Team ]
              </span>
              <ul className="list-disc list-inside space-y-1 text-gray-300 print:text-gray-800">
                {plan.actions.procurement.notes.map((note, i) => (
                  <li key={i}>{note}</li>
                ))}
              </ul>
            </div>

            {/* Finance */}
            <div className="p-4 rounded-xl bg-white/[0.02] print:bg-gray-50 border border-white/5 print:border-gray-200 space-y-2">
              <span className="font-bold text-xs uppercase tracking-wider text-white print:text-black">
                [ Finance Team ]
              </span>
              <ul className="list-disc list-inside space-y-1 text-gray-300 print:text-gray-800">
                {plan.actions.finance.notes.map((note, i) => (
                  <li key={i}>{note}</li>
                ))}
              </ul>
            </div>

            {/* Risk */}
            <div className="p-4 rounded-xl bg-white/[0.02] print:bg-gray-50 border border-white/5 print:border-gray-200 space-y-2">
              <span className="font-bold text-xs uppercase tracking-wider text-white print:text-black">
                [ Risk & Compliance Team ]
              </span>
              <ul className="list-disc list-inside space-y-1 text-gray-300 print:text-gray-800">
                {plan.actions.risk.notes.map((note, i) => (
                  <li key={i}>{note}</li>
                ))}
              </ul>
              {plan.actions.risk.highRiskLegs.length > 0 && (
                <div className="pt-2">
                  <p className="text-[11px] font-semibold text-gray-400 print:text-gray-700 mb-1">
                    Priority transit segments for live monitoring:
                  </p>
                  <div className="space-y-1">
                    {plan.actions.risk.highRiskLegs.map((leg) => (
                      <p key={leg.routeId} className="font-mono text-[11px] text-gray-300 print:text-gray-800">
                        • {leg.fromId} &gt; {leg.toId} ({leg.mode}): Risk score {(leg.riskScore * 100).toFixed(1)}%
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Retailers Breakdown Table */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-brand-blue print:text-blue-800">
              3. Complete Network Impact Breakdown
            </h3>
            <div className="overflow-x-auto border border-white/10 print:border-gray-300 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/[0.03] print:bg-gray-100 text-gray-400 print:text-black font-semibold border-b border-white/10 print:border-gray-300">
                  <tr>
                    <th className="p-2.5">Retailer</th>
                    <th className="p-2.5">Status</th>
                    <th className="p-2.5">Baseline Route</th>
                    <th className="p-2.5">New Route</th>
                    <th className="p-2.5">Delta Cost</th>
                    <th className="p-2.5">Delta Days</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 print:divide-gray-200">
                  {plan.retailers.map((r) => (
                    <tr key={r.retailerId}>
                      <td className="p-2.5 font-semibold text-white print:text-black whitespace-nowrap">
                        {r.retailerName} ({r.retailerId})
                      </td>
                      <td className="p-2.5 capitalize">{r.status}</td>
                      <td className="p-2.5 font-mono text-[11px] text-gray-400 print:text-gray-600 max-w-[160px] truncate">
                        {r.baselineRoute}
                      </td>
                      <td className="p-2.5 font-mono text-[11px] text-gray-200 print:text-black max-w-[160px] truncate">
                        {r.newRoute}
                      </td>
                      <td className="p-2.5 font-mono">
                        {r.status === "unreachable" ? "N/A" : `${r.deltaCost >= 0 ? "+" : ""}${money(r.deltaCost)}`}
                      </td>
                      <td className="p-2.5 font-mono">
                        {r.status === "unreachable" ? "N/A" : `${r.deltaDays >= 0 ? "+" : ""}${r.deltaDays.toFixed(1)}d`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer Assumptions */}
          <div className="pt-4 border-t border-white/10 print:border-gray-300 text-[11px] text-gray-500 print:text-gray-600">
            <p>
              <span className="font-bold">Assumptions:</span> {plan.assumptions}
            </p>
            <p className="mt-0.5">
              Generated by Agentic SupplyTwin. In-memory processing; data not transmitted or persisted.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

