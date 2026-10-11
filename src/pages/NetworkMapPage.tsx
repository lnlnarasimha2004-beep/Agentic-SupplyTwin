import React from "react";
import { Link } from "react-router-dom";
import { Globe, ArrowRight } from "lucide-react";
import { PageHeader, EmptyState } from "../components/ui";

export default function NetworkMapPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Network Map"
        subtitle="Full-viewport geospatial supply chain digital twin and graph topology."
        actions={
          <Link
            to="/app/simulate"
            className="h-10 px-4 rounded-xl bg-brand-blue hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-lg shadow-brand-blue/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <span>View Map in Simulation Studio</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        }
      />

      <EmptyState
        icon={<Globe className="w-8 h-8" />}
        title="Geospatial Map Workspace"
        message="A dedicated full-screen GIS viewport with live vessel tracking, weather radar layers, and port congestion heatmaps will be hosted here. For interactive routing, visit Simulation Studio."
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

