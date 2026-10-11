import {
  Play,
  Settings2,
  Database,
  AlertTriangle,
  RefreshCw,
  ChevronDown,
  X,
  PlusCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import type { DecisionWeights } from "../engine";
import { useAppContext } from "../context/AppContext";
import IncidentBuilder from "./IncidentBuilder";

const typeOf = (type: string) => type.trim().toLowerCase();
const formatPct = (value: number) => `${Math.round(value * 100)}%`;

interface SidebarProps {
  className?: string;
  onClose?: () => void;
  isMobileTab?: boolean;
}

export default function Sidebar({ className, onClose, isMobileTab }: SidebarProps = {}) {
  const {
    scenarioId,
    setScenarioId,
    destinationId,
    setDestinationId,
    weights,
    setWeights,
    resetWeights,
    runSimulation,
    resetSimulation,
    clearData,
    dataSource,
    supplyData,
    decisionResult,
    allScenarios,
  } = useAppContext();

  const [isIncidentBuilderOpen, setIsIncidentBuilderOpen] = useState(false);

  const retailers =
    supplyData?.locations.filter((location) => typeOf(location.type) === "retailer") ?? [];
  const scenarios = allScenarios;
  const bestRisk = decisionResult?.disrupted?.metrics.pathRisk ?? 0;
  const costChange = decisionResult?.deltaCostPct ?? 0;


  const updateWeight = (key: keyof DecisionWeights, percent: number) => {
    const nextValue = Math.max(0, Math.min(1, percent / 100));
    const otherKeys = (Object.keys(weights) as (keyof DecisionWeights)[]).filter(
      (weightKey) => weightKey !== key,
    );
    const otherTotal = otherKeys.reduce((sum, weightKey) => sum + weights[weightKey], 0);
    const remaining = 1 - nextValue;
    const nextWeights = { ...weights, [key]: nextValue };

    for (const otherKey of otherKeys) {
      nextWeights[otherKey] =
        otherTotal > 0
          ? (weights[otherKey] / otherTotal) * remaining
          : remaining / otherKeys.length;
    }

    setWeights(nextWeights);
  };

  return (
    <aside
      id="sidebar-controls"
      className={
        className ??
        (isMobileTab
          ? "w-full flex flex-col p-4 sm:p-6 gap-6 select-none overflow-y-auto custom-scrollbar pb-28"
          : "w-80 border-r border-white/5 flex flex-col p-6 gap-8 select-none overflow-y-auto custom-scrollbar")
      }
    >
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-brand-blue" />
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-500">
              Control Panel
            </h2>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
              aria-label="Close Control Panel"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
            <div className="flex items-center gap-2 mb-3">
              <Database className="w-4 h-4 text-brand-blue" />
              <span className="text-[11px] font-bold uppercase tracking-widest text-gray-500">
                Dataset
              </span>
            </div>
            <p className="text-sm font-bold text-white">
              {dataSource === "demo" ? "Demo" : "Uploaded"}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {supplyData?.locations.length ?? 0} nodes, {supplyData?.routes.length ?? 0} routes
            </p>
            <button
              onClick={clearData}
              className="mt-4 w-full h-11 min-h-[44px] border border-white/10 hover:bg-white/5 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold transition-colors cursor-pointer"
            >
              Change dataset
            </button>
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-semibold text-gray-500 ml-1">
              Destination Retailer
            </label>
            <div className="relative group">
              <select
                value={destinationId}
                onChange={(event) => setDestinationId(event.target.value)}
                className="w-full h-11 bg-white/5 border border-white/10 rounded-xl px-4 text-sm appearance-none outline-none focus:border-brand-blue/50 transition-all cursor-pointer"
              >
                {retailers.map((retailer) => (
                  <option key={retailer.id} className="bg-neutral-900" value={retailer.id}>
                    {retailer.name} ({retailer.id})
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none group-focus-within:rotate-180 transition-transform" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-semibold text-gray-500 ml-1">
              Disruption Scenario
            </label>
            <div className="relative group">
              <select
                value={scenarioId}
                onChange={(event) => setScenarioId(event.target.value)}
                className="w-full h-11 bg-white/5 border border-white/10 rounded-xl px-4 text-sm appearance-none outline-none focus:border-brand-purple/50 transition-all cursor-pointer"
              >
                <option className="bg-neutral-900" value="none">
                  No disruption
                </option>
                {scenarios.map((scenario) => (
                  <option key={scenario.scenario_id} className="bg-neutral-900" value={scenario.scenario_id}>
                    {scenario.scenario_id}: {scenario.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none group-focus-within:rotate-180 transition-transform" />
            </div>

            <button
              type="button"
              onClick={() => setIsIncidentBuilderOpen(true)}
              className="w-full h-10 min-h-[44px] px-3 rounded-xl border border-dashed border-brand-purple/40 hover:border-brand-purple/80 bg-brand-purple/5 hover:bg-brand-purple/10 text-xs font-semibold text-brand-purple flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Report disruption
            </button>

            {scenarios.length === 0 && (
              <p className="text-[10px] text-gray-500 px-1">
                No scenarios file was loaded.
              </p>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">
                Agent Weights
              </h3>
              <button
                onClick={resetWeights}
                className="text-xs font-bold text-brand-blue hover:text-white transition-colors py-2 px-1 min-h-[44px] flex items-center cursor-pointer"
              >
                Reset weights
              </button>
            </div>
            {(
              [
                ["cost", "Cost"],
                ["time", "Time"],
                ["risk", "Risk"],
                ["reliability", "Reliability"],
              ] as [keyof DecisionWeights, string][]
            ).map(([key, label]) => (
              <label key={key} className="block py-1">
                <div className="flex justify-between text-xs text-gray-400 mb-1.5">
                  <span>{label}</span>
                  <span className="font-mono text-white font-semibold">{Math.round(weights[key] * 100)}%</span>
                </div>
                <div className="h-6 flex items-center">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(weights[key] * 100)}
                    onChange={(event) => updateWeight(key, Number(event.target.value))}
                    className="w-full h-3 accent-sky-500 cursor-pointer"
                  />
                </div>
              </label>
            ))}
          </div>
        </div>
      </section>

      <section className="flex-grow">
        <div className="p-4 rounded-2xl bg-brand-purple/5 border border-brand-purple/20 glow-purple">
          <h3 className="text-xs font-bold text-brand-purple uppercase mb-2 flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5" />
            Decision Signals
          </h3>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Path Risk</span>
                <span>{decisionResult?.disrupted ? formatPct(bestRisk) : "Pending"}</span>
              </div>
              <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: decisionResult?.disrupted ? formatPct(bestRisk) : "0%" }}
                  className="h-full bg-brand-purple"
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Cost Change</span>
                <span className={costChange > 0 ? "text-red-400" : costChange < 0 ? "text-green-400" : "text-gray-400"}>
                  {decisionResult?.disrupted ? `${costChange >= 0 ? "+" : ""}${formatPct(costChange)}` : "Pending"}
                </span>
              </div>
              <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: decisionResult?.disrupted ? `${Math.min(100, Math.abs(costChange) * 100)}%` : "0%" }}
                  className={costChange > 0 ? "h-full bg-red-500" : "h-full bg-green-500"}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="space-y-3">
        <button
          onClick={runSimulation}
          className="w-full h-14 min-h-[56px] bg-brand-blue hover:bg-brand-blue/90 text-white rounded-2xl flex items-center justify-center gap-3 font-bold transition-all hover:scale-[1.02] shadow-lg shadow-brand-blue/20 cursor-pointer"
        >
          <Play className="w-5 h-5 fill-current" />
          Run Simulation
        </button>
        <button
          onClick={resetSimulation}
          className="w-full h-11 min-h-[44px] border border-white/10 hover:bg-white/5 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Reset Parameters
        </button>
      </div>

      <IncidentBuilder
        isOpen={isIncidentBuilderOpen}
        onClose={() => setIsIncidentBuilderOpen(false)}
      />
    </aside>
  );
}
