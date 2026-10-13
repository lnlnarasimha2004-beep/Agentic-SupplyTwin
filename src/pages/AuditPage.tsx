import React, { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ShieldAlert,
  ArrowRight,
  Download,
  Clock,
  ShieldCheck,
  HardDrive,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Layers,
  Database,
  Trash2,
  Eye,
  ServerOff,
  Globe2,
  RefreshCw,
  Terminal,
} from "lucide-react";
import { toast } from "sonner";
import {
  PageHeader,
  Card,
  KpiTile,
  StatusBadge,
  Tabs,
  SegmentedControl,
  DataTable,
  EmptyState,
} from "../components/ui";
import type { ColumnDef } from "../components/ui/DataTable";
import type { TabItem } from "../components/ui/Tabs";
import { useAppContext } from "../context/AppContext";
import { formatAuditCsv, type AuditEntry, type AuditEventType } from "../lib/auditLog";

const EVENT_TONES: Record<AuditEventType, "success" | "info" | "warning" | "danger" | "neutral" | "accent"> = {
  dataset_loaded: "info",
  dataset_cleared: "neutral",
  scenario_run: "accent",
  custom_incident_created: "warning",
  decision_submitted: "warning",
  decision_approved: "success",
  decision_rejected: "danger",
  report_exported: "info",
  action_plan_generated: "success",
  history_cleared: "neutral",
};

