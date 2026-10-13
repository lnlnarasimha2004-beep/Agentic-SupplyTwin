import { createContext, ReactNode, useContext, useRef, useState, useCallback } from "react";
import { Edge, Node } from "reactflow";
import { toast } from "sonner";
import {
  DecisionResult,
  DecisionWeights,
  DEFAULT_WEIGHTS,
  NetworkImpactResult,
  normalizeWeights,
  runDecision,
  runNetworkImpact,
} from "../engine";
import { toGraph } from "../lib/toGraph";
import type { DisruptionScenario, SupplyChainData } from "../types/supply";
import {
  DecisionRecord,
  DecisionStatus,
  ReviewDecisionInput,
  DecisionSnapshot,
  submitForApproval,
  reviewDecisionRecord,
} from "../lib/decisionWorkflow";
import type { AuditEntry, AuditEventType } from "../lib/auditLog";

export type { DecisionRecord, DecisionStatus, ReviewDecisionInput, DecisionSnapshot };
export type { AuditEntry, AuditEventType };

interface GraphData {
  nodes: Node[];
  edges: Edge[];
}

type DataSource = "demo" | "upload" | null;

export interface RunHistoryItem {
  id: string;
  timestamp: number;
  scenarioId: string;
  scenarioName: string;
  destinationId: string;
  destinationName: string;
  weights: DecisionWeights;
  weightsSummary: string;
  bestRoute: string;
  deltaCost: number;
  deltaDays: number;
  retailersAffected: number;
  totalRetailers: number;
  decisionId: string;
  decisionStatus: DecisionStatus;
}

interface AppState {
  supplyData: SupplyChainData | null;
  dataSource: DataSource;
  simulationStatus: "idle" | "running" | "completed";
  originalGraph: GraphData | null;
  modifiedGraph: GraphData | null;
  destinationId: string;
  scenarioId: string;
  weights: DecisionWeights;
  decisionResult: DecisionResult | null;
  networkImpact: NetworkImpactResult | null;
  currentDecision: DecisionRecord | null;
  decisions: DecisionRecord[];
  decisionSnapshots: Record<string, DecisionSnapshot>;
  auditLog: AuditEntry[];
  customScenarios: DisruptionScenario[];
  runHistory: RunHistoryItem[];
  previewPathId: string | null;
  setDestinationId: (destinationId: string) => void;
  setScenarioId: (scenarioId: string) => void;
  setWeights: (weights: DecisionWeights) => void;
  setPreviewPathId: (pathId: string | null) => void;
  resetWeights: () => void;
  simulateAdHocScenario: (scenario: DisruptionScenario) => void;
  runSimulation: () => void;
  resetSimulation: () => void;
  loadSupplyData: (data: SupplyChainData, source: Exclude<DataSource, null>) => void;
  clearData: () => void;
  setOriginalGraph: (data: GraphData | null) => void;
  setModifiedGraph: (data: GraphData | null) => void;
  addCustomScenario: (scenario: DisruptionScenario) => void;
  rerunHistoryItem: (item: RunHistoryItem) => void;
  clearHistory: () => void;
  selectRetailer: (retailerId: string) => void;
  getDecision: (id: string) => DecisionRecord | undefined;
  getSnapshot: (id: string) => DecisionSnapshot | undefined;
  restoreRun: (id: string) => void;
  submitDecisionForApproval: (id?: string) => void;
  reviewDecision: (input: ReviewDecisionInput, id?: string) => { success: boolean; error?: string };
  logAuditEvent: (eventType: AuditEventType, details: string) => void;
  allScenarios: DisruptionScenario[];
}

const AppContext = createContext<AppState | undefined>(undefined);

const typeOf = (type: string) => type.trim().toLowerCase();

const firstRetailerId = (data: SupplyChainData) =>
  data.locations.find((location) => typeOf(location.type) === "retailer")?.id ??
  data.locations[0]?.id ??
  "";

