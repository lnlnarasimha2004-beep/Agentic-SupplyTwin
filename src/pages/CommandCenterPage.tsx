import React, { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  TrendingUp,
  Cpu,
  ShieldAlert,
  FileCheck2,
  ExternalLink,
  Play,
  RotateCcw,
  Sparkles,
  AlertTriangle,
  X,
  FileText,
  Boxes,
  Truck,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import {
  PageHeader,
  Card,
  KpiTile,
  StatusBadge,
  EmptyState,
  Skeleton,
} from "../components/ui";
import MapView from "../components/MapView";
import ActionPlanView from "../components/ActionPlanView";
import { useAppContext, RunHistoryItem } from "../context/AppContext";
import {
  facilitiesOnline,
  routesAvailable,
  routeAvailabilityPct,
  retailersAtRisk,
  modelledWeeklyExposure,
  networkComposition,
  availabilityStatusTone,
  facilitiesStatusTone,
  retailersRiskStatusTone,
  exposureStatusTone,
  decisionStatusTone,
  deriveAlerts,
} from "../lib/dashboardMetrics";

export default function CommandCenterPage() {
  const navigate = useNavigate();
  const {
    supplyData,
    simulationStatus,
    scenarioId,
    setScenarioId,
    destinationId,
    setDestinationId,
    weights,
    runSimulation,
    decisionResult,
    networkImpact,
    currentDecision,
    runHistory,
    rerunHistoryItem,
    allScenarios,
  } = useAppContext();

  const [guidedBannerDismissed, setGuidedBannerDismissed] = useState(false);
  const [actionPlanOpen, setActionPlanOpen] = useState(false);

  const isRunning = simulationStatus === "running";
  const hasRun = decisionResult !== null;

  // Derived metrics
  const facOnline = useMemo(
    () => facilitiesOnline(supplyData, decisionResult),
    [supplyData, decisionResult],
  );

  const routeAvail = useMemo(
    () => routesAvailable(supplyData, decisionResult),
    [supplyData, decisionResult],
  );

  const routeAvailPct = useMemo(
    () => routeAvailabilityPct(supplyData, decisionResult, networkImpact),
    [supplyData, decisionResult, networkImpact],
  );

  const riskRetailers = useMemo(
    () => retailersAtRisk(networkImpact),
    [networkImpact],
  );

  const weeklyExposure = useMemo(
    () => modelledWeeklyExposure(networkImpact),
    [networkImpact],
  );

  const composition = useMemo(
    () => networkComposition(supplyData),
    [supplyData],
  );

  const alerts = useMemo(
    () => deriveAlerts(decisionResult, networkImpact),
    [decisionResult, networkImpact],
  );

  // Retailer node list for quick run dropdown
  const retailerLocations = useMemo(
    () =>
      (supplyData?.locations ?? []).filter(
        (l) => l.type.trim().toLowerCase() === "retailer",
      ),
    [supplyData],
  );

  // Supplier nodes for reliability ranking
  const supplierLocations = useMemo(
    () =>
      (supplyData?.locations ?? []).filter(
        (l) => l.type.trim().toLowerCase() === "supplier",
      ),
    [supplyData],
  );

  const removedNodeIds = useMemo(
    () =>
      new Set(
        decisionResult?.affectedAssets
          .filter((a) => a.kind === "removed_node")
          .map((a) => a.id) ?? [],
      ),
    [decisionResult],
  );

  // Handlers
  const handleRun = () => {
    runSimulation();
    navigate("/app/simulate");
  };

  const handleAlertClick = (targetId: string) => {
    // If the target is a retailer, update destination
    const isRetailer = retailerLocations.some((r) => r.id === targetId);
    if (isRetailer) {
      setDestinationId(targetId);
    }
    navigate("/app/simulate");
  };

  const handleRerun = (item: RunHistoryItem) => {
    rerunHistoryItem(item);
    navigate("/app/simulate");
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Command Center"
        subtitle="Autonomous orchestration hub, real-time telemetry, and multi-agent network health monitoring."
        actions={
          <div className="flex items-center gap-3">
            <Link
              to="/app/map"
              className="h-10 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            >
              <ExternalLink className="w-4 h-4 text-brand-blue" />
              <span>Full Network Map</span>
            </Link>
            <button
              onClick={handleRun}
              disabled={isRunning || !supplyData}
              className="h-10 px-4 rounded-xl bg-brand-blue hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-lg shadow-brand-blue/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            >
              {isRunning ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
              <span>{isRunning ? "Simulating..." : "Run Simulation"}</span>
            </button>
          </div>
        }
      />

      {/* Dismissible Guided Banner for First Visits or Onboarding */}
      {!guidedBannerDismissed && !hasRun && (
        <div className="relative rounded-2xl bg-gradient-to-r from-brand-blue/15 via-brand-purple/10 to-transparent border border-brand-blue/30 p-5 sm:p-6 backdrop-blur-xl transition-all">
          <button
            onClick={() => setGuidedBannerDismissed(true)}
            aria-label="Dismiss guided banner"
            className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-brand-blue/20 border border-brand-blue/40 flex items-center justify-center text-brand-blue shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-3 max-w-3xl">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  Welcome to Agentic SupplyTwin
                  <span className="text-xs px-2 py-0.5 rounded-full bg-brand-blue/20 text-brand-blue font-semibold border border-brand-blue/30">
                    Quick Start
                  </span>
                </h3>
                <p className="text-xs sm:text-sm text-gray-300 mt-1 leading-relaxed">
                  Evaluate supply chain vulnerability and orchestrate multi-agent autonomous rerouting across three simple steps:
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-brand-blue/30 text-brand-blue font-bold text-xs flex items-center justify-center shrink-0">
                    1
                  </span>
                  <div>
                    <h4 className="text-xs font-bold text-white">Select Scenario</h4>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Choose a disruption or test target retailer below.
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-brand-purple/30 text-brand-purple font-bold text-xs flex items-center justify-center shrink-0">
                    2
                  </span>
                  <div>
                    <h4 className="text-xs font-bold text-white">Run Multi-Agent Twin</h4>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Evaluate cost, transit days, risk, and supplier capacity.
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-green-500/30 text-green-400 font-bold text-xs flex items-center justify-center shrink-0">
                    3
                  </span>
                  <div>
                    <h4 className="text-xs font-bold text-white">Govern Decisions</h4>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Audit trade-offs, log approvals, and print action plans.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-1 flex items-center gap-3">
                <button
                  onClick={handleRun}
                  disabled={isRunning}
                  className="px-4 py-2 rounded-xl bg-brand-blue hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Run Baseline Simulation Now</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* KPI Strip (5 Tiles) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {isRunning ? (
          <>
            <Skeleton className="h-32 rounded-2xl" />
            <Skeleton className="h-32 rounded-2xl" />
            <Skeleton className="h-32 rounded-2xl" />
            <Skeleton className="h-32 rounded-2xl" />
            <Skeleton className="h-32 rounded-2xl" />
          </>
        ) : (
          <>
            <KpiTile
              label="Facilities Online"
              value={`${facOnline.online} / ${facOnline.total}`}
              delta={
                hasRun
                  ? `${((facOnline.online / Math.max(1, facOnline.total)) * 100).toFixed(0)}% available`
                  : "No simulation yet"
              }
              deltaTone={
                hasRun
                  ? facilitiesStatusTone(facOnline.online, facOnline.total, true) === "success"
                    ? "good"
                    : facilitiesStatusTone(facOnline.online, facOnline.total, true) === "danger"
                      ? "bad"
                      : "neutral"
                  : "neutral"
              }
              accent={
                !hasRun
                  ? "neutral"
                  : facOnline.online === facOnline.total
                    ? "green"
                    : "red"
              }
              icon={<Activity className="w-5 h-5" />}
              subtitle="Physical network nodes operational"
            />

            <KpiTile
              label="Route Availability"
              value={`${routeAvailPct.toFixed(1)}%`}
              delta={
                hasRun
                  ? routeAvailPct >= 95
                    ? "Optimal"
                    : routeAvailPct >= 80
                      ? "Degraded"
                      : "Critical"
                  : "No simulation yet"
              }
              deltaTone={
                hasRun
                  ? availabilityStatusTone(routeAvailPct) === "success"
                    ? "good"
                    : availabilityStatusTone(routeAvailPct) === "danger"
                      ? "bad"
                      : "neutral"
                  : "neutral"
              }
              accent={
                !hasRun
                  ? "neutral"
                  : routeAvailPct >= 95
                    ? "green"
                    : routeAvailPct >= 80
                      ? "purple"
                      : "red"
              }
              icon={<TrendingUp className="w-5 h-5" />}
              subtitle={`${routeAvail.available} / ${routeAvail.total} transit corridors`}
            />

            <KpiTile
              label="Retailers At Risk"
              value={
                riskRetailers
                  ? `${riskRetailers.affected} / ${riskRetailers.total}`
                  : `${supplyData?.locations.filter((l) => l.type.toLowerCase() === "retailer").length ?? 0} Monitored`
              }
              delta={
                riskRetailers
                  ? riskRetailers.affected === 0
                    ? "All safe"
                    : `${riskRetailers.affected} affected`
                  : "No simulation yet"
              }
              deltaTone={
                riskRetailers
                  ? riskRetailers.affected === 0
                    ? "good"
                    : "bad"
                  : "neutral"
              }
              accent={
                !riskRetailers
                  ? "neutral"
                  : riskRetailers.affected === 0
                    ? "green"
                    : "red"
              }
              icon={<Cpu className="w-5 h-5" />}
              subtitle="Demand channels under stress"
            />

            <KpiTile
              label="Weekly Exposure"
              value={
                weeklyExposure !== null
                  ? weeklyExposure > 0
                    ? `+$${weeklyExposure.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
                    : "$0"
                  : "$0"
              }
              delta={weeklyExposure !== null ? "Modelled impact" : "No simulation yet"}
              deltaTone={
                weeklyExposure !== null
                  ? weeklyExposure > 0
                    ? "bad"
                    : "good"
                  : "neutral"
              }
              accent={
                weeklyExposure === null
                  ? "neutral"
                  : weeklyExposure > 0
                    ? "red"
                    : "green"
              }
              icon={<ShieldAlert className="w-5 h-5" />}
              subtitle="Modelled impact (reachable stores)"
            />

            <KpiTile
              label="Latest Decision"
              value={currentDecision ? currentDecision.status : (hasRun ? "Draft" : "None")}
              delta={currentDecision ? currentDecision.id : "No decision yet"}
              deltaTone={
                currentDecision?.status === "Approved"
                  ? "good"
                  : currentDecision?.status === "Rejected"
                    ? "bad"
                    : "neutral"
              }
              accent={
                !currentDecision
                  ? "neutral"
                  : currentDecision.status === "Approved"
                    ? "green"
                    : currentDecision.status === "Rejected"
                      ? "red"
                      : "purple"
              }
              icon={<FileCheck2 className="w-5 h-5" />}
              subtitle={currentDecision ? currentDecision.scenarioName : "Governance status"}
            />
          </>
        )}
      </div>

      {/* Main Grid: Network Overview (~8 cols) + Alerts Card (~4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Network Overview Card (8 cols) */}
        <div className="lg:col-span-8 flex flex-col">
          <Card className="p-5 flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span>Geospatial Network Overview</span>
                  {hasRun && (
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-brand-blue/20 text-brand-blue border border-brand-blue/30">
                      Live Twin
                    </span>
                  )}
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Compact read-only preview of facilities and active routing topology.
                </p>
              </div>

              <Link
                to="/app/map"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:text-blue-400 transition-colors group"
              >
                <span>Open full map</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            {/* Map Preview Container */}
            <div className="rounded-xl overflow-hidden border border-white/10 relative">
              {isRunning ? (
                <div className="h-[280px] lg:h-[420px] flex items-center justify-center bg-white/5">
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-3 border-brand-blue border-t-transparent rounded-full animate-spin" />
                    <p className="text-xs text-gray-400 font-medium">Re-computing spatial topology...</p>
                  </div>
                </div>
              ) : (
                <MapView
                  compact={true}
                  readOnly={true}
                  className="h-[280px] lg:h-[420px] w-full"
                />
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-400">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
                  <span>Suppliers ({composition.nodesByType["supplier"] ?? 0})</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-500" />
                  <span>Ports ({composition.nodesByType["port"] ?? 0})</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                  <span>Factories ({composition.nodesByType["factory"] ?? 0})</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                  <span>Warehouses ({composition.nodesByType["warehouse"] ?? 0})</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                  <span>Retailers ({composition.nodesByType["retailer"] ?? 0})</span>
                </span>
              </div>
              <span className="text-[11px] text-gray-500">
                {composition.totalNodes} facilities / {composition.totalRoutes} corridors mapped
              </span>
            </div>
          </Card>
        </div>

        {/* Alerts Card (4 cols) */}
        <div className="lg:col-span-4 flex flex-col">
          <Card className="p-5 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  <h3 className="text-base font-bold text-white">Active Alerts</h3>
                </div>
                {alerts.length > 0 && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                    {alerts.length} Detected
                  </span>
                )}
              </div>

              {isRunning ? (
                <div className="space-y-3">
                  <Skeleton className="h-16 rounded-xl" />
                  <Skeleton className="h-16 rounded-xl" />
                  <Skeleton className="h-16 rounded-xl" />
                </div>
              ) : alerts.length === 0 ? (
                <div className="py-12">
                  <EmptyState
                    icon={<ShieldCheck className="w-8 h-8 text-green-400" />}
                    title="No active disruptions detected"
                    message="Network operating at baseline. All transit corridors and facility hubs are healthy."
                    action={
                      <button
                        onClick={handleRun}
                        className="px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-gray-200 transition-colors cursor-pointer"
                      >
                        Simulate Stress Scenario
                      </button>
                    }
                  />
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {alerts.slice(0, 8).map((alert) => (
                    <button
                      key={alert.id}
                      onClick={() => handleAlertClick(alert.targetId)}
                      className="w-full text-left p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 transition-all cursor-pointer group flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white group-hover:text-brand-blue transition-colors truncate">
                          {alert.title}
                        </span>
                        <StatusBadge
                          tone={
                            alert.severity === "critical"
                              ? "danger"
                              : alert.severity === "warning"
                                ? "warning"
                                : "neutral"
                          }
                          size="sm"
                        >
                          {alert.severity}
                        </StatusBadge>
                      </div>
                      <p className="text-[11px] text-gray-400 leading-snug line-clamp-2">
                        {alert.description}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {alerts.length > 0 && (
              <div className="mt-4 pt-3 border-t border-white/10">
                <Link
                  to="/app/simulate"
                  className="w-full py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-center text-xs font-bold text-gray-300 hover:text-white flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>Investigate in Simulation Studio</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Row 2: Quick Run Card, Latest Decision Card, Recent Runs Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Quick Run Card */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Play className="w-4 h-4 text-brand-blue" />
                <span>Quick Scenario Run</span>
              </h3>
              <span className="text-[11px] text-gray-400 font-mono">
                {allScenarios.length} Scenarios
              </span>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                  Disruption Scenario
                </label>
                <select
                  value={scenarioId}
                  onChange={(e) => setScenarioId(e.target.value)}
                  disabled={isRunning}
                  className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-brand-blue cursor-pointer"
                >
                  <option value="none" className="bg-gray-900 text-white">
                    No disruption (Baseline)
                  </option>
                  {allScenarios.map((sc) => (
                    <option key={sc.scenario_id} value={sc.scenario_id} className="bg-gray-900 text-white">
                      {sc.name}{sc.scenario_id ? ` (${sc.scenario_id})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                  Target Destination
                </label>
                <select
                  value={destinationId}
                  onChange={(e) => setDestinationId(e.target.value)}
                  disabled={isRunning}
                  className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-brand-blue cursor-pointer"
                >
                  {retailerLocations.map((ret) => (
                    <option key={ret.id} value={ret.id} className="bg-gray-900 text-white">
                      {ret.name} ({ret.id}) - {ret.city}, {ret.country}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                  Decision Weights
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2 rounded-lg bg-white/5 border border-white/10 text-center">
                    <span className="text-[10px] text-gray-400 block">Cost</span>
                    <span className="text-xs font-bold text-brand-blue font-mono">
                      {(weights.cost * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-white/5 border border-white/10 text-center">
                    <span className="text-[10px] text-gray-400 block">Transit</span>
                    <span className="text-xs font-bold text-brand-purple font-mono">
                      {(weights.time * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-white/5 border border-white/10 text-center">
                    <span className="text-[10px] text-gray-400 block">Risk</span>
                    <span className="text-xs font-bold text-amber-400 font-mono">
                      {(weights.risk * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-white/10">
            <button
              onClick={handleRun}
              disabled={isRunning || !supplyData}
              className="w-full py-2.5 px-4 rounded-xl bg-brand-blue hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md shadow-brand-blue/20 cursor-pointer"
            >
              {isRunning ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
              <span>{isRunning ? "Simulating Network..." : "Simulate Scenario"}</span>
            </button>
          </div>
        </Card>

        {/* Latest Decision Card */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-brand-purple" />
                <span>Governance Record</span>
              </h3>
              {currentDecision && (
                <StatusBadge
                  tone={decisionStatusTone(currentDecision.status)}
                  size="sm"
                >
                  {currentDecision.status}
                </StatusBadge>
              )}
            </div>

            {currentDecision ? (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white font-mono">
                      {currentDecision.id}
                    </span>
                    <span className="text-[11px] text-gray-400 font-mono">
                      {new Date(currentDecision.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-xs text-gray-300 font-medium">
                    {currentDecision.scenarioName}
                  </p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Target: {currentDecision.destinationName}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                    <span className="text-[10px] text-gray-400 block uppercase font-bold tracking-wider">
                      Cost Delta
                    </span>
                    <span
                      className={`text-xs font-bold font-mono mt-0.5 block ${
                        currentDecision.deltas.cost > 0 ? "text-red-400" : "text-green-400"
                      }`}
                    >
                      {currentDecision.deltas.cost > 0
                        ? `+$${currentDecision.deltas.cost.toFixed(0)}`
                        : `$${currentDecision.deltas.cost.toFixed(0)}`}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                    <span className="text-[10px] text-gray-400 block uppercase font-bold tracking-wider">
                      Transit Delta
                    </span>
                    <span
                      className={`text-xs font-bold font-mono mt-0.5 block ${
                        currentDecision.deltas.days > 0 ? "text-amber-400" : "text-green-400"
                      }`}
                    >
                      {currentDecision.deltas.days > 0
                        ? `+${currentDecision.deltas.days.toFixed(1)}d`
                        : `${currentDecision.deltas.days.toFixed(1)}d`}
                    </span>
                  </div>
                </div>

                {currentDecision.reviewer && (
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs">
                    <span className="text-[10px] text-gray-400 block">
                      Reviewed by {currentDecision.reviewer}
                    </span>
                    {currentDecision.comment && (
                      <p className="text-[11px] text-gray-300 italic mt-0.5">
                        "{currentDecision.comment}"
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="py-6">
                <EmptyState
                  icon={<FileText className="w-7 h-7 text-gray-400" />}
                  title="No decision records"
                  message="Run a disruption simulation to generate a formalized decision governance audit record."
                />
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-white/10 flex items-center gap-2">
            <Link
              to="/app/decisions"
              className="flex-1 py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-center text-xs font-bold text-gray-200 hover:text-white transition-colors"
            >
              Review in Decisions
            </Link>
            <button
              onClick={() => setActionPlanOpen(true)}
              disabled={!currentDecision}
              className="flex-1 py-2 px-3 rounded-xl bg-brand-purple/20 hover:bg-brand-purple/30 border border-brand-purple/30 disabled:opacity-40 text-center text-xs font-bold text-brand-purple hover:text-white transition-colors cursor-pointer"
            >
              Action Plan
            </button>
          </div>
        </Card>

        {/* Recent Runs Card */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-gray-400" />
                <span>Recent Simulation Runs</span>
              </h3>
              <span className="text-[11px] text-gray-400 font-mono">
                {runHistory.length} Total
              </span>
            </div>

            {runHistory.length === 0 ? (
              <div className="py-6">
                <EmptyState
                  icon={<RotateCcw className="w-7 h-7 text-gray-400" />}
                  title="No runs logged"
                  message="Simulations run during this browser session appear here for rapid re-evaluation."
                />
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                {runHistory.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 transition-all flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white truncate">
                          {item.scenarioName}
                        </span>
                        <StatusBadge
                          tone={decisionStatusTone(item.decisionStatus)}
                          size="sm"
                        >
                          {item.decisionStatus}
                        </StatusBadge>
                      </div>
                      <p className="text-[11px] text-gray-400 truncate mt-0.5">
                        &rarr; {item.destinationName} ({item.weightsSummary})
                      </p>
                    </div>

                    <button
                      onClick={() => handleRerun(item)}
                      disabled={isRunning}
                      className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-gray-200 text-[11px] font-bold shrink-0 transition-colors cursor-pointer"
                    >
                      Re-run
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-white/10">
            <Link
              to="/app/audit"
              className="w-full py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-center text-xs font-bold text-gray-300 hover:text-white flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>View Full Audit Trail</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </Card>
      </div>

      {/* Row 3: Network Composition & Supplier Reliability */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Network Composition Card */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Boxes className="w-4 h-4 text-brand-blue" />
              <h3 className="text-sm font-bold text-white">Network Composition</h3>
            </div>
            <span className="text-xs text-gray-400">
              {composition.totalNodes} Nodes / {composition.totalRoutes} Corridors
            </span>
          </div>

          <div className="space-y-4">
            {/* Facilities breakdown */}
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block mb-2">
                Facility Nodes by Type
              </span>
              <div className="space-y-2">
                {[
                  { key: "supplier", label: "Suppliers", color: "bg-green-500", barColor: "#22c55e" },
                  { key: "port", label: "Ports", color: "bg-teal-500", barColor: "#14b8a6" },
                  { key: "factory", label: "Factories", color: "bg-sky-500", barColor: "#0ea5e9" },
                  { key: "warehouse", label: "Warehouses", color: "bg-purple-500", barColor: "#a855f7" },
                  { key: "retailer", label: "Retailers", color: "bg-orange-500", barColor: "#f97316" },
                ].map((item) => {
                  const count = composition.nodesByType[item.key] ?? 0;
                  const pctVal = composition.totalNodes > 0 ? (count / composition.totalNodes) * 100 : 0;
                  return (
                    <div key={item.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 text-gray-300">
                          <span className={`w-2 h-2 rounded-full ${item.color}`} />
                          <span>{item.label}</span>
                        </span>
                        <span className="font-mono text-gray-400">
                          {count} ({pctVal.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pctVal}%`,
                            backgroundColor: item.barColor,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Routes breakdown */}
            <div className="pt-3 border-t border-white/10">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block mb-2">
                Logistics Routes by Transport Mode
              </span>
              <div className="space-y-2">
                {[
                  { key: "sea", label: "Maritime Shipping", color: "bg-sky-500", barColor: "#0284c7" },
                  { key: "air", label: "Air Cargo", color: "bg-amber-500", barColor: "#f59e0b" },
                  { key: "road", label: "Road Freight", color: "bg-emerald-500", barColor: "#10b981" },
                  { key: "rail", label: "Intermodal Rail", color: "bg-indigo-500", barColor: "#6366f1" },
                ].map((item) => {
                  const count = composition.routesByMode[item.key] ?? 0;
                  const pctVal = composition.totalRoutes > 0 ? (count / composition.totalRoutes) * 100 : 0;
                  return (
                    <div key={item.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 text-gray-300">
                          <span className={`w-2 h-2 rounded-full ${item.color}`} />
                          <span>{item.label}</span>
                        </span>
                        <span className="font-mono text-gray-400">
                          {count} ({pctVal.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pctVal}%`,
                            backgroundColor: item.barColor,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>

        {/* Supplier Reliability Card */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-green-400" />
              <h3 className="text-sm font-bold text-white">Supplier Health & Reliability</h3>
            </div>
            <span className="text-xs text-gray-400">
              {supplierLocations.length} Upstream Partners
            </span>
          </div>

          <div className="space-y-3">
            {supplierLocations.map((sup) => {
              const isOffline = removedNodeIds.has(sup.id);
              const reliability = sup.reliability;
              const relPct = (reliability * 100).toFixed(0);

              return (
                <div
                  key={sup.id}
                  className={`p-3 rounded-xl border transition-all ${
                    isOffline
                      ? "bg-red-500/10 border-red-500/30"
                      : "bg-white/5 border-white/10 hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-bold text-xs text-white truncate">
                        {sup.name}
                      </span>
                      <span className="text-[10px] text-gray-400 font-mono">
                        ({sup.id})
                      </span>
                    </div>

                    {isOffline ? (
                      <StatusBadge tone="danger" size="sm">
                        Offline
                      </StatusBadge>
                    ) : (
                      <span className="text-xs font-mono font-bold text-green-400">
                        {relPct}%
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isOffline
                            ? "bg-red-500 w-full"
                            : reliability >= 0.9
                              ? "bg-green-500"
                              : reliability >= 0.8
                                ? "bg-amber-500"
                                : "bg-red-500"
                        }`}
                        style={{ width: isOffline ? "100%" : `${relPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-gray-400">
                      <span>{sup.city}, {sup.country}</span>
                      <span>Cap: {sup.capacity_per_week?.toLocaleString() ?? 0} units/wk</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Action Plan Modal */}
      <ActionPlanView
        isOpen={actionPlanOpen}
        onClose={() => setActionPlanOpen(false)}
      />
    </div>
  );
}
