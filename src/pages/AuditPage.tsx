import React from "react";
import { Link } from "react-router-dom";
import { ShieldAlert, ArrowRight, Download } from "lucide-react";
import { PageHeader, EmptyState, KpiTile } from "../components/ui";
import { useAppContext } from "../context/AppContext";

export default function AuditPage() {
  const { auditLog } = useAppContext();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit & Security"
        subtitle="Tamper-evident activity logs, formula-injection safe CSV exports, and compliance tracking."
        actions={
          <Link
            to="/app/simulate"
            className="h-10 px-4 rounded-xl bg-brand-blue hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-lg shadow-brand-blue/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <span>Inspect Live Simulation Audit</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiTile
          label="Total Logged Events"
          value={auditLog.length}
          delta="In Memory"
          deltaTone="neutral"
          icon={<ShieldAlert className="w-5 h-5" />}
          accent="purple"
          subtitle="Max 500 recorded entries"
        />
        <KpiTile
          label="Security Protocol"
          value="CWE-1236"
          delta="Enforced"
          deltaTone="good"
          icon={<ShieldAlert className="w-5 h-5" />}
          accent="blue"
          subtitle="CSV formula injection safe"
        />
        <KpiTile
          label="Persistence Mode"
          value="Memory Only"
          delta="Zero Disk"
          deltaTone="good"
          icon={<ShieldAlert className="w-5 h-5" />}
          accent="green"
          subtitle="Data never leaves the browser"
        />
      </div>

      <EmptyState
        icon={<ShieldAlert className="w-8 h-8 text-brand-purple" />}
        title="Security & Compliance Dashboard"
        message="A full audit explorer with cryptographic hash verification and compliance event streams will be housed here. Active audit entries can currently be viewed in the Insights panel within Simulation Studio."
        action={
          <Link
            to="/app/simulate"
            className="h-10 px-5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <span>View Audit Log in Simulation Studio</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        }
      />
    </div>
  );
}

