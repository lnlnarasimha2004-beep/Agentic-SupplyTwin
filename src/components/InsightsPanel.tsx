import {
  Navigation,
  Warehouse,
  DollarSign,
  Clock,
  ShieldAlert,
} from "lucide-react";
import { motion } from "motion/react";
import { ReactNode } from "react";
import { useAppContext } from "../context/AppContext";
import AIEvaluation from "./AIEvaluation";

interface InsightCardProps {
  label: string;
  value: string;
  icon: ReactNode;
  trend?: string;
  trendTone?: "good" | "bad" | "neutral";
  accent: "blue" | "purple" | "green" | "red";
}

const typeOf = (type: string) => type.trim().toLowerCase();
const money = (value: number) => `$${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
const days = (value: number) => `${value.toFixed(1)} days`;
const pct = (value: number) => `${(value * 100).toFixed(1)}%`;

function InsightCard({ label, value, icon, trend, trendTone = "neutral", accent }: InsightCardProps) {
  const accentColors = {
    blue: "text-brand-blue bg-brand-blue/10 border-brand-blue/20",
    purple: "text-brand-purple bg-brand-purple/10 border-brand-purple/20",
    green: "text-green-400 bg-green-400/10 border-green-500/20",
    red: "text-red-400 bg-red-400/10 border-red-500/20",
  };
  const trendColor =
    trendTone === "good"
      ? "text-green-400"
      : trendTone === "bad"
        ? "text-red-400"
        : "text-gray-400";

  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="glass p-4 sm:p-5 rounded-2xl flex flex-col gap-3 group relative overflow-hidden"
    >
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center border ${accentColors[accent]} transition-all group-hover:scale-110 shrink-0`}
      >
        {icon}
      </div>
      <div>
        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">
          {label}
        </p>
        <div className="flex items-end justify-between gap-1.5 sm:gap-2">
          <p className="text-xs sm:text-[13px] font-bold text-white tracking-tight break-all leading-tight">
            {value}
          </p>
          {trend && (
            <div className={`text-[10px] sm:text-xs font-bold mb-0.5 shrink-0 ${trendColor}`}>
              {trend}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

interface InsightsPanelProps {
  className?: string;
  isMobileTab?: boolean;
}

export default function InsightsPanel({ className, isMobileTab }: InsightsPanelProps = {}) {
  const { decisionResult, simulationStatus, supplyData } = useAppContext();
  const best = decisionResult?.disrupted;
  const removedNodeIds = new Set(
    decisionResult?.affectedAssets
      .filter((effect) => effect.kind === "removed_node")
      .map((effect) => effect.id) ?? [],
  );
  const suppliers =
    supplyData?.locations.filter((location) => typeOf(location.type) === "supplier") ?? [];

  return (
    <aside
      id="decision-insights"
      className={
        className ??
        (isMobileTab
          ? "w-full p-4 sm:p-6 flex flex-col gap-6 overflow-y-auto custom-scrollbar pb-28"
          : "w-full md:w-[320px] desktop:w-[380px] shrink-0 p-4 sm:p-6 desktop:p-6 flex flex-col gap-6 overflow-y-auto custom-scrollbar")
      }
    >
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">
          Decision Insights
        </h2>
        {simulationStatus === "completed" && best && (
          <motion.span
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="px-2 py-0.5 rounded-md bg-green-500/10 border border-green-500/20 text-[10px] font-bold text-green-400 uppercase tracking-wider"
          >
            Optimal Route Selected
          </motion.span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <InsightCard
          label="Best Route"
          value={
            best
              ? best.pathId
              : simulationStatus === "running"
                ? "Processing..."
                : decisionResult?.feasible === false
                  ? "No feasible path"
                  : "Pending..."
          }
          icon={<Navigation className="w-5 h-5" />}
          accent="blue"
        />
        <InsightCard
          label="Top Supplier"
          value={
            best
              ? `${best.metrics.supplier.name} (${best.metrics.supplier.id})`
              : simulationStatus === "running"
                ? "Processing..."
                : "Pending..."
          }
          icon={<Warehouse className="w-5 h-5" />}
          accent="purple"
        />
        <InsightCard
          label="Total Cost"
          value={
            best
              ? money(best.metrics.totalCost)
              : simulationStatus === "running"
                ? "Processing..."
                : "Pending..."
          }
          icon={<DollarSign className="w-5 h-5" />}
          accent={decisionResult && decisionResult.deltaCost > 0 ? "red" : "green"}
          trend={
            best
              ? `${decisionResult!.deltaCost >= 0 ? "+" : ""}${money(decisionResult!.deltaCost)}`
              : undefined
          }
          trendTone={decisionResult && decisionResult.deltaCost > 0 ? "bad" : "good"}
        />
        <InsightCard
          label="Total Days"
          value={
            best
              ? days(best.metrics.totalDays)
              : simulationStatus === "running"
                ? "Processing..."
                : "Pending..."
          }
          icon={<Clock className="w-5 h-5" />}
          accent="blue"
          trend={
            best
              ? `${decisionResult!.deltaDays >= 0 ? "+" : ""}${decisionResult!.deltaDays.toFixed(1)}`
              : undefined
          }
          trendTone={decisionResult && decisionResult.deltaDays > 0 ? "bad" : "good"}
        />
      </div>

      <div className="flex-grow space-y-6">
        <div className="p-5 rounded-2xl border border-white/5 bg-gradient-to-br from-white/[0.03] to-transparent">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[10px] font-bold text-white uppercase tracking-widest">
              Affected Assets
            </h3>
            <ShieldAlert className="w-4 h-4 text-brand-purple" />
          </div>
          {decisionResult?.affectedAssets.length ? (
            <div className="space-y-2 max-h-36 overflow-y-auto custom-scrollbar pr-1">
              {decisionResult.affectedAssets.map((effect, index) => (
                <div
                  key={`${effect.kind}-${effect.id}-${index}`}
                  className="p-2 rounded-lg bg-white/5 border border-white/10"
                >
                  <p className="text-[10px] font-bold uppercase text-gray-500">
                    {effect.kind.replace("_", " ")}
                  </p>
                  <p className="text-xs text-gray-300">{effect.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-500">
              {simulationStatus === "completed" ? "No assets were removed or degraded." : "Run a simulation to inspect affected assets."}
            </p>
          )}
        </div>

        <div className="p-5 rounded-2xl border border-white/5 bg-gradient-to-br from-white/[0.03] to-transparent">
          <h3 className="text-[10px] font-bold text-white uppercase tracking-widest mb-4">
            Supplier Health
          </h3>
          <div className="space-y-3">
            {suppliers.map((supplier) => {
              const offline = removedNodeIds.has(supplier.id);
              return (
                <div key={supplier.id} className="flex items-center justify-between gap-3">
                  <span className={`text-xs ${offline ? "text-red-400 line-through" : "text-gray-400"}`}>
                    {supplier.name} ({supplier.id})
                  </span>
                  <span
                    className={`text-[10px] font-bold ${offline ? "text-red-400" : supplier.reliability > 0.9 ? "text-green-500" : supplier.reliability > 0.8 ? "text-yellow-500" : "text-red-500"}`}
                  >
                    {offline ? "offline" : pct(supplier.reliability)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {best && (
          <div className="p-5 rounded-2xl border border-white/5 bg-gradient-to-br from-white/[0.03] to-transparent">
            <h3 className="text-[10px] font-bold text-white uppercase tracking-widest mb-3">
              Path Risk
            </h3>
            <p className="text-2xl font-black text-white">{pct(best.metrics.pathRisk)}</p>
            <p className="text-xs text-gray-500 mt-1">
              Reliability {pct(best.metrics.pathReliability)} across {best.metrics.hops} hops.
            </p>
          </div>
        )}

        {isMobileTab && (
          <div className="pt-2">
            <AIEvaluation variant="embedded" />
          </div>
        )}
      </div>
    </aside>
  );
}
