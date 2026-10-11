import { useState, useMemo, type FormEvent } from "react";
import { AlertCircle, Plus, X } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import type { DisruptionScenario } from "../types/supply";

type IncidentType = "node outage" | "route blocked" | "route degraded" | "mode degraded";

interface IncidentBuilderProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function IncidentBuilder({ isOpen, onClose }: IncidentBuilderProps) {
  const { supplyData, customScenarios, addCustomScenario } = useAppContext();

  const [name, setName] = useState("");
  const [type, setType] = useState<IncidentType>("node outage");
  const [target, setTarget] = useState("");
  const [costIncreasePct, setCostIncreasePct] = useState(50);
  const [extraDays, setExtraDays] = useState(2);
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Targets based on loaded data
  const nodeOptions = useMemo(() => {
    return (supplyData?.locations ?? []).map((node) => ({
      value: node.id,
      label: `${node.name} (${node.id}) - ${node.type}`,
    }));
  }, [supplyData]);

  const routeOptions = useMemo(() => {
    const uniqueRoutes = new Map<string, string>();
    (supplyData?.routes ?? []).forEach((r) => {
      const key = `${r.from_id}>${r.to_id}`;
      if (!uniqueRoutes.has(key)) {
        uniqueRoutes.set(key, `${r.from_id} > ${r.to_id} (${r.mode})`);
      }
    });
    return Array.from(uniqueRoutes.entries()).map(([value, label]) => ({
      value,
      label,
    }));
  }, [supplyData]);

  const modeOptions = useMemo(() => {
    const modes = new Set<string>();
    (supplyData?.routes ?? []).forEach((r) => modes.add(r.mode));
    return Array.from(modes).map((mode) => ({
      value: mode,
      label: mode.toUpperCase(),
    }));
  }, [supplyData]);

  // Set default target when type changes or data loads
  const currentTargetOptions = useMemo(() => {
    if (type === "node outage") return nodeOptions;
    if (type === "route blocked" || type === "route degraded") return routeOptions;
    return modeOptions;
  }, [type, nodeOptions, routeOptions, modeOptions]);

  const isDegraded = type === "route degraded" || type === "mode degraded";

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (customScenarios.length >= 20) {
      setError("Maximum 20 custom incidents reached for this session.");
      return;
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Incident name is required.");
      return;
    }

    const chosenTarget = target || currentTargetOptions[0]?.value;
    if (!chosenTarget) {
      setError("Please select a target.");
      return;
    }

    if (isDegraded) {
      if (Number(costIncreasePct) < 0) {
        setError("Cost increase percentage must be 0 or greater.");
        return;
      }
      if (Number(extraDays) < 0) {
        setError("Extra transit days must be 0 or greater.");
        return;
      }
    }

    const trimmedDesc = description.trim();
    if (trimmedDesc.length > 140) {
      setError("Description cannot exceed 140 characters.");
      return;
    }

    const nextId = `CUSTOM-${customScenarios.length + 1}`;
    const newScenario: DisruptionScenario = {
      scenario_id: nextId,
      name: trimmedName,
      category: "custom",
      target_kind:
        type === "node outage"
          ? "node"
          : type === "mode degraded"
            ? "mode"
            : "edge",
      target: chosenTarget,
      effect: isDegraded ? "degrade" : "offline",
      cost_multiplier: isDegraded ? 1 + (Number(costIncreasePct) || 0) / 100 : 1,
      added_days: isDegraded ? Number(extraDays) || 0 : 0,
      description: trimmedDesc || `${trimmedName} (${type})`,
    };

    addCustomScenario(newScenario);
    onClose();
    // Reset form
    setName("");
    setType("node outage");
    setTarget("");
    setCostIncreasePct(50);
    setExtraDays(2);
    setDescription("");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="incident-builder-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
    >
      <div className="relative w-full max-w-lg glass rounded-2xl border border-white/10 p-5 sm:p-6 bg-neutral-950/90 shadow-2xl overflow-y-auto max-h-[90vh] custom-scrollbar">
        <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-brand-purple/20 border border-brand-purple/30 flex items-center justify-center text-brand-purple">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h2 id="incident-builder-title" className="text-sm font-bold text-white">
                Report Disruption
              </h2>
              <p className="text-[11px] text-gray-400">
                Create a custom incident scenario ({customScenarios.length}/20 active)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center gap-2 text-xs text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Incident Name */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">
              Incident Name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Port Congestion at Rotterdam"
              maxLength={60}
              className="w-full h-11 px-3.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-gray-500 outline-none focus:border-brand-purple/50 transition-colors"
            />
          </div>

          {/* Incident Type */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">
              Disruption Type <span className="text-red-400">*</span>
            </label>
            <select
              value={type}
              onChange={(e) => {
                const newType = e.target.value as IncidentType;
                setType(newType);
                setTarget("");
              }}
              className="w-full h-11 px-3.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white outline-none focus:border-brand-purple/50 transition-colors cursor-pointer"
            >
              <option className="bg-neutral-900" value="node outage">Node Outage (Facility completely offline)</option>
              <option className="bg-neutral-900" value="route blocked">Route Blocked (Edge blocked)</option>
              <option className="bg-neutral-900" value="route degraded">Route Degraded (Higher cost / transit days)</option>
              <option className="bg-neutral-900" value="mode degraded">Mode Degraded (e.g. all Sea or Road routes)</option>
            </select>
          </div>

          {/* Target */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">
              Target Asset <span className="text-red-400">*</span>
            </label>
            <select
              value={target || (currentTargetOptions[0]?.value ?? "")}
              onChange={(e) => setTarget(e.target.value)}
              className="w-full h-11 px-3.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white outline-none focus:border-brand-purple/50 transition-colors cursor-pointer"
            >
              {currentTargetOptions.map((opt) => (
                <option key={opt.value} className="bg-neutral-900" value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Degraded Parameters */}
          {isDegraded && (
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-white/[0.02] border border-white/5">
              <div>
                <label className="block text-[11px] font-semibold text-gray-400 mb-1">
                  Cost Increase (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="500"
                  value={costIncreasePct}
                  onChange={(e) => setCostIncreasePct(Number(e.target.value))}
                  className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white outline-none focus:border-brand-purple/50"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-400 mb-1">
                  Extra Transit Days
                </label>
                <input
                  type="number"
                  min="0"
                  max="60"
                  step="0.5"
                  value={extraDays}
                  onChange={(e) => setExtraDays(Number(e.target.value))}
                  className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white outline-none focus:border-brand-purple/50"
                />
              </div>
            </div>
          )}

          {/* Short Description */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold text-gray-300">
                Short Description
              </label>
              <span className={`text-[10px] ${description.length > 140 ? "text-red-400 font-bold" : "text-gray-500"}`}>
                {description.length}/140
              </span>
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Operational reason, e.g. Port crane collapse causing severe berthing delay"
              maxLength={140}
              rows={2}
              className="w-full p-3 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 outline-none focus:border-brand-purple/50 resize-none transition-colors"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="h-11 min-h-[44px] px-4 rounded-xl border border-white/10 text-xs font-semibold text-gray-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={customScenarios.length >= 20}
              className="h-11 min-h-[44px] px-5 rounded-xl bg-brand-purple hover:bg-brand-purple/90 text-xs font-bold text-white shadow-lg shadow-brand-purple/20 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Add Incident Scenario
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
