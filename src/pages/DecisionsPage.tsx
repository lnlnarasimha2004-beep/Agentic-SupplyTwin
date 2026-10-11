import React from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { PageHeader, EmptyState } from "../components/ui";

export default function DecisionsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Decisions & Governance"
        subtitle="Audited decision records, approval state transitions, and operational action plans."
        actions={
          <Link
            to="/app/simulate"
            className="h-10 px-4 rounded-xl bg-brand-blue hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-lg shadow-brand-blue/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <span>Review Active Decision</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        }
      />

      <EmptyState
        icon={<CheckCircle2 className="w-8 h-8 text-green-400" />}
        title="Decisions Registry"
        message="Historical decision records (DEC-001...), sign-off logs, reviewer comments, and exportable action plans will live in this centralized registry. Access current decisions inside the Simulation Studio."
        action={
          <Link
            to="/app/simulate"
            className="h-10 px-5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <span>Open Simulation Studio</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        }
      />
    </div>
  );
}

