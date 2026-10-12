import React, { useState, useMemo } from "react";
import {
  CloudLightning,
  Globe,
  Ship,
  Users,
  TrendingUp,
  ShieldAlert,
  Ban,
  PlusCircle,
  AlertTriangle,
  ShieldCheck,
  Play,
  RotateCcw,
  Search,
  Store,
  Layers,
  Sparkles,
  Info,
  Sliders,
  Check,
  Plus,
} from "lucide-react";
import { useAppContext } from "../../context/AppContext";
import { Card, StatusBadge } from "../ui";
import IncidentBuilder from "../IncidentBuilder";
import type { DisruptionScenario, LocationNode } from "../../types/supply";
import type { DecisionWeights } from "../../engine";

const typeOf = (type: string) => type.trim().toLowerCase();

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  weather: CloudLightning,
  geopolitical: Globe,
  port_congestion: Ship,
  labor_strike: Users,
  cost_increase: TrendingUp,
  cyber_attack: ShieldAlert,
  route_block: Ban,
  custom: PlusCircle,
  ad_hoc: AlertTriangle,
  none: ShieldCheck,
};

const CATEGORY_NAMES: Record<string, string> = {
  all: "All Disruptions",
  weather: "Weather",
  geopolitical: "Geopolitical",
  port_congestion: "Port Congestion",
  labor_strike: "Labor Strike",
  cost_increase: "Cost Surge",
  cyber_attack: "Cyber Attack",
  route_block: "Route Blocked",
  custom: "Custom Incidents",
};

interface ConfigureStageProps {
  onRunSimulation: () => void;
  onViewLastResults?: () => void;
  hasPreviousResults?: boolean;
}

