import React, { useState } from "react";
import { ClipboardList, Download, ChevronDown } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { formatAuditCsv, type AuditEventType } from "../lib/auditLog";
import { toast } from "sonner";

type FilterCategory = "all" | "decisions" | "scenarios" | "reports" | "data";

interface FilterOption {
  id: FilterCategory;
  label: string;
  matches: (type: AuditEventType) => boolean;
}

const FILTER_OPTIONS: FilterOption[] = [
  { id: "all", label: "All", matches: () => true },
  {
    id: "decisions",
    label: "Decisions",
    matches: (t) => t.startsWith("decision_"),
  },
  {
    id: "scenarios",
    label: "Scenarios",
    matches: (t) => t === "scenario_run" || t === "custom_incident_created",
  },
  {
    id: "reports",
    label: "Reports & Plans",
    matches: (t) => t === "report_exported" || t === "action_plan_generated",
  },
  {
    id: "data",
    label: "Data & Admin",
    matches: (t) =>
      t === "dataset_loaded" || t === "dataset_cleared" || t === "history_cleared",
  },
];

const getEventBadge = (type: AuditEventType) => {
  switch (type) {
    case "decision_approved":
      return {
        label: "APPROVED",
        className: "bg-green-500/10 text-green-400 border-green-500/20",
      };
    case "decision_rejected":
      return {
        label: "REJECTED",
        className: "bg-red-500/10 text-red-400 border-red-500/20",
      };
    case "decision_submitted":
      return {
        label: "SUBMITTED",
        className: "bg-amber-500/10 text-amber-400 border-amber-500/20",
      };
    case "scenario_run":
      return {
        label: "RUN",
        className: "bg-brand-blue/10 text-brand-blue border-brand-blue/20",
      };
    case "custom_incident_created":
      return {
        label: "INCIDENT",
        className: "bg-brand-purple/10 text-brand-purple border-brand-purple/20",
      };
    case "action_plan_generated":
      return {
        label: "ACTION PLAN",
        className: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
      };
    case "report_exported":
      return {
        label: "EXPORT",
        className: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
      };
    case "dataset_loaded":
      return {
        label: "DATA LOAD",
        className: "bg-blue-500/10 text-blue-300 border-blue-500/20",
      };
    case "dataset_cleared":
    case "history_cleared":
      return {
        label: "CLEARED",
        className: "bg-white/10 text-gray-300 border-white/20",
      };
    default:
      return {
        label: String(type).toUpperCase(),
        className: "bg-white/10 text-gray-300 border-white/20",
      };
  }
};

export default function AuditLog() {
  const { auditLog } = useAppContext();
  const [isOpen, setIsOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterCategory>("all");

  const currentFilter = FILTER_OPTIONS.find((f) => f.id === activeFilter) ?? FILTER_OPTIONS[0];
  const filteredEntries = auditLog.filter((entry) => currentFilter.matches(entry.eventType));

  const handleDownloadCsv = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!auditLog.length) {
      toast.error("No audit logs available to export.");
      return;
    }

    const csv = formatAuditCsv(auditLog);
    const element = document.createElement("a");
    const file = new Blob([csv], { type: "text/csv;charset=utf-8" });
    element.href = URL.createObjectURL(file);
    element.download = `audit-log-${new Date().getTime()}.csv`;
    document.body.appendChild(element);
    element.click();
    element.remove();
    URL.revokeObjectURL(element.href);
    toast.success("Audit log exported as CSV.");
  };

  return (
    <div className="rounded-2xl border border-white/5 bg-gradient-to-br from-white/[0.03] to-transparent overflow-hidden">
      <div className="p-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 text-left cursor-pointer flex-grow"
          aria-expanded={isOpen}
        >
          <ClipboardList className="w-3.5 h-3.5 text-brand-purple" />
          <h3 className="text-[10px] font-bold text-white uppercase tracking-widest">
            Audit Log
          </h3>
          <span className="px-1.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-gray-400">
            {auditLog.length}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
          />
        </button>

        {auditLog.length > 0 && (
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="text-[10px] text-gray-400 hover:text-brand-blue transition-colors px-2.5 py-1 min-h-[32px] rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center gap-1.5 cursor-pointer"
            title="Download audit trail as CSV (formula-injection safe)"
          >
            <Download className="w-3 h-3" />
            <span>Download CSV</span>
          </button>
        )}
      </div>

      {isOpen && (
        <div className="px-4 pb-4 pt-1 space-y-3 border-t border-white/5">
          {/* Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-1 pt-1">
            {FILTER_OPTIONS.map((f) => {
              const count =
                f.id === "all"
                  ? auditLog.length
                  : auditLog.filter((e) => f.matches(e.eventType)).length;
              const isActive = activeFilter === f.id;

              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActiveFilter(f.id)}
                  className={`px-2 py-1 min-h-[28px] rounded-lg text-[10px] font-bold transition-all shrink-0 flex items-center gap-1 cursor-pointer ${
                    isActive
                      ? "bg-brand-blue/20 text-brand-blue border border-brand-blue/40"
                      : "bg-white/[0.03] text-gray-400 hover:text-gray-200 border border-white/5"
                  }`}
                >
                  <span>{f.label}</span>
                  <span className="text-[9px] opacity-70 font-mono">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Audit Entries List */}
          <div className="space-y-2 max-h-72 overflow-y-auto custom-scrollbar pr-1">
            {filteredEntries.length > 0 ? (
              filteredEntries.map((entry) => {
                const badge = getEventBadge(entry.eventType);
                const timeStr = new Date(entry.timestamp).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                });

                return (
                  <div
                    key={entry.id}
                    className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 hover:border-white/10 transition-colors text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        <span className="text-[10px] font-mono text-gray-500">
                          {entry.id}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-gray-400 shrink-0">
                        {timeStr}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-300 leading-snug break-words">
                      {entry.details}
                    </p>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-gray-500 py-3 text-center">
                {auditLog.length === 0
                  ? "No audit events recorded yet."
                  : "No events match this filter."}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

