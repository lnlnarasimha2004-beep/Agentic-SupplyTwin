import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Database,
  MapPin,
  Route as RouteIcon,
  Zap,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import {
  PageHeader,
  KpiTile,
  Card,
  StatusBadge,
  SegmentedControl,
  DataTable,
  type ColumnDef,
} from "../components/ui";
import { useAppContext } from "../context/AppContext";
import type { LocationNode, Route } from "../types/supply";

type ViewTab = "locations" | "routes";

export default function DataHubPage() {
  const { supplyData, dataSource, clearData } = useAppContext();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<ViewTab>("locations");

  const locations = supplyData?.locations ?? [];
  const routes = supplyData?.routes ?? [];

  const locationTypeTone = (type: string) => {
    const t = type.toLowerCase();
    if (t === "supplier") return "accent";
    if (t === "factory") return "info";
    if (t === "port") return "neutral";
    if (t === "warehouse") return "warning";
    if (t === "retailer") return "success";
    return "neutral";
  };

  const routeModeTone = (mode: string) => {
    const m = mode.toLowerCase();
    if (m === "air") return "accent";
    if (m === "sea") return "info";
    if (m === "road") return "warning";
    if (m === "rail") return "success";
    return "neutral";
  };

  // 1. Locations Columns
  const locationColumns = useMemo<ColumnDef<LocationNode>[]>(
    () => [
      {
        key: "id",
        header: "Node ID",
        accessor: (loc) => loc.id,
        sortable: true,
        className: "font-mono font-bold text-brand-blue",
      },
      {
        key: "name",
        header: "Facility Name",
        accessor: (loc) => loc.name,
        sortable: true,
        className: "font-sans font-semibold text-white",
      },
      {
        key: "type",
        header: "Category",
        accessor: (loc) => loc.type,
        sortable: true,
        render: (loc) => (
          <StatusBadge tone={locationTypeTone(loc.type)} size="sm">
            {loc.type}
          </StatusBadge>
        ),
      },
      {
        key: "city",
        header: "City",
        accessor: (loc) => loc.city,
        sortable: true,
        className: "font-sans",
      },
      {
        key: "country",
        header: "Country",
        accessor: (loc) => loc.country,
        sortable: true,
        className: "font-sans text-gray-400",
      },
      {
        key: "capacity_per_week",
        header: "Weekly Capacity",
        accessor: (loc) => loc.capacity_per_week,
        sortable: true,
        align: "right",
        render: (loc) => `${loc.capacity_per_week.toLocaleString()} /wk`,
      },
      {
        key: "reliability",
        header: "Reliability",
        accessor: (loc) => loc.reliability,
        sortable: true,
        align: "right",
        render: (loc) => (
          <span
            className={`font-mono font-bold ${
              loc.reliability >= 0.9
                ? "text-green-400"
                : loc.reliability >= 0.8
                  ? "text-amber-400"
                  : "text-red-400"
            }`}
          >
            {(loc.reliability * 100).toFixed(1)}%
          </span>
        ),
      },
    ],
    [],
  );

  // 2. Routes Columns
  const routeColumns = useMemo<ColumnDef<Route>[]>(
    () => [
      {
        key: "route_id",
        header: "Route ID",
        accessor: (r) => r.route_id,
        sortable: true,
        className: "font-mono font-bold text-brand-blue",
      },
      {
        key: "from_id",
        header: "Origin",
        accessor: (r) => r.from_id,
        sortable: true,
        render: (r) => {
          const loc = locations.find((l) => l.id === r.from_id);
          return (
            <div>
              <span className="font-mono font-bold text-white">{r.from_id}</span>
              {loc && <span className="text-[11px] text-gray-400 block truncate">{loc.name}</span>}
            </div>
          );
        },
      },
      {
        key: "to_id",
        header: "Destination",
        accessor: (r) => r.to_id,
        sortable: true,
        render: (r) => {
          const loc = locations.find((l) => l.id === r.to_id);
          return (
            <div>
              <span className="font-mono font-bold text-white">{r.to_id}</span>
              {loc && <span className="text-[11px] text-gray-400 block truncate">{loc.name}</span>}
            </div>
          );
        },
      },
      {
        key: "mode",
        header: "Mode",
        accessor: (r) => r.mode,
        sortable: true,
        render: (r) => (
          <StatusBadge tone={routeModeTone(r.mode)} size="sm">
            {r.mode}
          </StatusBadge>
        ),
      },
      {
        key: "distance_km",
        header: "Distance",
        accessor: (r) => r.distance_km,
        sortable: true,
        align: "right",
        render: (r) => `${r.distance_km.toLocaleString()} km`,
      },
      {
        key: "cost_usd_per_batch",
        header: "Cost / Batch",
        accessor: (r) => r.cost_usd_per_batch,
        sortable: true,
        align: "right",
        render: (r) => (
          <span className="text-white font-mono font-semibold">
            ${r.cost_usd_per_batch.toLocaleString()}
          </span>
        ),
      },
      {
        key: "transit_days",
        header: "Transit Time",
        accessor: (r) => r.transit_days,
        sortable: true,
        align: "right",
        render: (r) => `${r.transit_days.toFixed(1)}d`,
      },
      {
        key: "risk_score",
        header: "Risk Score",
        accessor: (r) => r.risk_score,
        sortable: true,
        align: "right",
        render: (r) => (
          <span
            className={`font-mono font-bold ${
              r.risk_score <= 0.15
                ? "text-green-400"
                : r.risk_score <= 0.25
                  ? "text-amber-400"
                  : "text-red-400"
            }`}
          >
            {(r.risk_score * 100).toFixed(1)}%
          </span>
        ),
      },
    ],
    [locations],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data Hub"
        subtitle="Inspect network nodes, logistics corridors, and operational baseline parameters."
        actions={
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/setup")}
              className="h-10 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            >
              <span>Change Dataset</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/app/simulate")}
              className="h-10 px-4 rounded-xl bg-brand-blue hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-lg shadow-brand-blue/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            >
              <span>Simulate</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        }
      />

      {/* Dataset Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiTile
          label="Dataset Source"
          value={dataSource === "demo" ? "VoltEdge Demo" : "Custom CSVs"}
          delta="Active"
          deltaTone="good"
          icon={<Database className="w-5 h-5" />}
          accent="blue"
          subtitle="Modelled fictional consumer electronics"
        />
        <KpiTile
          label="Network Facilities"
          value={locations.length}
          delta="Nodes"
          deltaTone="neutral"
          icon={<MapPin className="w-5 h-5" />}
          accent="purple"
          subtitle={`${locations.filter((l) => l.type === "supplier").length} suppliers, ${locations.filter((l) => l.type === "retailer").length} retailers`}
        />
        <KpiTile
          label="Logistics Routes"
          value={routes.length}
          delta="Corridors"
          deltaTone="neutral"
          icon={<RouteIcon className="w-5 h-5" />}
          accent="green"
          subtitle="Sea, road, rail and air lanes"
        />
        <KpiTile
          label="Disruption Scenarios"
          value={supplyData?.disruptionScenarios.length ?? 0}
          delta="Preloaded"
          deltaTone="neutral"
          icon={<Zap className="w-5 h-5" />}
          accent="blue"
          subtitle="Ready for stress simulation"
        />
      </div>

      {/* Segmented View Switcher */}
      <div className="flex items-center justify-between gap-4 pt-2">
        <SegmentedControl<ViewTab>
          value={activeTab}
          onChange={setActiveTab}
          options={[
            {
              id: "locations",
              label: `Network Locations (${locations.length})`,
              icon: <MapPin className="w-4 h-4" />,
            },
            {
              id: "routes",
              label: `Transportation Routes (${routes.length})`,
              icon: <RouteIcon className="w-4 h-4" />,
            },
          ]}
        />
      </div>

      {/* Active Table */}
      {activeTab === "locations" ? (
        <DataTable<LocationNode>
          data={locations}
          columns={locationColumns}
          keyExtractor={(loc) => loc.id}
          searchPlaceholder="Search locations by name, ID, city, or type..."
          initialSortKey="id"
          initialSortDir="asc"
          initialPageSize={10}
          renderMobileCard={(loc) => (
            <Card hoverEffect className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-brand-blue text-sm">{loc.id}</span>
                <StatusBadge tone={locationTypeTone(loc.type)} size="sm">
                  {loc.type}
                </StatusBadge>
              </div>
              <div>
                <p className="font-bold text-white text-sm">{loc.name}</p>
                <p className="text-xs text-gray-400">
                  {loc.city}, {loc.country}
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-white/5 text-xs font-mono">
                <span className="text-gray-400">Cap: {loc.capacity_per_week.toLocaleString()}/wk</span>
                <span
                  className={
                    loc.reliability >= 0.9 ? "text-green-400 font-bold" : "text-amber-400 font-bold"
                  }
                >
                  {(loc.reliability * 100).toFixed(1)}% rel
                </span>
              </div>
            </Card>
          )}
        />
      ) : (
        <DataTable<Route>
          data={routes}
          columns={routeColumns}
          keyExtractor={(r) => r.route_id}
          searchPlaceholder="Search routes by ID, origin, destination, or mode..."
          initialSortKey="route_id"
          initialSortDir="asc"
          initialPageSize={10}
          renderMobileCard={(r) => (
            <Card hoverEffect className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-brand-blue text-sm">{r.route_id}</span>
                <StatusBadge tone={routeModeTone(r.mode)} size="sm">
                  {r.mode}
                </StatusBadge>
              </div>
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <span>{r.from_id}</span>
                <ArrowRight className="w-3.5 h-3.5 text-gray-500" />
                <span>{r.to_id}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/5 text-xs font-mono text-gray-300">
                <div>
                  <span className="text-[10px] text-gray-500 block">COST</span>
                  <span>${r.cost_usd_per_batch.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-500 block">TRANSIT</span>
                  <span>{r.transit_days.toFixed(1)}d</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-500 block">RISK</span>
                  <span className={r.risk_score > 0.2 ? "text-red-400" : "text-green-400"}>
                    {(r.risk_score * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            </Card>
          )}
        />
      )}
    </div>
  );
}

