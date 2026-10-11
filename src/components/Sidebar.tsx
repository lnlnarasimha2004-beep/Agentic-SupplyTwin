import {
  Play,
  Settings2,
  Database,
  AlertTriangle,
  RefreshCw,
  ChevronDown,
} from "lucide-react";
import { motion } from "motion/react";
import { useAppContext } from "../context/AppContext";

export default function Sidebar() {
  const {
    selectedDisruption,
    setSelectedDisruption,
    runSimulation,
    resetSimulation,
    clearData,
    dataSource,
    supplyData,
    simulationStatus,
  } = useAppContext();

  const riskLevel =
    simulationStatus === "completed"
      ? selectedDisruption === "none"
        ? "5%"
        : selectedDisruption === "route_block" || selectedDisruption === "cyber_attack"
        ? "85%"
        : selectedDisruption === "port_congestion" || selectedDisruption === "labor_strike"
        ? "65%"
        : "45%"
      : simulationStatus === "running"
        ? "60%"
        : "12%";

  const marginLevel =
    simulationStatus === "completed"
      ? selectedDisruption === "cost_increase" || selectedDisruption === "cyber_attack"
        ? "high"
        : selectedDisruption === "supplier_failure"
        ? "medium"
        : "low"
      : "low";

  const marginPercent =
    simulationStatus === "completed"
      ? selectedDisruption === "none"
        ? "2%"
        : selectedDisruption === "cost_increase" || selectedDisruption === "cyber_attack"
        ? "65%"
        : selectedDisruption === "supplier_failure"
        ? "35%"
        : "25%"
      : "4%";

  const marginColor =
    marginLevel === "high"
      ? "text-red-500"
      : marginLevel === "medium"
        ? "text-yellow-500"
        : "text-green-500";

  const marginBarColor =
    marginLevel === "high"
      ? "bg-red-500"
      : marginLevel === "medium"
        ? "bg-yellow-500"
        : "bg-green-500";

  return (
    <aside
      id="sidebar-controls"
      className="w-80 border-r border-white/5 flex flex-col p-6 gap-8 select-none overflow-y-auto custom-scrollbar"
    >
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Settings2 className="w-4 h-4 text-brand-blue" />
          <h2 className="text-xs font-bold uppercase tracking-widest text-gray-500">
            Control Panel
          </h2>
        </div>

        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
            <div className="flex items-center gap-2 mb-3">
              <Database className="w-4 h-4 text-brand-blue" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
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
              className="mt-4 w-full h-10 border border-white/10 hover:bg-white/5 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold transition-colors"
            >
              Change dataset
            </button>
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-semibold text-gray-500 ml-1">
              Disruption Scenario
            </label>
            <div className="relative group">
              <select
                value={selectedDisruption}
                onChange={(e) => setSelectedDisruption(e.target.value)}
                className="w-full h-11 bg-white/5 border border-white/10 rounded-xl px-4 text-sm appearance-none outline-none focus:border-brand-purple/50 transition-all cursor-pointer"
              >
                <option className="bg-neutral-900" value="none">
                  No Disruption (Normal Operation)
                </option>
                <option className="bg-neutral-900" value="route_block">
                  Random Route Blockage
                </option>
                <option className="bg-neutral-900" value="supplier_failure">
                  Random Supplier Failure
                </option>
                <option className="bg-neutral-900" value="cost_increase">
                  General Cost Increase (+25%)
                </option>
                <option className="bg-neutral-900" value="labor_strike">
                  Labor Strike (Random)
                </option>
                <option className="bg-neutral-900" value="port_congestion">
                  Port Congestion (Logistics)
                </option>
                <option className="bg-neutral-900" value="cyber_attack">
                  Cyber Attack (System-wide)
                </option>
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none group-focus-within:rotate-180 transition-transform" />
            </div>
          </div>
        </div>
      </section>

      <section className="flex-grow">
        <div className="p-4 rounded-2xl bg-brand-purple/5 border border-brand-purple/20 glow-purple">
          <h3 className="text-xs font-bold text-brand-purple uppercase mb-2 flex items-center gap-2">
            <AlertTriangle className="w-3 h-3" />
            Current Thresholds
          </h3>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-[10px] text-gray-400 mb-1">
                <span>Latency Risk</span>
                <span>{riskLevel}</span>
              </div>
              <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: riskLevel }}
                  className="h-full bg-brand-purple"
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[10px] text-gray-400 mb-1">
                <span>Margin Impact</span>
                <span className={`capitalize ${marginColor}`}>{marginLevel}</span>
              </div>
              <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: marginPercent }}
                  className={`h-full ${marginBarColor}`}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="space-y-3">
        <button
          onClick={runSimulation}
          className="w-full h-14 bg-brand-blue hover:bg-brand-blue/90 text-white rounded-2xl flex items-center justify-center gap-3 font-bold transition-all hover:scale-[1.02] shadow-lg shadow-brand-blue/20"
        >
          <Play className="w-5 h-5 fill-current" />
          Run Simulation
        </button>
        <button
          onClick={resetSimulation}
          className="w-full h-11 border border-white/10 hover:bg-white/5 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold transition-colors"
        >
          <RefreshCw className="w-3 h-3" />
          Reset Parameters
        </button>
      </div>
    </aside>
  );
}