export default function ConfigureStage({
  onRunSimulation,
  onViewLastResults,
  hasPreviousResults = false,
}: ConfigureStageProps) {
  const {
    supplyData,
    destinationId,
    setDestinationId,
    scenarioId,
    setScenarioId,
    weights,
    setWeights,
    resetWeights,
    allScenarios,
  } = useAppContext();

  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [retailerSearch, setRetailerSearch] = useState<string>("");
  const [isIncidentBuilderOpen, setIsIncidentBuilderOpen] = useState(false);

  // Available Retailers
  const retailers = useMemo(() => {
    return (
      supplyData?.locations.filter((location) => typeOf(location.type) === "retailer") ?? []
    );
  }, [supplyData]);

  // Filtered Retailers
  const filteredRetailers = useMemo(() => {
    if (!retailerSearch.trim()) return retailers;
    const q = retailerSearch.toLowerCase().trim();
    return retailers.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        (r.city && r.city.toLowerCase().includes(q)) ||
        (r.country && r.country.toLowerCase().includes(q)),
    );
  }, [retailers, retailerSearch]);

  // Scenario Cards including "No disruption"
  const baselineScenario: DisruptionScenario = useMemo(
    () => ({
      scenario_id: "none",
      name: "No disruption",
      category: "none",
      target_kind: "node",
      target: "",
      effect: "normal",
      cost_multiplier: 1,
      added_days: 0,
      description: "Standard operating network with no active bottlenecks or delays.",
    }),
    [],
  );

  const scenarioList = useMemo(() => {
    return [baselineScenario, ...allScenarios];
  }, [baselineScenario, allScenarios]);

  // Categories list based on available scenarios
  const availableCategories = useMemo(() => {
    const cats = new Set<string>(["all"]);
    allScenarios.forEach((s) => {
      if (s.category) cats.add(s.category);
    });
    return Array.from(cats);
  }, [allScenarios]);

  // Filtered Scenarios
  const displayedScenarios = useMemo(() => {
    if (categoryFilter === "all") return scenarioList;
    return scenarioList.filter((s) => s.category === categoryFilter);
  }, [scenarioList, categoryFilter]);

  // Currently Selected Scenario Object
  const currentScenario = useMemo(() => {
    if (scenarioId === "none") return baselineScenario;
    return allScenarios.find((s) => s.scenario_id === scenarioId) ?? baselineScenario;
  }, [scenarioId, allScenarios, baselineScenario]);

  // Resolve target nodes/routes to human-readable names
  const resolvedTarget = useMemo(() => {
    if (!currentScenario || currentScenario.scenario_id === "none") {
      return "All network facilities and corridors active";
    }
    const locMap = new Map<string, LocationNode>(
      (supplyData?.locations ?? []).map((l) => [l.id, l]),
    );

    if (currentScenario.target_kind === "node") {
      const ids = currentScenario.target.split(";").map((id) => id.trim());
      const names = ids.map((id) => {
        const l = locMap.get(id);
        return l ? `${l.name} (${l.id})` : id;
      });
      return names.join(", ");
    }

    if (currentScenario.target_kind === "edge") {
      const parts = currentScenario.target.split(">");
      if (parts.length === 2) {
        const fromId = parts[0].trim();
        const toId = parts[1].trim();
        const fromNode = locMap.get(fromId);
        const toNode = locMap.get(toId);
        return `${fromNode?.name ?? fromId} → ${toNode?.name ?? toId}`;
      }
      return currentScenario.target;
    }

    if (currentScenario.target_kind === "mode") {
      return `All ${currentScenario.target.toUpperCase()} transit lanes`;
    }

    return currentScenario.target;
  }, [currentScenario, supplyData]);

  // Compute "What this will affect" strictly from dataset
  const impactSummary = useMemo(() => {
    if (!supplyData || !currentScenario || currentScenario.scenario_id === "none") {
      return "No network assets affected (100% baseline operational status)";
    }

    const { target_kind, target, effect } = currentScenario;
    const routes = supplyData.routes;

    if (target_kind === "node") {
      const targetIds = new Set(target.split(";").map((id) => id.trim()));
      const affectedRoutes = routes.filter(
        (r) => targetIds.has(r.from_id) || targetIds.has(r.to_id),
      );
      return `${targetIds.size} facility node${
        targetIds.size > 1 ? "s" : ""
      } offline, ${affectedRoutes.length} connected route${
        affectedRoutes.length === 1 ? "" : "s"
      } severed`;
    }

    if (target_kind === "edge") {
      const matchingRoutes = routes.filter(
        (r) =>
          `${r.from_id}>${r.to_id}` === target ||
          r.route_id === target ||
          (r.from_id === target.split(">")[0]?.trim() &&
            r.to_id === target.split(">")[1]?.trim()),
      );
      const actionLabel = effect === "degrade" ? "degraded" : "blocked";
      return `${matchingRoutes.length || 1} route leg ${actionLabel}, 2 endpoint facilities impacted`;
    }

    if (target_kind === "mode") {
      const modeKey = target.toLowerCase();
      const matchingRoutes = routes.filter((r) => r.mode.toLowerCase() === modeKey);
      const endpoints = new Set<string>();
      matchingRoutes.forEach((r) => {
        endpoints.add(r.from_id);
        endpoints.add(r.to_id);
      });
      return `${matchingRoutes.length} ${target.toUpperCase()} transit route${
        matchingRoutes.length === 1 ? "" : "s"
      } degraded, ${endpoints.size} network nodes impacted`;
    }

    return "Target asset evaluated";
  }, [supplyData, currentScenario]);

  // Weight Slider Normalisation Helper
  const handleWeightChange = (key: keyof DecisionWeights, valPct: number) => {
    const nextVal = Math.max(0, Math.min(1, valPct / 100));
    const otherKeys = (Object.keys(weights) as (keyof DecisionWeights)[]).filter(
      (k) => k !== key,
    );
    const otherSum = otherKeys.reduce((sum, k) => sum + weights[k], 0);
    const remaining = 1 - nextVal;

    const nextWeights = { ...weights, [key]: nextVal };
    for (const ok of otherKeys) {
      nextWeights[ok] =
        otherSum > 0 ? (weights[ok] / otherSum) * remaining : remaining / otherKeys.length;
    }
    setWeights(nextWeights);
  };

  // Preset Handlers
  const applyPreset = (preset: "balanced" | "cost" | "speed" | "resilience") => {
    switch (preset) {
      case "balanced":
        setWeights({ cost: 0.35, time: 0.25, risk: 0.25, reliability: 0.15 });
        break;
      case "cost":
        setWeights({ cost: 0.6, time: 0.15, risk: 0.15, reliability: 0.1 });
        break;
      case "speed":
        setWeights({ cost: 0.15, time: 0.6, risk: 0.15, reliability: 0.1 });
        break;
      case "resilience":
        setWeights({ cost: 0.1, time: 0.1, risk: 0.4, reliability: 0.4 });
        break;
    }
  };

  const isRunDisabled = !supplyData || !destinationId;

  return (
    <div className="space-y-6 pb-24 sm:pb-8">
      {/* Configure Header Banner & Quick Link */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-2xl glass border border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-blue/15 border border-brand-blue/30 flex items-center justify-center text-brand-blue shrink-0">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">Stage 1: Simulation Configuration</h2>
            <p className="text-xs text-gray-400">
              Select an operational disruption scenario, target retailer, and agent balancing weights.
            </p>
          </div>
        </div>

        {hasPreviousResults && onViewLastResults && (
          <button
            type="button"
            onClick={onViewLastResults}
            className="h-10 min-h-[40px] px-4 rounded-xl border border-brand-blue/30 bg-brand-blue/10 hover:bg-brand-blue/20 text-brand-blue text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            <span>View last results</span>
          </button>
        )}
      </div>

      {/* 12-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Scenario Picker & Selected Scenario Details (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Scenario Picker Card */}
          <Card className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300">
                  1. Disruption Scenario
                </h3>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Choose a systemic event or create an incident
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsIncidentBuilderOpen(true)}
                className="h-9 min-h-[36px] px-3 rounded-xl border border-brand-purple/30 bg-brand-purple/10 hover:bg-brand-purple/20 text-brand-purple text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Report new disruption</span>
              </button>
            </div>

            {/* Category Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-4 custom-scrollbar">
              {availableCategories.map((cat) => {
                const isSelected = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                      isSelected
                        ? "bg-brand-blue text-white border-brand-blue shadow-sm shadow-brand-blue/20"
                        : "bg-white/[0.03] text-gray-400 hover:text-white border-white/5 hover:border-white/10"
                    }`}
                  >
                    {CATEGORY_NAMES[cat] ?? cat}
                  </button>
                );
              })}
            </div>

            {/* Scenario Grid */}
            <div
              role="radiogroup"
              aria-label="Disruption Scenarios"
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {displayedScenarios.map((sc) => {
                const isSelected = scenarioId === sc.scenario_id;
                const IconComponent = CATEGORY_ICONS[sc.category ?? "weather"] ?? AlertTriangle;
                const isBaseline = sc.scenario_id === "none";
                const effectTone =
                  isBaseline
                    ? "neutral"
                    : sc.effect === "degrade"
                    ? "warning"
                    : "danger";

                return (
                  <div
                    key={sc.scenario_id}
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setScenarioId(sc.scenario_id)}
                    onKeyDown={(e) => {
                      if (e.key === " " || e.key === "Enter") {
                        e.preventDefault();
                        setScenarioId(sc.scenario_id);
                      }
                    }}
                    className={`relative p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue ${
                      isSelected
                        ? "bg-brand-blue/10 border-brand-blue/60 shadow-lg shadow-brand-blue/10 ring-1 ring-brand-blue/40"
                        : "bg-white/[0.02] border-white/10 hover:border-white/20 hover:bg-white/[0.04]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                            isSelected
                              ? "bg-brand-blue/20 border-brand-blue/40 text-brand-blue"
                              : "bg-white/5 border-white/10 text-gray-400"
                          }`}
                        >
                          <IconComponent className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate max-w-[150px]">
                            {sc.name}
                          </p>
                          <span className="text-[10px] font-mono text-gray-400">
                            {sc.scenario_id}
                          </span>
                        </div>
                      </div>

                      <StatusBadge tone={effectTone} size="sm">
                        {isBaseline ? "Normal" : sc.effect}
                      </StatusBadge>
                    </div>

                    <p className="text-[11px] text-gray-400 line-clamp-2 leading-relaxed">
                      {sc.description}
                    </p>
                  </div>
                );
              })}

              {/* Add Custom Disruption Card CTA */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setIsIncidentBuilderOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Enter") {
                    e.preventDefault();
                    setIsIncidentBuilderOpen(true);
                  }
                }}
                className="p-3.5 rounded-xl border border-dashed border-white/15 hover:border-brand-purple/50 bg-white/[0.01] hover:bg-brand-purple/5 transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-2 min-h-[96px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple"
              >
                <div className="w-7 h-7 rounded-lg bg-brand-purple/15 border border-brand-purple/30 flex items-center justify-center text-brand-purple">
                  <PlusCircle className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-200">Custom Incident</p>
                  <p className="text-[10px] text-gray-400">Report ad-hoc outage</p>
                </div>
              </div>
            </div>
          </Card>

          {/* Selected Scenario Detail Card */}
          <Card className="p-4 sm:p-5 border-brand-blue/20 bg-gradient-to-br from-brand-blue/[0.03] to-transparent">
            <div className="flex items-center gap-2 mb-3">
              <Info className="w-4 h-4 text-brand-blue" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-brand-blue">
                Active Scenario Impact Analysis
              </h3>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <p className="text-[11px] text-gray-400 font-medium">Scenario</p>
                <p className="font-bold text-white text-sm mt-0.5">
                  {currentScenario.name} ({currentScenario.scenario_id})
                </p>
                <p className="text-gray-300 mt-1 leading-relaxed">
                  {currentScenario.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/5">
                <div>
                  <span className="text-[11px] text-gray-400">Target Asset:</span>
                  <p className="font-semibold text-white mt-0.5">{resolvedTarget}</p>
                </div>
                <div>
                  <span className="text-[11px] text-gray-400">Operational Effect:</span>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className="font-semibold text-white capitalize">
                      {currentScenario.effect === "normal"
                        ? "Normal operations"
                        : currentScenario.effect}
                    </span>
                    {currentScenario.effect === "degrade" && (
                      <span className="text-[11px] font-mono text-amber-400 font-bold">
                        +{((currentScenario.cost_multiplier - 1) * 100).toFixed(0)}% cost, +
                        {currentScenario.added_days}d transit
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-white/5">
                <span className="text-[11px] text-gray-400">What this will affect:</span>
                <p className="font-mono text-amber-300 font-medium mt-0.5">
                  {impactSummary}
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* RIGHT COLUMN: Destination & Weights & Run Button (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Destination Retailer Card */}
          <Card className="p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300">
                  2. Destination Retailer
                </h3>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Target fulfillment hub for shipment
                </p>
              </div>
              <Store className="w-4 h-4 text-brand-blue" />
            </div>

            {/* Retailer Search Bar */}
            <div className="relative mb-3">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search retailer by name or city..."
                value={retailerSearch}
                onChange={(e) => setRetailerSearch(e.target.value)}
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-brand-blue/50 transition-colors"
              />
            </div>

            {/* Retailer Selectable Cards List */}
            <div
              role="radiogroup"
              aria-label="Destination Retailers"
              className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar pr-1"
            >
              {filteredRetailers.map((r) => {
                const isSelected = destinationId === r.id;
                return (
                  <div
                    key={r.id}
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setDestinationId(r.id)}
                    onKeyDown={(e) => {
                      if (e.key === " " || e.key === "Enter") {
                        e.preventDefault();
                        setDestinationId(r.id);
                      }
                    }}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue ${
                      isSelected
                        ? "bg-brand-blue/15 border-brand-blue/60 text-white shadow-sm ring-1 ring-brand-blue/40"
                        : "bg-white/[0.02] border-white/10 hover:border-white/20 text-gray-300 hover:text-white"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-bold truncate">{r.name}</p>
                        <span className="text-[10px] font-mono text-gray-400">({r.id})</span>
                      </div>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {r.city ? `${r.city}, ${r.country}` : r.country} • Capacity:{" "}
                        <strong className="text-gray-200">{r.capacity_per_week}</strong> /wk
                      </p>
                    </div>

                    <div
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                        isSelected
                          ? "border-brand-blue bg-brand-blue text-white"
                          : "border-white/20 bg-white/5"
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                  </div>
                );
              })}

              {filteredRetailers.length === 0 && (
                <p className="text-xs text-gray-500 text-center py-4">
                  No retailers match &ldquo;{retailerSearch}&rdquo;
                </p>
              )}
            </div>
          </Card>

          {/* Decision Agent Weights Card */}
          <Card className="p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300">
                  3. Agent Priorities
                </h3>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Multi-agent objective weighting (sums to 100%)
                </p>
              </div>

              <button
                type="button"
                onClick={resetWeights}
                className="text-[11px] font-bold text-brand-blue hover:text-white transition-colors flex items-center gap-1 cursor-pointer py-1 px-2"
                title="Reset to default balanced weights"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>

            {/* Preset Chips */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => applyPreset("balanced")}
                className="h-7 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-gray-300 hover:text-white transition-colors cursor-pointer"
              >
                Balanced (35/25/25/15)
              </button>
              <button
                type="button"
                onClick={() => applyPreset("cost")}
                className="h-7 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-gray-300 hover:text-white transition-colors cursor-pointer"
              >
                Cost-first
              </button>
              <button
                type="button"
                onClick={() => applyPreset("speed")}
                className="h-7 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-gray-300 hover:text-white transition-colors cursor-pointer"
              >
                Speed-first
              </button>
              <button
                type="button"
                onClick={() => applyPreset("resilience")}
                className="h-7 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-gray-300 hover:text-white transition-colors cursor-pointer"
              >
                Resilience-first
              </button>
            </div>

            {/* Live Visual Split Bar */}
            <div className="space-y-1.5 pt-1">
              <div className="h-3 w-full rounded-full bg-white/5 overflow-hidden flex border border-white/10">
                <div
                  style={{ width: `${Math.round(weights.cost * 100)}%` }}
                  className="bg-brand-blue transition-all"
                  title={`Cost: ${Math.round(weights.cost * 100)}%`}
                />
                <div
                  style={{ width: `${Math.round(weights.time * 100)}%` }}
                  className="bg-teal-400 transition-all"
                  title={`Time: ${Math.round(weights.time * 100)}%`}
                />
                <div
                  style={{ width: `${Math.round(weights.risk * 100)}%` }}
                  className="bg-brand-purple transition-all"
                  title={`Risk: ${Math.round(weights.risk * 100)}%`}
                />
                <div
                  style={{ width: `${Math.round(weights.reliability * 100)}%` }}
                  className="bg-emerald-400 transition-all"
                  title={`Reliability: ${Math.round(weights.reliability * 100)}%`}
                />
              </div>

              <div className="flex justify-between text-[10px] font-mono text-gray-400 px-0.5">
                <span className="text-brand-blue">Cost {Math.round(weights.cost * 100)}%</span>
                <span className="text-teal-400">Time {Math.round(weights.time * 100)}%</span>
                <span className="text-brand-purple">Risk {Math.round(weights.risk * 100)}%</span>
                <span className="text-emerald-400">Rel {Math.round(weights.reliability * 100)}%</span>
              </div>
            </div>

            {/* 4 Sliders */}
            <div className="space-y-3 pt-2">
              {(
                [
                  ["cost", "Finance (Cost)", "accent-brand-blue", "text-brand-blue"],
                  ["time", "Logistics (Transit Time)", "accent-teal-400", "text-teal-400"],
                  ["risk", "Risk & Exposure", "accent-purple-400", "text-brand-purple"],
                  ["reliability", "Procurement (Reliability)", "accent-emerald-400", "text-emerald-400"],
                ] as [keyof DecisionWeights, string, string, string][]
              ).map(([k, label, accent, colorClass]) => (
                <div key={k} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-300 font-medium">{label}</span>
                    <span className={`font-mono font-bold ${colorClass}`}>
                      {Math.round(weights[k] * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(weights[k] * 100)}
                    onChange={(e) => handleWeightChange(k, Number(e.target.value))}
                    className={`w-full h-2 rounded-lg bg-white/10 ${accent} cursor-pointer`}
                  />
                </div>
              ))}
            </div>
          </Card>

          {/* Desktop Run Simulation Button Card */}
          <div className="hidden sm:block">
            <button
              type="button"
              onClick={onRunSimulation}
              disabled={isRunDisabled}
              className="w-full h-14 min-h-[56px] rounded-2xl bg-brand-blue hover:bg-brand-blue/90 disabled:opacity-40 disabled:cursor-not-allowed text-white font-extrabold text-sm flex items-center justify-center gap-3 shadow-xl shadow-brand-blue/20 transition-all hover:scale-[1.01] active:scale-98 cursor-pointer"
              title={
                isRunDisabled
                  ? "Load data and select a destination before simulating"
                  : "Run deterministic multi-agent simulation"
              }
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Run Simulation</span>
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE STICKY RUN BUTTON (< 768px): fixed above mobile tab bar (bottom-16) */}
      <div className="sm:hidden fixed bottom-16 left-0 right-0 p-3 bg-neutral-950/95 border-t border-white/10 backdrop-blur-md z-30">
        <button
          type="button"
          onClick={onRunSimulation}
          disabled={isRunDisabled}
          className="w-full h-12 min-h-[48px] rounded-xl bg-brand-blue hover:bg-brand-blue/90 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-brand-blue/20 transition-all cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Run Simulation</span>
        </button>
      </div>

      {/* Incident Builder Modal */}
      <IncidentBuilder
        isOpen={isIncidentBuilderOpen}
        onClose={() => setIsIncidentBuilderOpen(false)}
      />
    </div>
  );
}
