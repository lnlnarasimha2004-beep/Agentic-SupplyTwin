import React from "react";
import { Link } from "react-router-dom";
import { LayoutDashboard, ArrowRight, Activity, TrendingUp, ShieldAlert, Cpu } from "lucide-react";
import { PageHeader, EmptyState, Card, KpiTile } from "../components/ui";
import { useAppContext } from "../context/AppContext";

export default function CommandCenterPage() {
  const { supplyData, networkImpact } = useAppContext();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Command Center"
        subtitle="Autonomous orchestration hub, real-time telemetry, and multi-agent health tracking."
        actions={
          <Link
            to="/app/simulate"
            className="h-10 px-4 rounded-xl bg-brand-blue hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-lg shadow-brand-blue/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <span>Launch Simulation Studio</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        }
      />

      {/* Quick KPI Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiTile
          label="Active Facilities"
          value={supplyData?.locations.length ?? 0}
          delta="Online"
          deltaTone="good"
          icon={<Activity className="w-5 h-5" />}
          accent="blue"
          subtitle="Suppliers, ports, factories, warehouses"
        />
        <KpiTile
          label="Active Routes"
          value={supplyData?.routes.length ?? 0}
          delta="Mapped"
          deltaTone="neutral"
          icon={<TrendingUp className="w-5 h-5" />}
          accent="purple"
          subtitle="Multi-modal logistics pathways"
        />
        <KpiTile
          label="Retail Channels"
          value={supplyData?.locations.filter((l) => l.type.toLowerCase() === "retailer").length ?? 0}
          delta="Monitoring"
          deltaTone="good"
          icon={<Cpu className="w-5 h-5" />}
          accent="green"
          subtitle="Demand fulfillment nodes"
        />
        <KpiTile
          label="Network Impact"
          value={networkImpact ? `${networkImpact.retailersAffected}/${networkImpact.totalRetailers}` : "Idle"}
          delta={networkImpact && networkImpact.retailersAffected > 0 ? "Disrupted" : "Optimal"}
          deltaTone={networkImpact && networkImpact.retailersAffected > 0 ? "bad" : "good"}
          icon={<ShieldAlert className="w-5 h-5" />}
          accent={networkImpact && networkImpact.retailersAffected > 0 ? "red" : "neutral"}
          subtitle="Modelled retailer impact"
        />
      </div>

      <EmptyState
        icon={<LayoutDashboard className="w-8 h-8" />}
        title="Command Center Control Hub"
        message="Centralized live dispatch feeds, agent consensus monitors, and cross-border customs telemetry will live here. Use Simulation Studio for active disruption scenario evaluations."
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