const graphForDecision = (
  data: SupplyChainData,
  result: DecisionResult | null,
): GraphData => {
  const graph = toGraph(data);
  if (!result) return graph;

  const removedNodeIds = new Set(
    result.affectedAssets
      .filter((effect) => effect.kind === "removed_node")
      .map((effect) => effect.id),
  );
  const removedRouteIds = new Set(
    result.affectedAssets
      .filter((effect) => effect.kind === "removed_route")
      .map((effect) => effect.id),
  );
  const degradedRouteIds = new Set(
    result.affectedAssets
      .filter((effect) => effect.kind === "degraded_route")
      .map((effect) => effect.id),
  );
  const chosenRouteIds = new Set(result.disrupted?.routes.map((route) => route.route_id) ?? []);

  return {
    nodes: graph.nodes.map((node) => {
      if (!removedNodeIds.has(node.id)) return node;
      return {
        ...node,
        style: {
          ...node.style,
          background: "#111827",
          opacity: 0.25,
          border: "1px solid #EF4444",
        },
      };
    }),
    edges: graph.edges.map((edge) => {
      if (chosenRouteIds.has(edge.id)) {
        return {
          ...edge,
          animated: true,
          style: {
            ...edge.style,
            stroke: "#3b82f6",
            strokeWidth: 5,
            opacity: 1,
            filter: "drop-shadow(0 0 8px rgba(59, 130, 246, 0.8))",
          },
        };
      }
      if (removedRouteIds.has(edge.id)) {
        return {
          ...edge,
          animated: false,
          style: {
            ...edge.style,
            stroke: "#EF4444",
            strokeDasharray: "5,5",
            opacity: 0.18,
          },
        };
      }
      if (degradedRouteIds.has(edge.id)) {
        return {
          ...edge,
          style: {
            ...edge.style,
            stroke: "#F59E0B",
            strokeWidth: 3,
          },
        };
      }
      return {
        ...edge,
        style: {
          ...edge.style,
          opacity: result.disrupted ? 0.35 : 1,
        },
      };
    }),
  };
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [supplyData, setSupplyData] = useState<SupplyChainData | null>(null);
  const [dataSource, setDataSource] = useState<DataSource>(null);
  const [simulationStatus, setSimulationStatus] = useState<"idle" | "running" | "completed">("idle");
  const [originalGraph, setOriginalGraph] = useState<GraphData | null>(null);
  const [modifiedGraph, setModifiedGraph] = useState<GraphData | null>(null);
  const [destinationId, setDestinationId] = useState("");
  const [scenarioId, setScenarioId] = useState("none");
  const [weights, setWeightsState] = useState<DecisionWeights>(DEFAULT_WEIGHTS);
  const [decisionResult, setDecisionResult] = useState<DecisionResult | null>(null);
  const [networkImpact, setNetworkImpact] = useState<NetworkImpactResult | null>(null);
  const [currentDecision, setCurrentDecision] = useState<DecisionRecord | null>(null);
  const [decisions, setDecisions] = useState<DecisionRecord[]>([]);
  const [decisionSnapshots, setDecisionSnapshots] = useState<Record<string, DecisionSnapshot>>({});
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [customScenarios, setCustomScenarios] = useState<DisruptionScenario[]>([]);
  const [runHistory, setRunHistory] = useState<RunHistoryItem[]>([]);
  const [previewPathId, setPreviewPathId] = useState<string | null>(null);
  const historyCounterRef = useRef(0);
  const decisionCounterRef = useRef(0);
  const auditCounterRef = useRef(0);

  const getDecision = useCallback(
    (id: string) => decisions.find((d) => d.id === id),
    [decisions],
  );

  const getSnapshot = useCallback(
    (id: string) => decisionSnapshots[id],
    [decisionSnapshots],
  );

  const recordDecisionAndSnapshot = useCallback(
    (record: DecisionRecord, snapshot: DecisionSnapshot) => {
      setCurrentDecision(record);
      setDecisions((prev) => [record, ...prev.filter((d) => d.id !== record.id)].slice(0, 100));
      setDecisionSnapshots((prev) => {
        const next = { ...prev, [record.id]: snapshot };
        const keys = Object.keys(next);
        if (keys.length > 50) {
          const excess = keys.slice(0, keys.length - 50);
          excess.forEach((k) => delete next[k]);
        }
        return next;
      });
    },
    [],
  );

  const allScenarios = [
    ...(supplyData?.disruptionScenarios ?? []),
    ...customScenarios,
  ];

  const logAuditEvent = useCallback((eventType: AuditEventType, details: string) => {
    auditCounterRef.current += 1;
    const entry: AuditEntry = {
      id: `AUD-${String(auditCounterRef.current).padStart(4, "0")}`,
      timestamp: new Date().toISOString(),
      eventType,
      details,
    };
    setAuditLog((prev) => [entry, ...prev].slice(0, 500));
  }, []);

  const createDecisionRecord = (
    result: DecisionResult,
    impact: NetworkImpactResult,
    scenario: DisruptionScenario | null,
    destId: string,
    destName: string,
    weightsObj: DecisionWeights,
  ): DecisionRecord => {
    decisionCounterRef.current += 1;
    const decisionId = `DEC-${String(decisionCounterRef.current).padStart(3, "0")}`;
    const bestRoute = result.disrupted?.pathId ?? (result.feasible ? "N/A" : "No feasible route");

    return {
      id: decisionId,
      timestamp: Date.now(),
      scenario,
      scenarioId: scenario ? scenario.scenario_id : "none",
      scenarioName: scenario ? `${scenario.scenario_id}: ${scenario.name}` : "No disruption",
      destinationId: destId,
      destinationName: destName,
      weights: { ...weightsObj },
      bestRoute,
      deltas: {
        cost: result.deltaCost,
        days: result.deltaDays,
        costPct: result.deltaCostPct,
        daysPct: result.deltaDaysPct,
      },
      networkImpactSummary: {
        totalRetailers: impact.totalRetailers,
        retailersAffected: impact.retailersAffected,
        retailersAffectedRate: impact.retailersAffectedRate,
        estimatedWeeklyCostImpact: impact.estimatedWeeklyCostImpact,
        worstHitRetailer: impact.worstHitRetailer
          ? `${impact.worstHitRetailer.retailerName} (${impact.worstHitRetailer.retailerId})`
          : "None",
        shareOfCandidatePathsLost: impact.shareOfCandidatePathsLost,
      },
      status: "Draft",
      isLocked: false,
      decisionResult: result,
      networkImpactResult: impact,
    };
  };

  const setWeights = (nextWeights: DecisionWeights) => {
    setWeightsState(normalizeWeights(nextWeights));
  };

  const resetWeights = () => {
    setWeightsState(DEFAULT_WEIGHTS);
  };

  const addCustomScenario = (scenario: DisruptionScenario) => {
    if (customScenarios.length >= 20) {
      toast.error("Maximum 20 custom incidents reached for this session.");
      return;
    }
    setCustomScenarios((prev) => [...prev, scenario]);
    setScenarioId(scenario.scenario_id);
    logAuditEvent(
      "custom_incident_created",
      `Custom incident ${scenario.scenario_id}: "${scenario.name}" (${scenario.target_kind} ${scenario.effect})`,
    );
    toast.success(`Custom incident "${scenario.name}" added and selected.`);
  };

  const clearHistory = () => {
    setRunHistory([]);
    logAuditEvent("history_cleared", "Run history cleared by user");
    toast.success("Run history cleared.");
  };

  const submitDecisionForApproval = useCallback((targetId?: string) => {
    const target = targetId ? decisions.find((d) => d.id === targetId) : currentDecision;
    if (!target) return;
    const res = submitForApproval(target);
    if ("error" in res) {
      toast.error(res.error);
      return;
    }
    setDecisions((prev) =>
      prev.map((d) => (d.id === res.record.id ? res.record : d)),
    );
    if (currentDecision?.id === res.record.id) {
      setCurrentDecision(res.record);
    }
    setRunHistory((prev) =>
      prev.map((item) =>
        item.decisionId === res.record.id ? { ...item, decisionStatus: res.record.status } : item,
      ),
    );
    logAuditEvent("decision_submitted", `Decision ${res.record.id} submitted for approval`);
    toast.info(`Decision ${res.record.id} submitted for approval.`);
  }, [decisions, currentDecision, logAuditEvent]);

  const reviewDecision = useCallback((input: ReviewDecisionInput, targetId?: string): { success: boolean; error?: string } => {
    const target = targetId ? decisions.find((d) => d.id === targetId) : currentDecision;
    if (!target) return { success: false, error: "No active decision." };
    const res = reviewDecisionRecord(target, input);
    if ("error" in res) {
      return { success: false, error: res.error };
    }
    setDecisions((prev) =>
      prev.map((d) => (d.id === res.record.id ? res.record : d)),
    );
    if (currentDecision?.id === res.record.id) {
      setCurrentDecision(res.record);
    }
    setRunHistory((prev) =>
      prev.map((item) =>
        item.decisionId === res.record.id ? { ...item, decisionStatus: res.record.status } : item,
      ),
    );
    if (input.decision === "Approved") {
      logAuditEvent(
        "decision_approved",
        `Decision ${res.record.id} approved by ${res.record.reviewer}${res.record.comment ? `: "${res.record.comment}"` : ""}`,
      );
      toast.success(`Decision ${res.record.id} approved.`);
    } else {
      logAuditEvent(
        "decision_rejected",
        `Decision ${res.record.id} rejected by ${res.record.reviewer}${res.record.comment ? `: "${res.record.comment}"` : ""}`,
      );
      toast.error(`Decision ${res.record.id} rejected.`);
    }
    return { success: true };
  }, [decisions, currentDecision, logAuditEvent]);

  const restoreRun = useCallback((id: string) => {
    const target = decisions.find((d) => d.id === id);
    const snapshot = decisionSnapshots[id];
    if (!snapshot) {
      toast.error(`Snapshot for decision ${id} is not available.`);
      return;
    }
    setScenarioId(snapshot.scenario ? snapshot.scenario.scenario_id : "none");
    setDestinationId(snapshot.destinationId);
    setWeightsState(snapshot.weights);
    setDecisionResult(snapshot.decisionResult);
    setNetworkImpact(snapshot.networkImpact);
    if (target) {
      setCurrentDecision(target);
    }
    setSimulationStatus("completed");
    if (supplyData) {
      setModifiedGraph(graphForDecision(supplyData, snapshot.decisionResult));
    }
    setPreviewPathId(snapshot.decisionResult.disrupted?.pathId ?? null);
    toast.success(`Restored simulation results for ${id}.`);
  }, [decisions, decisionSnapshots, supplyData]);


  const selectRetailer = (retailerId: string) => {
    setDestinationId(retailerId);
    if (networkImpact && supplyData) {
      const found = networkImpact.retailers.find((r) => r.retailerId === retailerId);
      if (found) {
        setDecisionResult(found.decisionResult);
        setModifiedGraph(graphForDecision(supplyData, found.decisionResult));
        if (found.disruptedBestPath) {
          setPreviewPathId(found.disruptedBestPath.pathId);
        } else {
          setPreviewPathId(null);
        }
      }
    }
  };

  const runSimulation = () => {
    if (!supplyData || !destinationId) {
      toast.error("Load data and choose a destination before running.");
      return;
    }

    setSimulationStatus("running");
    setDecisionResult(null);
    setNetworkImpact(null);
    setCurrentDecision(null);
    setPreviewPathId(null);
    setModifiedGraph(originalGraph);

    window.setTimeout(() => {
      const scenario =
        scenarioId === "none"
          ? null
          : allScenarios.find((candidate) => candidate.scenario_id === scenarioId) ?? null;

      const result = runDecision({
        data: supplyData,
        scenario,
        destinationId,
        weights,
      });

      const impact = runNetworkImpact({
        data: supplyData,
        scenario,
        weights,
      });

      setDecisionResult(result);
      setNetworkImpact(impact);
      setModifiedGraph(graphForDecision(supplyData, result));
      setSimulationStatus("completed");

      // Record in run history & decision record
      const destNode = supplyData.locations.find((l) => l.id === destinationId);
      const destName = destNode ? `${destNode.name} (${destNode.id})` : destinationId;
      const weightsSummary = `C:${Math.round(weights.cost * 100)}% T:${Math.round(weights.time * 100)}% R:${Math.round(weights.risk * 100)}% Rel:${Math.round(weights.reliability * 100)}%`;
      const bestRoute = result.disrupted?.pathId ?? (result.feasible ? "N/A" : "No feasible route");

      const record = createDecisionRecord(
        result,
        impact,
        scenario,
        destinationId,
        destName,
        weights,
      );
      recordDecisionAndSnapshot(record, {
        decisionResult: result,
        networkImpact: impact,
        scenario,
        destinationId,
        weights: { ...weights },
      });

      historyCounterRef.current += 1;
      const historyItem: RunHistoryItem = {
        id: `run-${Date.now()}-${historyCounterRef.current}`,
        timestamp: Date.now(),
        scenarioId: scenario ? scenario.scenario_id : "none",
        scenarioName: scenario ? `${scenario.scenario_id}: ${scenario.name}` : "No disruption",
        destinationId,
        destinationName: destName,
        weights: { ...weights },
        weightsSummary,
        bestRoute,
        deltaCost: result.deltaCost,
        deltaDays: result.deltaDays,
        retailersAffected: impact.retailersAffected,
        totalRetailers: impact.totalRetailers,
        decisionId: record.id,
        decisionStatus: record.status,
      };

      setRunHistory((prev) => [historyItem, ...prev].slice(0, 20));
      logAuditEvent(
        "scenario_run",
        `Simulated scenario ${scenario ? scenario.scenario_id : "none"} (${scenario ? scenario.name : "No disruption"}) for destination ${destName}`,
      );
    }, 600);
  };

  const rerunHistoryItem = (item: RunHistoryItem) => {
    if (!supplyData) return;
    setScenarioId(item.scenarioId);
    setDestinationId(item.destinationId);
    setWeightsState(item.weights);

    setSimulationStatus("running");
    setDecisionResult(null);
    setNetworkImpact(null);
    setCurrentDecision(null);
    setPreviewPathId(null);
    setModifiedGraph(originalGraph);

    window.setTimeout(() => {
      const scenario =
        item.scenarioId === "none"
          ? null
          : allScenarios.find((c) => c.scenario_id === item.scenarioId) ?? null;

      const result = runDecision({
        data: supplyData,
        scenario,
        destinationId: item.destinationId,
        weights: item.weights,
      });

      const impact = runNetworkImpact({
        data: supplyData,
        scenario,
        weights: item.weights,
      });

      setDecisionResult(result);
      setNetworkImpact(impact);
      setModifiedGraph(graphForDecision(supplyData, result));
      setSimulationStatus("completed");

      const destNode = supplyData.locations.find((l) => l.id === item.destinationId);
      const destName = destNode ? `${destNode.name} (${destNode.id})` : item.destinationId;
      const bestRoute = result.disrupted?.pathId ?? (result.feasible ? "N/A" : "No feasible route");

      const record = createDecisionRecord(
        result,
        impact,
        scenario,
        item.destinationId,
        destName,
        item.weights,
      );
      recordDecisionAndSnapshot(record, {
        decisionResult: result,
        networkImpact: impact,
        scenario,
        destinationId: item.destinationId,
        weights: { ...item.weights },
      });

      historyCounterRef.current += 1;
      const historyItem: RunHistoryItem = {
        id: `run-${Date.now()}-${historyCounterRef.current}`,
        timestamp: Date.now(),
        scenarioId: item.scenarioId,
        scenarioName: item.scenarioName,
        destinationId: item.destinationId,
        destinationName: destName,
        weights: { ...item.weights },
        weightsSummary: item.weightsSummary,
        bestRoute,
        deltaCost: result.deltaCost,
        deltaDays: result.deltaDays,
        retailersAffected: impact.retailersAffected,
        totalRetailers: impact.totalRetailers,
        decisionId: record.id,
        decisionStatus: record.status,
      };

      setRunHistory((prev) => [historyItem, ...prev].slice(0, 20));
      logAuditEvent(
        "scenario_run",
        `Simulated scenario ${item.scenarioId} (${item.scenarioName}) for destination ${destName} via re-run`,
      );
    }, 600);
  };

  const simulateAdHocScenario = (scenario: DisruptionScenario) => {
    if (!supplyData || !destinationId) {
      toast.error("Load data and choose a destination before simulating an outage.");
      return;
    }

    setScenarioId(scenario.scenario_id);
    setSimulationStatus("running");
    setDecisionResult(null);
    setNetworkImpact(null);
    setCurrentDecision(null);
    setPreviewPathId(null);
    setModifiedGraph(originalGraph);

    window.setTimeout(() => {
      const result = runDecision({
        data: supplyData,
        scenario,
        destinationId,
        weights,
      });

      const impact = runNetworkImpact({
        data: supplyData,
        scenario,
        weights,
      });

      setDecisionResult(result);
      setNetworkImpact(impact);
      setModifiedGraph(graphForDecision(supplyData, result));
      setSimulationStatus("completed");

      const destNode = supplyData.locations.find((l) => l.id === destinationId);
      const destName = destNode ? `${destNode.name} (${destNode.id})` : destinationId;
      const weightsSummary = `C:${Math.round(weights.cost * 100)}% T:${Math.round(weights.time * 100)}% R:${Math.round(weights.risk * 100)}% Rel:${Math.round(weights.reliability * 100)}%`;
      const bestRoute = result.disrupted?.pathId ?? (result.feasible ? "N/A" : "No feasible route");

      const record = createDecisionRecord(
        result,
        impact,
        scenario,
        destinationId,
        destName,
        weights,
      );
      recordDecisionAndSnapshot(record, {
        decisionResult: result,
        networkImpact: impact,
        scenario,
        destinationId,
        weights: { ...weights },
      });

      historyCounterRef.current += 1;
      const historyItem: RunHistoryItem = {
        id: `run-${Date.now()}-${historyCounterRef.current}`,
        timestamp: Date.now(),
        scenarioId: scenario.scenario_id,
        scenarioName: `${scenario.scenario_id}: ${scenario.name}`,
        destinationId,
        destinationName: destName,
        weights: { ...weights },
        weightsSummary,
        bestRoute,
        deltaCost: result.deltaCost,
        deltaDays: result.deltaDays,
        retailersAffected: impact.retailersAffected,
        totalRetailers: impact.totalRetailers,
        decisionId: record.id,
        decisionStatus: record.status,
      };

      setRunHistory((prev) => [historyItem, ...prev].slice(0, 20));
      logAuditEvent(
        "scenario_run",
        `Simulated ad-hoc outage ${scenario.scenario_id} (${scenario.name}) for destination ${destName}`,
      );
    }, 600);
  };

  const resetSimulation = () => {
    setSimulationStatus("idle");
    setDecisionResult(null);
    setNetworkImpact(null);
    setCurrentDecision(null);
    setPreviewPathId(null);
    setModifiedGraph(originalGraph);
  };

  const loadSupplyData = (
    data: SupplyChainData,
    source: Exclude<DataSource, null>,
  ) => {
    const graph = toGraph(data);
    setSupplyData(data);
    setDataSource(source);
    setSimulationStatus("idle");
    setOriginalGraph(graph);
    setModifiedGraph(graph);
    setDestinationId(firstRetailerId(data));
    setScenarioId("none");
    setWeightsState(DEFAULT_WEIGHTS);
    setDecisionResult(null);
    setNetworkImpact(null);
    setCurrentDecision(null);
    setPreviewPathId(null);
    setCustomScenarios([]);
    setRunHistory([]);
    setDecisions([]);
    setDecisionSnapshots({});
    logAuditEvent(
      "dataset_loaded",
      `Loaded ${source} dataset (${data.locations.length} locations, ${data.routes.length} routes, ${data.disruptionScenarios.length} scenarios)`,
    );
  };

  const clearData = () => {
    setSupplyData(null);
    setDataSource(null);
    setSimulationStatus("idle");
    setOriginalGraph(null);
    setModifiedGraph(null);
    setDestinationId("");
    setScenarioId("none");
    setWeightsState(DEFAULT_WEIGHTS);
    setDecisionResult(null);
    setNetworkImpact(null);
    setCurrentDecision(null);
    setPreviewPathId(null);
    setCustomScenarios([]);
    setRunHistory([]);
    setDecisions([]);
    setDecisionSnapshots({});
    logAuditEvent("dataset_cleared", "Supply chain dataset cleared by user");
  };

  return (
    <AppContext.Provider
      value={{
        supplyData,
        dataSource,
        simulationStatus,
        originalGraph,
        modifiedGraph,
        destinationId,
        scenarioId,
        weights,
        decisionResult,
        networkImpact,
        currentDecision,
        decisions,
        decisionSnapshots,
        auditLog,
        customScenarios,
        runHistory,
        previewPathId,
        setDestinationId,
        setScenarioId,
        setWeights,
        setPreviewPathId,
        resetWeights,
        simulateAdHocScenario,
        runSimulation,
        resetSimulation,
        loadSupplyData,
        clearData,
        setOriginalGraph,
        setModifiedGraph,
        addCustomScenario,
        rerunHistoryItem,
        clearHistory,
        selectRetailer,
        getDecision,
        getSnapshot,
        restoreRun,
        submitDecisionForApproval,
        reviewDecision,
        logAuditEvent,
        allScenarios,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useAppContext must be used within an AppProvider");
  }
  return context;
}

