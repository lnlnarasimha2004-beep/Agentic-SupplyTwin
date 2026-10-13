import React, { useState, useMemo, useEffect } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import {
  FileCheck2,
  Clock,
  CheckCircle2,
  XCircle,
  FileEdit,
  ArrowRight,
  Shield,
  Download,
  FileText,
  ExternalLink,
  Lock,
  Unlock,
  AlertCircle,
  TrendingDown,
  Layers,
  MapPin,
  Calendar,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import {
  PageHeader,
  Card,
  KpiTile,
  StatusBadge,
  Tabs,
  Drawer,
  DataTable,
  EmptyState,
} from "../components/ui";
import type { ColumnDef } from "../components/ui/DataTable";
import type { TabItem } from "../components/ui/Tabs";
import { useDecisions, type DecisionRecord, type DecisionSnapshot } from "../hooks/useDecisions";
import { useAppContext } from "../context/AppContext";
import { generateVerdict, formatDecisionReportText, type DecisionStatus } from "../lib/decisionWorkflow";
import DecisionReviewModal from "../components/DecisionReviewModal";
import ActionPlanView from "../components/ActionPlanView";
import RouteJourney from "../components/studio/RouteJourney";

const money = (val: number) => `$${val.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

const STATUS_TONES: Record<DecisionStatus, "neutral" | "warning" | "success" | "danger"> = {
  Draft: "neutral",
  "Pending approval": "warning",
  Approved: "success",
  Rejected: "danger",
};

export default function DecisionsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { decisions, getSnapshot, submitDecision, restoreRun } = useDecisions();
  const { supplyData, auditLog, logAuditEvent } = useAppContext();

  // Modals & Drawer State
  const [selectedDecisionId, setSelectedDecisionId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<string>("summary");
  const [reviewingDecision, setReviewingDecision] = useState<DecisionRecord | null>(null);
  const [actionPlanTarget, setActionPlanTarget] = useState<{
    decision: DecisionRecord;
    snapshot: DecisionSnapshot | null;
  } | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Deep link support via ?open=DEC-001
  useEffect(() => {
    const openParam = searchParams.get("open");
    if (openParam) {
      const match = decisions.find((d) => d.id === openParam);
      if (match) {
        setSelectedDecisionId(match.id);
      }
    }
  }, [searchParams, decisions]);

  const selectedDecision = useMemo(() => {
    if (!selectedDecisionId) return null;
    return decisions.find((d) => d.id === selectedDecisionId) ?? null;
  }, [decisions, selectedDecisionId]);

  const selectedSnapshot = useMemo(() => {
    if (!selectedDecisionId) return null;
    return getSnapshot(selectedDecisionId) ?? null;
  }, [getSnapshot, selectedDecisionId]);

  const openDecisionDrawer = (id: string) => {
    setSelectedDecisionId(id);
    setDrawerTab("summary");
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("open", id);
        return next;
      },
      { replace: true },
    );
  };

  const closeDecisionDrawer = () => {
    setSelectedDecisionId(null);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("open");
        return next;
      },
      { replace: true },
    );
  };

  // KPI counts
  const totalCount = decisions.length;
  const pendingCount = decisions.filter((d) => d.status === "Pending approval").length;
  const approvedCount = decisions.filter((d) => d.status === "Approved").length;
  const rejectedCount = decisions.filter((d) => d.status === "Rejected").length;
  const draftCount = decisions.filter((d) => d.status === "Draft").length;

  const pendingDecisions = useMemo(
    () => decisions.filter((d) => d.status === "Pending approval"),
    [decisions],
  );

  // Filtered decisions for main table
  const filteredDecisions = useMemo(() => {
    if (statusFilter === "all") return decisions;
    return decisions.filter((d) => d.status === statusFilter);
  }, [decisions, statusFilter]);

  // Export decision report
  const handleExportReport = (decision: DecisionRecord, snapshot: DecisionSnapshot | null) => {
    const reportText = formatDecisionReportText({ decision, snapshot });
    const blob = new Blob([reportText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Decision-${decision.id}-Report.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    logAuditEvent("report_exported", `Exported decision report for ${decision.id}`);
    toast.success(`Exported report for ${decision.id}`);
  };

  const handleOpenInStudio = (decisionId: string) => {
    restoreRun(decisionId);
    navigate("/app/simulate");
  };

  // Main table column definitions
  const columns: ColumnDef<DecisionRecord>[] = [
    {
      key: "id",
      header: "Decision ID",
      sortable: true,
      accessor: (d) => d.id,
      render: (d) => (
        <span className="font-mono font-bold text-white tracking-wider flex items-center gap-1.5">
          {d.id}
          {d.isLocked && <Lock className="w-3 h-3 text-amber-400" />}
        </span>
      ),
    },
    {
      key: "timestamp",
      header: "Timestamp",
      sortable: true,
      accessor: (d) => d.timestamp,
      render: (d) => {
        const date = new Date(d.timestamp);
        return (
          <span className="text-xs text-gray-400 whitespace-nowrap">
            {date.toLocaleDateString([], { month: "short", day: "numeric" })}{" "}
            {date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
        );
      },
    },
    {
      key: "scenarioName",
      header: "Scenario",
      sortable: true,
      accessor: (d) => d.scenarioName,
      render: (d) => (
        <span className="text-xs font-medium text-gray-200 line-clamp-1 max-w-[200px]" title={d.scenarioName}>
          {d.scenarioName}
        </span>
      ),
    },
    {
      key: "destinationName",
      header: "Destination",
      sortable: true,
      accessor: (d) => d.destinationName,
      render: (d) => (
        <span className="text-xs text-gray-300 flex items-center gap-1">
          <MapPin className="w-3 h-3 text-brand-blue shrink-0" />
          <span className="truncate max-w-[150px]">{d.destinationName}</span>
        </span>
      ),
    },
    {
      key: "bestRoute",
      header: "Best Route",
      sortable: true,
      accessor: (d) => d.bestRoute,
      render: (d) => (
        <span className="font-mono text-[11px] text-gray-300 truncate max-w-[130px]" title={d.bestRoute}>
          {d.bestRoute}
        </span>
      ),
    },
    {
      key: "deltaCost",
      header: "Delta Cost",
      sortable: true,
      align: "right",
      accessor: (d) => d.deltas.cost,
      render: (d) => {
        const val = d.deltas.cost;
        const color = val > 0 ? "text-amber-400" : val < 0 ? "text-green-400" : "text-gray-400";
        return (
          <span className={`font-mono text-xs font-semibold ${color}`}>
            {val === 0 ? "$0" : `${val > 0 ? "+" : ""}${money(val)}`}
          </span>
        );
      },
    },
    {
      key: "deltaDays",
      header: "Delta Days",
      sortable: true,
      align: "right",
      accessor: (d) => d.deltas.days,
      render: (d) => {
        const val = d.deltas.days;
        const color = val > 0 ? "text-amber-400" : val < 0 ? "text-green-400" : "text-gray-400";
        return (
          <span className={`font-mono text-xs font-semibold ${color}`}>
            {val === 0 ? "0 d" : `${val > 0 ? "+" : ""}${val.toFixed(1)} d`}
          </span>
        );
      },
    },
    {
      key: "retailersAffected",
      header: "Impacted",
      sortable: true,
      align: "center",
      accessor: (d) => d.networkImpactSummary.retailersAffected,
      render: (d) => (
        <span className="text-xs text-gray-300 font-mono">
          {d.networkImpactSummary.retailersAffected}/{d.networkImpactSummary.totalRetailers}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      accessor: (d) => d.status,
      render: (d) => (
        <StatusBadge tone={STATUS_TONES[d.status]} size="sm">
          {d.status}
        </StatusBadge>
      ),
    },
    {
      key: "reviewer",
      header: "Reviewer",
      sortable: true,
      accessor: (d) => d.reviewer ?? "",
      render: (d) => (
        <span className="text-xs text-gray-400 truncate max-w-[120px]">
          {d.reviewer ?? "—"}
        </span>
      ),
    },
  ];

  // Mobile card renderer for DataTable
  const renderMobileCard = (d: DecisionRecord) => (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-mono font-bold text-white text-sm flex items-center gap-1.5">
          {d.id}
          {d.isLocked && <Lock className="w-3 h-3 text-amber-400" />}
        </span>
        <StatusBadge tone={STATUS_TONES[d.status]} size="sm">
          {d.status}
        </StatusBadge>
      </div>
      <div>
        <div className="text-xs font-semibold text-gray-200">{d.scenarioName}</div>
        <div className="text-[11px] text-gray-400 flex items-center gap-1 mt-0.5">
          <MapPin className="w-3 h-3 text-brand-blue" />
          <span>{d.destinationName}</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/5 text-xs">
        <div>
          <span className="text-gray-500 block text-[10px] uppercase">Delta Cost</span>
          <span
            className={`font-mono font-semibold ${
              d.deltas.cost > 0 ? "text-amber-400" : d.deltas.cost < 0 ? "text-green-400" : "text-gray-300"
            }`}
          >
            {d.deltas.cost === 0 ? "$0" : `${d.deltas.cost > 0 ? "+" : ""}${money(d.deltas.cost)}`}
          </span>
        </div>
        <div>
          <span className="text-gray-500 block text-[10px] uppercase">Delta Days</span>
          <span
            className={`font-mono font-semibold ${
              d.deltas.days > 0 ? "text-amber-400" : d.deltas.days < 0 ? "text-green-400" : "text-gray-300"
            }`}
          >
            {d.deltas.days === 0 ? "0 d" : `${d.deltas.days > 0 ? "+" : ""}${d.deltas.days.toFixed(1)} d`}
          </span>
        </div>
      </div>
      <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1">
        <span>Route: {d.bestRoute}</span>
        <span>{new Date(d.timestamp).toLocaleDateString()}</span>
      </div>
    </div>
  );

  // Drawer tabs
  const drawerTabs: TabItem[] = [
    { id: "summary", label: "Summary" },
    { id: "route", label: "Route" },
    { id: "impact", label: "Impact" },
    { id: "history", label: "History" },
  ];

  // Audit history for selected decision
  const decisionAuditHistory = useMemo(() => {
    if (!selectedDecision) return [];
    return auditLog.filter((entry) => entry.details.includes(selectedDecision.id));
  }, [auditLog, selectedDecision]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Decisions & Governance"
        subtitle="Formal decision records, deterministic governance lifecycles, and operational execution plans."
        actions={
          <Link
            to="/app/simulate"
            className="h-10 px-4 rounded-xl bg-brand-blue hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-lg shadow-brand-blue/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <span>Simulation Studio</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        }
      />

      {/* KPI Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <KpiTile
          label="Total Decisions"
          value={totalCount}
          delta="Logged"
          deltaTone="neutral"
          icon={<FileCheck2 className="w-4 h-4 sm:w-5 sm:h-5" />}
          accent="blue"
        />
        <KpiTile
          label="Awaiting Approval"
          value={pendingCount}
          delta={pendingCount > 0 ? "Review Required" : "All Clear"}
          deltaTone={pendingCount > 0 ? "bad" : "good"}
          icon={<Clock className="w-4 h-4 sm:w-5 sm:h-5" />}
          accent="purple"
        />
        <KpiTile
          label="Approved"
          value={approvedCount}
          delta="Enforced"
          deltaTone="good"
          icon={<CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />}
          accent="green"
        />
        <KpiTile
          label="Rejected"
          value={rejectedCount}
          delta="Declined"
          deltaTone={rejectedCount > 0 ? "bad" : "neutral"}
          icon={<XCircle className="w-4 h-4 sm:w-5 sm:h-5" />}
          accent="red"
        />
        <KpiTile
          label="Drafts"
          value={draftCount}
          delta="In Evaluation"
          deltaTone="neutral"
          icon={<FileEdit className="w-4 h-4 sm:w-5 sm:h-5" />}
          accent="purple"
        />
      </div>

      {/* Awaiting Review Banner (Visible when pending decisions exist) */}
      {pendingDecisions.length > 0 && (
        <Card variant="highlighted" className="p-4 sm:p-5 border-amber-500/30">
          <div className="flex items-start sm:items-center justify-between gap-4 flex-col sm:flex-row mb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">
                  Awaiting Your Governance Review ({pendingDecisions.length})
                </h2>
                <p className="text-xs text-gray-400">
                  The following disruption decisions require operator sign-off before operational dispatch.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {pendingDecisions.map((pending) => (
              <div
                key={pending.id}
                className="p-3.5 rounded-xl bg-neutral-900/80 border border-white/10 hover:border-amber-500/40 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-amber-400">{pending.id}</span>
                    <span className="text-[10px] text-gray-400">
                      {new Date(pending.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-white truncate" title={pending.scenarioName}>
                    {pending.scenarioName}
                  </div>
                  <div className="text-[11px] text-gray-400 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-brand-blue shrink-0" />
                    <span className="truncate">{pending.destinationName}</span>
                  </div>
                  <div className="flex items-center gap-3 pt-1 text-xs">
                    <span className="text-gray-400 text-[11px]">
                      Cost:{" "}
                      <strong className={pending.deltas.cost > 0 ? "text-amber-400" : "text-green-400"}>
                        {pending.deltas.cost >= 0 ? "+" : ""}
                        {money(pending.deltas.cost)}
                      </strong>
                    </span>
                    <span className="text-gray-400 text-[11px]">
                      Days:{" "}
                      <strong className={pending.deltas.days > 0 ? "text-amber-400" : "text-green-400"}>
                        {pending.deltas.days >= 0 ? "+" : ""}
                        {pending.deltas.days.toFixed(1)}d
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() => setReviewingDecision(pending)}
                    className="flex-1 h-8 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Review Decision</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openDecisionDrawer(pending.id)}
                    className="h-8 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 text-xs flex items-center justify-center transition-colors cursor-pointer"
                    title="View Details"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Main Decisions Registry Section */}
      {decisions.length === 0 ? (
        <EmptyState
          icon={<FileCheck2 className="w-8 h-8 text-brand-blue" />}
          title="No Decision Records Yet"
          message="Simulate a disruption scenario in the studio to generate deterministic agent routing decisions, formal review records, and operational action plans."
          action={
            <Link
              to="/app/simulate"
              className="h-10 px-5 rounded-xl bg-brand-blue hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>Open Simulation Studio</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          }
        />
      ) : (
        <Card variant="glass" className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-white/10">
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide uppercase font-mono">
                Decisions Registry
              </h2>
              <p className="text-xs text-gray-400">
                Click any row to inspect routing decisions, network impact, and approval timelines.
              </p>
            </div>

            {/* Status Filter Chips */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: "all", label: "All", count: totalCount },
                { id: "Pending approval", label: "Pending", count: pendingCount },
                { id: "Draft", label: "Draft", count: draftCount },
                { id: "Approved", label: "Approved", count: approvedCount },
                { id: "Rejected", label: "Rejected", count: rejectedCount },
              ].map((filter) => {
                const isActive = statusFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setStatusFilter(filter.id)}
                    className={`h-7 px-2.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isActive
                        ? "bg-white/15 text-white font-semibold border border-white/20"
                        : "bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-transparent"
                    }`}
                  >
                    <span>{filter.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        isActive ? "bg-white/20 text-white" : "bg-white/5 text-gray-500"
                      }`}
                    >
                      {filter.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <DataTable<DecisionRecord>
            data={filteredDecisions}
            columns={columns}
            keyExtractor={(d) => d.id}
            searchable={true}
            searchPlaceholder="Search decision ID, scenario, destination, or reviewer..."
            searchFilter={(d, q) =>
              d.id.toLowerCase().includes(q.toLowerCase()) ||
              d.scenarioName.toLowerCase().includes(q.toLowerCase()) ||
              d.destinationName.toLowerCase().includes(q.toLowerCase()) ||
              d.bestRoute.toLowerCase().includes(q.toLowerCase()) ||
              Boolean(d.reviewer && d.reviewer.toLowerCase().includes(q.toLowerCase()))
            }
            initialSortKey="timestamp"
            initialSortDir="desc"
            pageSizeOptions={[10, 25, 50, "all"]}
            initialPageSize={10}
            onRowClick={(d) => openDecisionDrawer(d.id)}
            renderMobileCard={renderMobileCard}
          />
        </Card>
      )}

      {/* Decision Details Drawer */}
      <Drawer
        isOpen={Boolean(selectedDecision)}
        onClose={closeDecisionDrawer}
        title={selectedDecision ? `Decision Record: ${selectedDecision.id}` : "Decision Details"}
        size="xl"
      >
        {selectedDecision && (
          <div className="space-y-6">
            {/* Drawer Header Badge Bar */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <StatusBadge tone={STATUS_TONES[selectedDecision.status]}>
                  {selectedDecision.status}
                </StatusBadge>
                {selectedDecision.isLocked ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    <Lock className="w-3 h-3" /> Locked
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-white/5 text-gray-400 border border-white/10">
                    <Unlock className="w-3 h-3" /> Editable
                  </span>
                )}
              </div>
              <span className="text-xs text-gray-400 font-mono">
                {new Date(selectedDecision.timestamp).toLocaleString()}
              </span>
            </div>

            {/* Drawer Tabs */}
            <Tabs tabs={drawerTabs} activeTab={drawerTab} onChange={setDrawerTab} />

            {/* TAB 1: SUMMARY */}
            {drawerTab === "summary" && (
              <div className="space-y-5">
                {/* Verdict Headline */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-brand-blue/15 to-brand-purple/10 border border-brand-blue/20 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-brand-blue">
                    Multi-Agent Synthesis Verdict
                  </div>
                  <p className="text-sm font-medium text-white leading-relaxed">
                    {selectedSnapshot?.decisionResult
                      ? generateVerdict(selectedSnapshot.decisionResult)
                      : selectedDecision.decisionResult
                        ? generateVerdict(selectedDecision.decisionResult)
                        : "Decision verdict recorded without inline explanation."}
                  </p>
                </div>

                {/* Scenario & Target Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-neutral-900 border border-white/10 space-y-1">
                    <span className="text-gray-400 block text-[10px] uppercase tracking-wider">
                      Simulated Incident
                    </span>
                    <div className="font-semibold text-white">{selectedDecision.scenarioName}</div>
                    {selectedDecision.scenario?.description && (
                      <p className="text-[11px] text-gray-400 leading-normal pt-1">
                        {selectedDecision.scenario.description}
                      </p>
                    )}
                  </div>
                  <div className="p-3.5 rounded-xl bg-neutral-900 border border-white/10 space-y-1">
                    <span className="text-gray-400 block text-[10px] uppercase tracking-wider">
                      Target Destination
                    </span>
                    <div className="font-semibold text-white flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-brand-blue" />
                      <span>{selectedDecision.destinationName}</span>
                    </div>
                    <div className="text-[11px] text-gray-400 pt-1">
                      Best Disrupted Path:{" "}
                      <span className="font-mono text-gray-200">{selectedDecision.bestRoute}</span>
                    </div>
                  </div>
                </div>

                {/* Evaluation Weights Chips */}
                <div className="p-3.5 rounded-xl bg-neutral-900 border border-white/10 space-y-2">
                  <span className="text-gray-400 block text-[10px] uppercase tracking-wider">
                    Evaluation Objective Weights
                  </span>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-1 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-mono font-medium">
                      Cost: {Math.round(selectedDecision.weights.cost * 100)}%
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-mono font-medium">
                      Time: {Math.round(selectedDecision.weights.time * 100)}%
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-mono font-medium">
                      Risk: {Math.round(selectedDecision.weights.risk * 100)}%
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-mono font-medium">
                      Reliability: {Math.round(selectedDecision.weights.reliability * 100)}%
                    </span>
                  </div>
                </div>

                {/* KPI Overview Tiles */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-neutral-900 border border-white/10">
                    <span className="text-gray-400 text-[10px] uppercase">Delta Cost</span>
                    <div
                      className={`text-base font-bold font-mono ${
                        selectedDecision.deltas.cost > 0
                          ? "text-amber-400"
                          : selectedDecision.deltas.cost < 0
                            ? "text-green-400"
                            : "text-gray-200"
                      }`}
                    >
                      {selectedDecision.deltas.cost >= 0 ? "+" : ""}
                      {money(selectedDecision.deltas.cost)}
                    </div>
                    <span className="text-[11px] text-gray-500">
                      {selectedDecision.deltas.costPct >= 0 ? "+" : ""}
                      {(selectedDecision.deltas.costPct * 100).toFixed(1)}% vs baseline
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-neutral-900 border border-white/10">
                    <span className="text-gray-400 text-[10px] uppercase">Delta Transit Days</span>
                    <div
                      className={`text-base font-bold font-mono ${
                        selectedDecision.deltas.days > 0
                          ? "text-amber-400"
                          : selectedDecision.deltas.days < 0
                            ? "text-green-400"
                            : "text-gray-200"
                      }`}
                    >
                      {selectedDecision.deltas.days >= 0 ? "+" : ""}
                      {selectedDecision.deltas.days.toFixed(1)} d
                    </div>
                    <span className="text-[11px] text-gray-500">
                      {selectedDecision.deltas.daysPct >= 0 ? "+" : ""}
                      {(selectedDecision.deltas.daysPct * 100).toFixed(1)}% vs baseline
                    </span>
                  </div>
                </div>

                {/* Reviewer / Decision Sign-off Info */}
                <div className="p-4 rounded-xl bg-neutral-900 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-[10px] uppercase tracking-wider">
                      Governance Sign-Off
                    </span>
                    {selectedDecision.status === "Approved" ? (
                      <span className="text-xs text-green-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                      </span>
                    ) : selectedDecision.status === "Rejected" ? (
                      <span className="text-xs text-red-400 flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> Rejected
                      </span>
                    ) : (
                      <span className="text-xs text-gray-400">Pending Operator Sign-off</span>
                    )}
                  </div>

                  {selectedDecision.reviewer ? (
                    <div className="space-y-1 pt-1 text-xs">
                      <div className="text-white font-medium">
                        Reviewed by: <strong>{selectedDecision.reviewer}</strong>
                      </div>
                      {selectedDecision.decidedAt && (
                        <div className="text-gray-400 text-[11px]">
                          Decided at: {new Date(selectedDecision.decidedAt).toLocaleString()}
                        </div>
                      )}
                      {selectedDecision.comment && (
                        <div className="p-2.5 rounded-lg bg-neutral-950 border border-white/5 text-gray-300 italic text-[11px]">
                          "{selectedDecision.comment}"
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500 italic pt-1">
                      No reviewer sign-off has been registered yet for this record.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: ROUTE */}
            {drawerTab === "route" && (
              <div className="space-y-6">
                {selectedSnapshot?.decisionResult || selectedDecision.decisionResult ? (
                  <>
                    <div>
                      <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-2">
                        Optimal Rerouted Path
                      </h3>
                      <RouteJourney
                        candidate={
                          selectedSnapshot?.decisionResult.disrupted ??
                          selectedDecision.decisionResult.disrupted ??
                          null
                        }
                        baselineCandidate={
                          selectedSnapshot?.decisionResult.baseline ??
                          selectedDecision.decisionResult.baseline ??
                          null
                        }
                        locations={supplyData?.locations ?? []}
                        title="Disrupted Candidate Journey"
                      />
                    </div>

                    {(selectedSnapshot?.decisionResult.baseline ||
                      selectedDecision.decisionResult.baseline) && (
                      <div className="pt-4 border-t border-white/10">
                        <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-2">
                          Baseline Reference Path
                        </h3>
                        <RouteJourney
                          candidate={
                            selectedSnapshot?.decisionResult.baseline ??
                            selectedDecision.decisionResult.baseline ??
                            null
                          }
                          locations={supplyData?.locations ?? []}
                          isBaseline={true}
                          title="Baseline Pre-Disruption Journey"
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <div className="p-8 text-center text-xs text-gray-500 bg-neutral-900 rounded-xl border border-white/10">
                    Route journey data is not available for this record.
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: IMPACT */}
            {drawerTab === "impact" && (
              <div className="space-y-5">
                {/* Network-wide metrics */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-neutral-900 border border-white/10">
                    <span className="text-gray-400 text-[10px] uppercase">Retailers Impacted</span>
                    <div className="text-base font-bold text-white font-mono mt-1">
                      {selectedDecision.networkImpactSummary.retailersAffected} /{" "}
                      {selectedDecision.networkImpactSummary.totalRetailers}
                    </div>
                    <span className="text-[11px] text-gray-500">
                      {(selectedDecision.networkImpactSummary.retailersAffectedRate * 100).toFixed(1)}% of total
                      network
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-neutral-900 border border-white/10">
                    <span className="text-gray-400 text-[10px] uppercase">Est. Weekly Cost Impact</span>
                    <div className="text-base font-bold text-amber-400 font-mono mt-1">
                      {money(selectedDecision.networkImpactSummary.estimatedWeeklyCostImpact)}
                    </div>
                    <span className="text-[11px] text-gray-500">Across all destinations</span>
                  </div>
                </div>

                {/* Retailer impact table */}
                {selectedSnapshot?.networkImpact?.retailers ? (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                      All Network Retailers Impact Assessment
                    </h4>
                    <DataTable
                      data={selectedSnapshot.networkImpact.retailers}
                      keyExtractor={(r) => r.retailerId}
                      searchable={false}
                      pageSizeOptions={[10, 25, "all"]}
                      initialPageSize={10}
                      columns={[
                        {
                          key: "retailer",
                          header: "Retailer",
                          render: (r) => (
                            <span className="text-xs font-medium text-white">{r.retailerName}</span>
                          ),
                        },
                        {
                          key: "baseline",
                          header: "Baseline Route",
                          render: (r) => (
                            <span className="font-mono text-[11px] text-gray-400">
                              {r.baselineBestPath?.pathId ?? "N/A"}
                            </span>
                          ),
                        },
                        {
                          key: "newRoute",
                          header: "New Route",
                          render: (r) => (
                            <span className="font-mono text-[11px] text-gray-200">
                              {r.disruptedBestPath?.pathId ?? "No Path"}
                            </span>
                          ),
                        },
                        {
                          key: "deltaCost",
                          header: "Delta Cost",
                          align: "right",
                          render: (r) => (
                            <span
                              className={`font-mono text-xs ${
                                r.deltaCost > 0
                                  ? "text-amber-400"
                                  : r.deltaCost < 0
                                    ? "text-green-400"
                                    : "text-gray-400"
                              }`}
                            >
                              {r.deltaCost >= 0 ? "+" : ""}
                              {money(r.deltaCost)}
                            </span>
                          ),
                        },
                        {
                          key: "deltaDays",
                          header: "Delta Days",
                          align: "right",
                          render: (r) => (
                            <span
                              className={`font-mono text-xs ${
                                r.deltaDays > 0
                                  ? "text-amber-400"
                                  : r.deltaDays < 0
                                    ? "text-green-400"
                                    : "text-gray-400"
                              }`}
                            >
                              {r.deltaDays >= 0 ? "+" : ""}
                              {r.deltaDays.toFixed(1)}d
                            </span>
                          ),
                        },
                      ]}
                    />
                  </div>
                ) : (
                  <div className="p-6 text-center text-xs text-gray-500 bg-neutral-900 rounded-xl border border-white/10">
                    Network impact breakdown table is not available for this record.
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: HISTORY */}
            {drawerTab === "history" && (
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                  Decision Audit Trail
                </h4>

                {decisionAuditHistory.length === 0 ? (
                  <div className="p-6 text-center text-xs text-gray-500 bg-neutral-900 rounded-xl border border-white/10">
                    No specific audit trail entries registered for this decision ID.
                  </div>
                ) : (
                  <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-white/10">
                    {decisionAuditHistory.map((item) => (
                      <div key={item.id} className="relative group">
                        <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-brand-blue ring-4 ring-neutral-950" />
                        <div className="p-3 rounded-xl bg-neutral-900 border border-white/10 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] text-brand-blue font-bold">
                              {item.eventType}
                            </span>
                            <span className="text-[10px] text-gray-500">
                              {new Date(item.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                          <p className="text-xs text-gray-300 leading-relaxed">{item.details}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Drawer Footer Actions */}
            <div className="pt-4 border-t border-white/10 flex flex-wrap items-center gap-2">
              {selectedDecision.status === "Draft" && (
                <button
                  type="button"
                  onClick={() => submitDecision(selectedDecision.id)}
                  className="h-9 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Clock className="w-4 h-4" />
                  <span>Submit for Approval</span>
                </button>
              )}

              {selectedDecision.status === "Pending approval" && (
                <button
                  type="button"
                  onClick={() => setReviewingDecision(selectedDecision)}
                  className="h-9 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Review Decision</span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  setActionPlanTarget({
                    decision: selectedDecision,
                    snapshot: selectedSnapshot,
                  })
                }
                className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>Action Plan</span>
              </button>

              <button
                type="button"
                onClick={() => handleExportReport(selectedDecision, selectedSnapshot)}
                className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export Report</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenInStudio(selectedDecision.id)}
                className="h-9 px-3.5 rounded-xl bg-brand-blue/20 hover:bg-brand-blue/30 text-brand-blue border border-brand-blue/30 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ml-auto"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Open in Studio</span>
              </button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Review Modal */}
      <DecisionReviewModal
        isOpen={Boolean(reviewingDecision)}
        onClose={() => setReviewingDecision(null)}
        decision={reviewingDecision}
      />

      {/* Action Plan Modal */}
      <ActionPlanView
        isOpen={Boolean(actionPlanTarget)}
        onClose={() => setActionPlanTarget(null)}
        decision={actionPlanTarget?.decision}
        snapshot={actionPlanTarget?.snapshot}
      />
    </div>
  );
}
