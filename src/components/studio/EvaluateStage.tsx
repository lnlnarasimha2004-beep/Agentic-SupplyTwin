import React, { useEffect, useState, useRef } from "react";
import {
  Truck,
  PackageCheck,
  DollarSign,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
  Loader2,
  Terminal,
} from "lucide-react";
import { Card, Skeleton, StatusBadge } from "../ui";
import type { DecisionResult } from "../../engine/types";

interface EvaluateStageProps {
  decisionResult: DecisionResult | null;
  simulationStatus: "idle" | "running" | "completed";
  onComplete: () => void;
}

interface AgentStep {
  id: string;
  name: string;
  role: string;
  job: string;
  icon: React.ElementType;
  accent: string;
  bgAccent: string;
  borderAccent: string;
}

const AGENTS: AgentStep[] = [
  {
    id: "logistics",
    name: "Logistics Agent",
    role: "Route Specialist",
    job: "Evaluates multi-modal routes, transit durations, and bottleneck feasibility",
    icon: Truck,
    accent: "text-brand-blue",
    bgAccent: "bg-brand-blue/15",
    borderAccent: "border-brand-blue/30",
  },
  {
    id: "procurement",
    name: "Procurement Agent",
    role: "Supplier Specialist",
    job: "Verifies Tier-1 supplier capacities, lead times, and reliability metrics",
    icon: PackageCheck,
    accent: "text-emerald-400",
    bgAccent: "bg-emerald-500/15",
    borderAccent: "border-emerald-500/30",
  },
  {
    id: "finance",
    name: "Finance Agent",
    role: "Cost Specialist",
    job: "Calculates batch logistics expenditures, tariff variance, and budget margin",
    icon: DollarSign,
    accent: "text-amber-400",
    bgAccent: "bg-amber-500/15",
    borderAccent: "border-amber-500/30",
  },
  {
    id: "risk",
    name: "Risk Agent",
    role: "Exposure Specialist",
    job: "Assesses geopolitical volatility, route hazards, and supply chain exposure",
    icon: ShieldAlert,
    accent: "text-brand-purple",
    bgAccent: "bg-brand-purple/15",
    borderAccent: "border-brand-purple/30",
  },
  {
    id: "coordinator",
    name: "Coordinator",
    role: "Multi-Agent Arbiter",
    job: "Weights multi-agent objectives and elects optimal Pareto-efficient strategy",
    icon: Sparkles,
    accent: "text-sky-300",
    bgAccent: "bg-sky-400/20",
    borderAccent: "border-sky-400/40",
  },
];