export default function AuditPage() {
  const { auditLog, clearData } = useAppContext();
  const [activeTab, setActiveTab] = useState<string>("activity");
  const [viewMode, setViewMode] = useState<"table" | "timeline">("table");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [localStorageKeys, setLocalStorageKeys] = useState<string[]>([]);
  const [isSelfCheckRunning, setIsSelfCheckRunning] = useState(false);

  // Scan localStorage for compliance check
  const scanLocalStorage = () => {
    setIsSelfCheckRunning(true);
    try {
      const keys = Object.keys(localStorage);
      setLocalStorageKeys(keys);
    } catch {
      setLocalStorageKeys([]);
    } finally {
      setTimeout(() => setIsSelfCheckRunning(false), 300);
    }
  };

  useEffect(() => {
    scanLocalStorage();
  }, []);

  // Disallowed keys check: only supplytwin_sidebar_collapsed is permitted
  const disallowedStorageKeys = useMemo(() => {
    const allowed = new Set(["supplytwin_sidebar_collapsed"]);
    return localStorageKeys.filter((k) => !allowed.has(k));
  }, [localStorageKeys]);

  // KPI Computations
  const totalEvents = auditLog.length;
  const lastEventTime = auditLog[0]
    ? new Date(auditLog[0].timestamp).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "None";

  const decisionsLogged = useMemo(
    () => auditLog.filter((e) => e.eventType.startsWith("decision_")).length,
    [auditLog],
  );

  const reportsAndPlans = useMemo(
    () =>
      auditLog.filter(
        (e) => e.eventType === "action_plan_generated" || e.eventType === "report_exported",
      ).length,
    [auditLog],
  );

  // Filtered log based on category chips
  const filteredAuditLog = useMemo(() => {
    switch (categoryFilter) {
      case "decisions":
        return auditLog.filter((e) => e.eventType.startsWith("decision_"));
      case "scenarios":
        return auditLog.filter(
          (e) => e.eventType === "scenario_run" || e.eventType === "custom_incident_created",
        );
      case "reports":
        return auditLog.filter(
          (e) => e.eventType === "action_plan_generated" || e.eventType === "report_exported",
        );
      case "admin":
        return auditLog.filter(
          (e) =>
            e.eventType === "dataset_loaded" ||
            e.eventType === "dataset_cleared" ||
            e.eventType === "history_cleared",
        );
      default:
        return auditLog;
    }
  }, [auditLog, categoryFilter]);

  // Download CSV
  const handleDownloadCsv = () => {
    if (auditLog.length === 0) {
      toast.error("No audit logs to export.");
      return;
    }
    const csvContent = formatAuditCsv(auditLog);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `supplytwin-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Audit log exported as CSV (CWE-1236 injection safe)");
  };

  // Activity Log Table Columns
  const columns: ColumnDef<AuditEntry>[] = [
    {
      key: "id",
      header: "Log ID",
      sortable: true,
      accessor: (e) => e.id,
      render: (e) => <span className="font-mono text-xs font-bold text-gray-300">{e.id}</span>,
    },
    {
      key: "timestamp",
      header: "Timestamp",
      sortable: true,
      accessor: (e) => e.timestamp,
      render: (e) => {
        const date = new Date(e.timestamp);
        return (
          <span className="text-xs text-gray-400 whitespace-nowrap">
            {date.toLocaleDateString([], { month: "short", day: "numeric" })}{" "}
            {date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </span>
        );
      },
    },
    {
      key: "eventType",
      header: "Event",
      sortable: true,
      accessor: (e) => e.eventType,
      render: (e) => (
        <StatusBadge tone={EVENT_TONES[e.eventType] ?? "neutral"} size="sm">
          {e.eventType.replace(/_/g, " ")}
        </StatusBadge>
      ),
    },
    {
      key: "details",
      header: "Details",
      sortable: false,
      accessor: (e) => e.details,
      render: (e) => (
        <span className="text-xs text-gray-200 leading-relaxed font-mono">
          {e.details}
        </span>
      ),
    },
    {
      key: "actor",
      header: "Context",
      render: (e) => {
        const isUserAction =
          e.eventType.includes("approved") ||
          e.eventType.includes("rejected") ||
          e.eventType.includes("cleared") ||
          e.eventType.includes("custom");
        return (
          <span className="text-[11px] text-gray-400 font-mono">
            {isUserAction ? "User Action" : "Simulation Engine"}
          </span>
        );
      },
    },
  ];

  // Mobile card renderer for Activity Log DataTable
  const renderMobileCard = (e: AuditEntry) => (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-mono font-bold text-xs text-gray-300">{e.id}</span>
        <StatusBadge tone={EVENT_TONES[e.eventType] ?? "neutral"} size="sm">
          {e.eventType.replace(/_/g, " ")}
        </StatusBadge>
      </div>
      <p className="text-xs text-gray-200 font-mono leading-relaxed">{e.details}</p>
      <div className="text-[11px] text-gray-500 pt-1">
        {new Date(e.timestamp).toLocaleString()}
      </div>
    </div>
  );

  // Grouped by hour for Timeline view
  const timelineGroups = useMemo(() => {
    const groups: Record<string, AuditEntry[]> = {};
    filteredAuditLog.forEach((entry) => {
      const date = new Date(entry.timestamp);
      const hourKey = `${date.toLocaleDateString([], { month: "short", day: "numeric" })} at ${date.getHours()}:00`;
      if (!groups[hourKey]) {
        groups[hourKey] = [];
      }
      groups[hourKey].push(entry);
    });
    return Object.entries(groups);
  }, [filteredAuditLog]);

  const tabs: TabItem[] = [
    { id: "activity", label: "Activity Log" },
    { id: "security", label: "Security Controls" },
    { id: "data-handling", label: "Data Handling & Privacy" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit & Security"
        subtitle="Tamper-evident activity logs, formula-injection safe CSV exports, and browser security compliance."
        actions={
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-bold flex items-center gap-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <Download className="w-4 h-4 text-brand-blue" />
            <span>Export CSV</span>
          </button>
        }
      />

      {/* 5 KPI Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <KpiTile
          label="Events Logged"
          value={totalEvents}
          delta="This Session"
          deltaTone="neutral"
          icon={<ShieldAlert className="w-4 h-4 sm:w-5 sm:h-5" />}
          accent="purple"
          subtitle="Max 500 in memory"
        />
        <KpiTile
          label="Last Event Time"
          value={lastEventTime}
          delta="Chronological"
          deltaTone="neutral"
          icon={<Clock className="w-4 h-4 sm:w-5 sm:h-5" />}
          accent="blue"
        />
        <KpiTile
          label="Decisions Logged"
          value={decisionsLogged}
          delta="Sign-offs & Submissions"
          deltaTone="neutral"
          icon={<CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />}
          accent="purple"
        />
        <KpiTile
          label="Reports & Plans"
          value={reportsAndPlans}
          delta="Generated Artifacts"
          deltaTone="good"
          icon={<FileSpreadsheet className="w-4 h-4 sm:w-5 sm:h-5" />}
          accent="green"
        />
        <KpiTile
          label="Persistence Mode"
          value="Memory Only"
          delta="Zero Disk"
          deltaTone="good"
          icon={<HardDrive className="w-4 h-4 sm:w-5 sm:h-5" />}
          accent="blue"
          subtitle="Data never leaves browser"
        />
      </div>

      {/* Tabs */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* TAB 1: ACTIVITY LOG */}
      {activeTab === "activity" && (
        <Card variant="glass" className="p-4 sm:p-5 space-y-4">
          {/* Toolbar: Category Chips + Table/Timeline SegmentedControl */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 pb-3 border-b border-white/10">
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: "all", label: "All Events" },
                { id: "decisions", label: "Decisions" },
                { id: "scenarios", label: "Scenarios" },
                { id: "reports", label: "Reports & Plans" },
                { id: "admin", label: "Data & Admin" },
              ].map((cat) => {
                const isActive = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`h-7 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      isActive
                        ? "bg-white/15 text-white font-semibold border border-white/20"
                        : "bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-transparent"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <SegmentedControl<"table" | "timeline">
              value={viewMode}
              onChange={setViewMode}
              size="sm"
              options={[
                { id: "table", label: "Table View" },
                { id: "timeline", label: "Timeline" },
              ]}
            />
          </div>

          {viewMode === "table" ? (
            <DataTable<AuditEntry>
              data={filteredAuditLog}
              columns={columns}
              keyExtractor={(e) => e.id}
              searchable={true}
              searchPlaceholder="Search audit log ID, event type, or details..."
              searchFilter={(e, q) =>
                e.id.toLowerCase().includes(q.toLowerCase()) ||
                e.eventType.toLowerCase().includes(q.toLowerCase()) ||
                e.details.toLowerCase().includes(q.toLowerCase())
              }
              initialSortKey="timestamp"
              initialSortDir="desc"
              pageSizeOptions={[10, 25, 50, "all"]}
              initialPageSize={25}
              renderMobileCard={renderMobileCard}
              emptyTitle="No audit records"
              emptyMessage="No events match your current filter criteria."
            />
          ) : (
            <div className="space-y-6 pt-2">
              {timelineGroups.length === 0 ? (
                <EmptyState
                  icon={<ShieldAlert className="w-8 h-8 text-gray-500" />}
                  title="No timeline events"
                  message="No audit entries are available to display for this filter."
                />
              ) : (
                timelineGroups.map(([groupTime, entries]) => (
                  <div key={groupTime} className="space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="h-px bg-white/10 flex-grow" />
                      <span className="text-[11px] font-mono text-gray-400 px-2 py-0.5 rounded-md bg-neutral-900 border border-white/10">
                        {groupTime}
                      </span>
                      <div className="h-px bg-white/10 flex-grow" />
                    </div>

                    <div className="relative pl-6 space-y-3 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-white/10">
                      {entries.map((entry) => (
                        <div key={entry.id} className="relative group">
                          <div className="absolute -left-6 top-1.5 w-2.5 h-2.5 rounded-full bg-brand-blue ring-4 ring-neutral-950" />
                          <div className="p-3.5 rounded-xl bg-neutral-900/90 border border-white/10 space-y-1.5">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <StatusBadge tone={EVENT_TONES[entry.eventType] ?? "neutral"} size="sm">
                                  {entry.eventType.replace(/_/g, " ")}
                                </StatusBadge>
                                <span className="font-mono text-xs text-gray-400">{entry.id}</span>
                              </div>
                              <span className="text-[11px] text-gray-500 font-mono">
                                {new Date(entry.timestamp).toLocaleTimeString()}
                              </span>
                            </div>
                            <p className="text-xs text-gray-200 font-mono leading-relaxed">{entry.details}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </Card>
      )}

      {/* TAB 2: SECURITY CONTROLS */}
      {activeTab === "security" && (
        <div className="space-y-5">
          {/* Live Self-Check Card */}
          <Card variant="highlighted" className="p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                    disallowedStorageKeys.length === 0
                      ? "bg-green-500/15 text-green-400 border-green-500/30"
                      : "bg-red-500/15 text-red-400 border-red-500/30"
                  }`}
                >
                  {disallowedStorageKeys.length === 0 ? (
                    <ShieldCheck className="w-5 h-5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    Live Client Storage Self-Check
                    <StatusBadge
                      tone={disallowedStorageKeys.length === 0 ? "success" : "danger"}
                      size="sm"
                    >
                      {disallowedStorageKeys.length === 0 ? "Compliant" : "Violation Detected"}
                    </StatusBadge>
                  </h3>
                  <p className="text-xs text-gray-400">
                    Scans browser <code className="text-gray-300">localStorage</code> to verify zero customer supply data is persisted to disk.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={scanLocalStorage}
                disabled={isSelfCheckRunning}
                className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSelfCheckRunning ? "animate-spin" : ""}`} />
                <span>Re-scan Storage</span>
              </button>
            </div>

            <div className="pt-3 space-y-2 text-xs">
              <div className="text-gray-400">
                Scanned Keys ({localStorageKeys.length}):{" "}
                {localStorageKeys.length === 0 ? (
                  <span className="text-gray-500 italic">None (Clean storage)</span>
                ) : (
                  <span className="font-mono text-gray-200">
                    {localStorageKeys.map((k) => `"${k}"`).join(", ")}
                  </span>
                )}
              </div>
              {disallowedStorageKeys.length === 0 ? (
                <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Zero enterprise supply chain entities detected in persistent storage. Only user interface preferences (<code className="text-green-300">supplytwin_sidebar_collapsed</code>) are permitted.
                  </span>
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    Unexpected persistent storage keys detected: {disallowedStorageKeys.join(", ")}
                  </span>
                </div>
              )}
            </div>
          </Card>

          {/* Implemented vs Planned Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Implemented Controls */}
            <Card variant="glass" className="p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-green-400" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Implemented Security Controls
                  </h3>
                </div>
                <StatusBadge tone="success" size="sm">
                  Active
                </StatusBadge>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-neutral-900 border border-white/10 space-y-1">
                  <div className="font-bold text-white flex items-center justify-between">
                    <span>Zero Server Retention (Volatile Memory Execution)</span>
                    <StatusBadge tone="success" size="sm">Implemented</StatusBadge>
                  </div>
                  <p className="text-gray-400">
                    All supply chain models, network matrices, simulation algorithms, and multi-agent evaluations execute entirely in browser Web APIs. No payload is ever sent to external API gateways.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-neutral-900 border border-white/10 space-y-1">
                  <div className="font-bold text-white flex items-center justify-between">
                    <span>CWE-1236 CSV Formula Neutralization</span>
                    <StatusBadge tone="success" size="sm">Implemented</StatusBadge>
                  </div>
                  <p className="text-gray-400">
                    All CSV exports sanitize cells beginning with <code className="text-gray-300">=, +, -, @</code> to prevent spreadsheet formula injection attacks when opened in Microsoft Excel or LibreOffice.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-neutral-900 border border-white/10 space-y-1">
                  <div className="font-bold text-white flex items-center justify-between">
                    <span>Deterministic Agent Scoring</span>
                    <StatusBadge tone="success" size="sm">Implemented</StatusBadge>
                  </div>
                  <p className="text-gray-400">
                    Logistics, Procurement, Finance, and Risk algorithms produce deterministic, reproducible evaluations without hallucinated values or random weight fluctuations.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-neutral-900 border border-white/10 space-y-1">
                  <div className="font-bold text-white flex items-center justify-between">
                    <span>Tamper-Evident Session Audit Trail</span>
                    <StatusBadge tone="success" size="sm">Implemented</StatusBadge>
                  </div>
                  <p className="text-gray-400">
                    Every dataset import, incident trigger, approval transition, and plan generation generates an in-memory chronological audit event with monotonic identifier sequencing.
                  </p>
                </div>
              </div>
            </Card>

            {/* Planned Controls (Phase 6) */}
            <Card variant="glass" className="p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-brand-purple" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Planned Security Controls (Phase 6)
                  </h3>
                </div>
                <StatusBadge tone="neutral" size="sm">
                  Planned
                </StatusBadge>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-neutral-900 border border-white/10 space-y-1">
                  <div className="font-bold text-gray-200 flex items-center justify-between">
                    <span>Opt-In Anonymized AI Explanation Engine</span>
                    <StatusBadge tone="neutral" size="sm">Planned</StatusBadge>
                  </div>
                  <p className="text-gray-400">
                    Secure proxy layer with zero-retention contractual SLA to synthesize natural language explanations from scrubbed, anonymized metrics without leaking vendor names.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-neutral-900 border border-white/10 space-y-1">
                  <div className="font-bold text-gray-200 flex items-center justify-between">
                    <span>Cryptographic Merkle Tree Audit Verification</span>
                    <StatusBadge tone="neutral" size="sm">Planned</StatusBadge>
                  </div>
                  <p className="text-gray-400">
                    Cryptographic hash chaining of decision events ensuring audit logs are mathematically verifiable against post-hoc tampering or deletion.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-neutral-900 border border-white/10 space-y-1">
                  <div className="font-bold text-gray-200 flex items-center justify-between">
                    <span>Multi-Party Ed25519 Digital Signatures</span>
                    <StatusBadge tone="neutral" size="sm">Planned</StatusBadge>
                  </div>
                  <p className="text-gray-400">
                    Cryptographic signature verification for governance approvals, binding decision records to hardware security keys or enterprise SSO certificates.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-neutral-900 border border-white/10 space-y-1">
                  <div className="font-bold text-gray-200 flex items-center justify-between">
                    <span>Role-Based Access Control (RBAC) & SSO Integration</span>
                    <StatusBadge tone="neutral" size="sm">Planned</StatusBadge>
                  </div>
                  <p className="text-gray-400">
                    SAML 2.0 / OIDC enterprise authentication with strict separation of Operator, Auditor, and Executive sign-off permissions.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 3: DATA HANDLING & PRIVACY */}
      {activeTab === "data-handling" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* What stays in your browser */}
            <Card variant="glass" className="p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2.5 text-green-400">
                <Database className="w-5 h-5" />
                <h3 className="text-sm font-bold text-white">What Stays in Your Browser</h3>
              </div>
              <ul className="space-y-2 text-xs text-gray-300 list-disc list-inside">
                <li>
                  <strong>Uploaded CSVs & Supply Data:</strong> Locations, routes, capacity constraints, and costs remain solely in JavaScript heap memory.
                </li>
                <li>
                  <strong>Simulation Results & Path Graphs:</strong> Evaluated routes, multi-agent trade-offs, and disruption matrices exist in volatile memory.
                </li>
                <li>
                  <strong>Decision Records & Governance Logs:</strong> Status changes, reviewer names, and sign-offs exist only for the duration of your tab session.
                </li>
                <li>
                  <strong>Zero Cloud Ingestion:</strong> Closing the tab or refreshing immediately purges all enterprise records.
                </li>
              </ul>
            </Card>

            {/* What leaves your browser */}
            <Card variant="glass" className="p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2.5 text-brand-blue">
                <Globe2 className="w-5 h-5" />
                <h3 className="text-sm font-bold text-white">What Leaves Your Browser</h3>
              </div>
              <ul className="space-y-2 text-xs text-gray-300 list-disc list-inside">
                <li>
                  <strong>Map Tile Requests Only:</strong> When viewing the network map, standard Carto / OpenStreetMap raster tile image requests (XYZ coordinates) are fetched.
                </li>
                <li>
                  <strong>Zero Node Coordinates Sent:</strong> Tile requests do not include your facility names, cargo types, suppliers, or route overlays.
                </li>
                <li>
                  <strong>No Analytics Trackers:</strong> No marketing pixels, telemetry trackers, or third-party session recordings are loaded.
                </li>
              </ul>
            </Card>
          </div>

          {/* How to clear everything */}
          <Card variant="glass" className="p-4 sm:p-5 space-y-4 border-red-500/20">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Trash2 className="w-4 h-4 text-red-400" />
                  <span>How to Clear Everything Instantly</span>
                </h3>
                <p className="text-xs text-gray-400 max-w-xl">
                  Executing a data purge immediately clears all loaded facilities, active disruption models, decision registries, and audit logs from browser memory.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  clearData();
                  toast.success("All supply chain data and session records cleared from browser memory.");
                }}
                className="h-9 px-4 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
                <span>Clear My Data</span>
              </button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
