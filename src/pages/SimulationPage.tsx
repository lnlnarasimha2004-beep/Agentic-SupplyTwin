import React, { useState, useEffect, useMemo } from "react";
import { Check, Sparkles, Sliders, CheckCircle2, ArrowRight } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { PageHeader } from "../components/ui";
import ConfigureStage from "../components/studio/ConfigureStage";
import EvaluateStage from "../components/studio/EvaluateStage";
import ResultsStage from "../components/studio/ResultsStage";
import { useAppContext } from "../context/AppContext";

type StudioStage = "configure" | "evaluate" | "results";

export default function SimulationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { simulationStatus, decisionResult, runSimulation } = useAppContext();
  const [stageOverride, setStageOverride] = useState<"configure" | null>(null);

  // Derive stage from state
  const currentStage: StudioStage = useMemo(() => {
    if (simulationStatus === "running") {
      return "evaluate";
    }
    if (stageOverride === "configure") {
      return "configure";
    }
    if (decisionResult !== null && simulationStatus === "completed") {
      return "results";
    }
    return "configure";
  }, [simulationStatus, decisionResult, stageOverride]);

  // Reset stage override when a new simulation starts running
  useEffect(() => {
    if (simulationStatus === "running") {
      setStageOverride(null);
    }
  }, [simulationStatus]);

  const handleRun = () => {
    setStageOverride(null);
    runSimulation();
  };

  const steps = [
    { id: "configure", step: 1, label: "Configure" },
    { id: "evaluate", step: 2, label: "Evaluate" },
    { id: "results", step: 3, label: "Results" },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header with Stage Stepper */}
      <PageHeader
        title="Simulation Studio"
        subtitle="Guided multi-agent disruption simulation, Pareto route optimization, and decision governance."
        breadcrumbs={[
          { label: "Dashboard", href: "/app" },
          { label: "Simulate" },
        ]}
        actions={
          <div
            role="navigation"
            aria-label="Simulation Studio Stages"
            className="flex items-center gap-1 sm:gap-2 p-1 rounded-2xl glass border border-white/10"
          >
            {steps.map((st, idx) => {
              const isCurrent = currentStage === st.id;
              const isCompleted =
                (st.id === "configure" && currentStage !== "configure") ||
                (st.id === "evaluate" && currentStage === "results");

              const isClickable =
                (st.id === "configure" && currentStage === "results") ||
                (st.id === "results" && currentStage === "configure" && decisionResult !== null);

              return (
                <React.Fragment key={st.id}>
                  {idx > 0 && (
                    <div
                      className={`h-[1px] w-3 sm:w-6 ${
                        isCompleted ? "bg-green-500/40" : "bg-white/10"
                      }`}
                    />
                  )}
                  <button
                    type="button"
                    disabled={!isClickable}
                    onClick={() => {
                      if (st.id === "configure") setStageOverride("configure");
                      if (st.id === "results") setStageOverride(null);
                    }}
                    className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      isCurrent
                        ? "bg-brand-blue/20 text-white border border-brand-blue/50 shadow-sm shadow-brand-blue/20 ring-1 ring-brand-blue/30"
                        : isCompleted
                        ? "bg-green-500/10 text-green-400 border border-green-500/20"
                        : "bg-white/[0.02] text-gray-400 border border-white/5 opacity-70"
                    } ${isClickable ? "cursor-pointer hover:text-white hover:border-white/20" : "cursor-default"}`}
                  >
                    <span
                      className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center text-[10px] sm:text-[11px] font-mono font-bold ${
                        isCurrent
                          ? "bg-brand-blue text-white"
                          : isCompleted
                          ? "bg-green-500/20 text-green-300"
                          : "bg-white/10 text-gray-400"
                      }`}
                    >
                      {isCompleted ? <Check className="w-3 h-3 stroke-[3]" /> : st.step}
                    </span>
                    <span className="hidden xs:inline sm:inline">{st.label}</span>
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        }
      />

      {/* Render Active Stage */}
      {currentStage === "configure" && (
        <ConfigureStage
          onRunSimulation={handleRun}
          hasPreviousResults={decisionResult !== null}
          onViewLastResults={() => setStageOverride(null)}
        />
      )}

      {currentStage === "evaluate" && (
        <EvaluateStage
          decisionResult={decisionResult}
          simulationStatus={simulationStatus}
          onComplete={() => setStageOverride(null)}
        />
      )}

      {currentStage === "results" && decisionResult && (
        <ResultsStage
          result={decisionResult}
          onNewSimulation={() => setStageOverride("configure")}
        />
      )}
    </div>
  );
}