export default function EvaluateStage({
  decisionResult,
  simulationStatus,
  onComplete,
}: EvaluateStageProps) {
  const [completedSteps, setCompletedSteps] = useState<number>(0);
  const onCompleteCalledRef = useRef(false);

  // Reset flag each time this component mounts (new simulation run).
  // useLayoutEffect runs synchronously before browser paint so the flag
  // is always false when the first effects fire.
  React.useLayoutEffect(() => {
    onCompleteCalledRef.current = false;
  }, []);

  // If a result already exists when we mount (e.g. navigating to /app/simulate
  // after a run was triggered from Command Center) skip the animation entirely.
  useEffect(() => {
    if (decisionResult !== null && simulationStatus === "completed") {
      setCompletedSteps(AGENTS.length);
      if (!onCompleteCalledRef.current) {
        onCompleteCalledRef.current = true;
        onComplete();
      }
    }
    // Run once on mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Respect prefers-reduced-motion
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setCompletedSteps(AGENTS.length);
      if (simulationStatus === "completed" && !onCompleteCalledRef.current) {
        onCompleteCalledRef.current = true;
        onComplete();
      }
      return;
    }

    // Step choreography – one card every 200ms
    const interval = setInterval(() => {
      setCompletedSteps((prev) => {
        if (prev < AGENTS.length) {
          return prev + 1;
        }
        return prev;
      });
    }, 200);

    return () => clearInterval(interval);
  }, [simulationStatus, onComplete]);

  // Once all steps complete and simulation is done, transition to Results.
  useEffect(() => {
    if (
      completedSteps >= AGENTS.length &&
      simulationStatus === "completed" &&
      !onCompleteCalledRef.current
    ) {
      const timer = setTimeout(() => {
        if (!onCompleteCalledRef.current) {
          onCompleteCalledRef.current = true;
          onComplete();
        }
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [completedSteps, simulationStatus, onComplete]);

  // Absolute hard cap: if simulation completes but animation hasn't finished
  // within 2.5 s total, jump to end and call onComplete.
  useEffect(() => {
    if (simulationStatus !== "completed") return;
    const cap = setTimeout(() => {
      setCompletedSteps(AGENTS.length);
      if (!onCompleteCalledRef.current) {
        onCompleteCalledRef.current = true;
        onComplete();
      }
    }, 2500);
    return () => clearTimeout(cap);
  }, [simulationStatus, onComplete]);

  // Overall progress percentage
  const progressPct = Math.round((completedSteps / AGENTS.length) * 100);

  // Derive log lines
  const logLines = decisionResult?.log ?? [
    "Initializing digital twin network graph...",
    completedSteps >= 1 ? "Logistics agent evaluating candidate corridors..." : "",
    completedSteps >= 2 ? "Procurement agent inspecting node reliability and capacity..." : "",
    completedSteps >= 3 ? "Finance agent tabulating multi-leg transportation costs..." : "",
    completedSteps >= 4 ? "Risk agent scoring composite path vulnerability..." : "",
    completedSteps >= 5 ? "Coordinator computing optimal Pareto ranking..." : "",
  ].filter(Boolean);

  return (
    <div className="space-y-6 pb-12">
      {/* Header and Progress Indicator */}
      <Card className="p-5 sm:p-6 border-brand-blue/30 bg-gradient-to-r from-brand-blue/[0.08] via-brand-purple/[0.04] to-transparent">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <StatusBadge tone="info" pulse={completedSteps < AGENTS.length}>
                Stage 2: Evaluate
              </StatusBadge>
              <span className="text-xs text-gray-400 font-mono">Agent evaluation</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white">
              Multi-Agent Algorithmic Evaluation
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Deterministic in-browser execution across logistics, procurement, finance, and risk agents.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <p className="text-[11px] text-gray-400 font-mono uppercase">Consensus Progress</p>
              <p className="text-xl font-black font-mono text-white">{progressPct}%</p>
            </div>
            {completedSteps < AGENTS.length ? (
              <Loader2 className="w-6 h-6 text-brand-blue animate-spin" />
            ) : (
              <CheckCircle2 className="w-6 h-6 text-green-400" />
            )}
          </div>
        </div>

        {/* Global Progress Bar */}
        <div className="h-2 w-full rounded-full bg-white/5 overflow-hidden border border-white/10">
          <div
            className="h-full bg-gradient-to-r from-brand-blue via-teal-400 to-brand-purple transition-all duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </Card>

      {/* 5 Agent Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        {AGENTS.map((agent, index) => {
          const isDone = completedSteps > index;
          const isCurrent = completedSteps === index;
          const Icon = agent.icon;

          return (
            <Card
              key={agent.id}
              className={`p-4 transition-all duration-300 flex flex-col justify-between ${
                isDone
                  ? "border-green-500/30 bg-green-500/[0.03]"
                  : isCurrent
                  ? `${agent.borderAccent} bg-white/[0.04] ring-1 ring-white/10 shadow-lg`
                  : "opacity-60 bg-white/[0.01]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center ${
                      isDone
                        ? "bg-green-500/15 border-green-500/30 text-green-400"
                        : `${agent.bgAccent} ${agent.borderAccent} ${agent.accent}`
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>

                  {isDone ? (
                    <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-green-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Done
                    </span>
                  ) : isCurrent ? (
                    <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-brand-blue animate-pulse">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Scoring
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-gray-500">Queued</span>
                  )}
                </div>

                <p className="text-xs font-bold text-white">{agent.name}</p>
                <p className="text-[10px] font-mono text-gray-400 mt-0.5">{agent.role}</p>
                <p className="text-[11px] text-gray-400 mt-2 leading-relaxed line-clamp-3">
                  {agent.job}
                </p>
              </div>

              {/* Individual Progress Bar */}
              <div className="mt-4 pt-3 border-t border-white/5">
                <div className="h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      isDone ? "w-full bg-green-400" : isCurrent ? "w-3/4 bg-brand-blue animate-pulse" : "w-0"
                    }`}
                  />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Engine Log Lines Feed */}
      <Card className="p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-brand-blue" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300">
              Agent Evaluation Engine Feed
            </h3>
          </div>
          <span className="text-[10px] font-mono text-gray-500">Deterministic TS Engine</span>
        </div>

        <div className="p-3.5 rounded-xl bg-black/50 border border-white/5 font-mono text-xs text-blue-300/80 space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar">
          {logLines.map((line, idx) => (
            <p key={idx} className="flex items-start gap-2">
              <span className="text-gray-500 select-none">&gt;</span>
              <span>{line}</span>
            </p>
          ))}
          {completedSteps < AGENTS.length && (
            <p className="text-brand-blue animate-pulse flex items-center gap-2">
              <span className="text-gray-500 select-none">&gt;</span>
              <span>Evaluating agent scoring parameters...</span>
            </p>
          )}
        </div>
      </Card>

      {/* Skeletons where results will appear */}
      <div className="space-y-4 pt-2 opacity-40 pointer-events-none select-none">
        <p className="text-[11px] font-mono uppercase tracking-wider text-gray-400">
          Result placeholders assembling:
        </p>

        {/* Headline Skeleton */}
        <div className="p-5 rounded-2xl glass border border-white/10 space-y-3">
          <div className="flex justify-between items-center">
            <Skeleton className="w-48 h-5" />
            <Skeleton className="w-24 h-5" />
          </div>
          <Skeleton className="w-3/4 h-4" />
        </div>

        {/* 6 KPI Skeletons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="p-4 rounded-2xl glass border border-white/10 space-y-2">
              <Skeleton className="w-16 h-3" />
              <Skeleton className="w-24 h-6" />
              <Skeleton className="w-20 h-3" />
            </div>
          ))}
        </div>

        {/* Journey Skeleton */}
        <div className="p-5 rounded-2xl glass border border-white/10 space-y-3">
          <Skeleton className="w-32 h-4" />
          <Skeleton className="w-full h-14" />
        </div>
      </div>
    </div>
  );
}

