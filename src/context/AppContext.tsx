import { createContext, ReactNode, useContext, useRef, useState } from "react";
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
  const [customScenarios, setCustomScenarios] = useState<DisruptionScenario[]>([]);
  const [runHistory, setRunHistory] = useState<RunHistoryItem[]>([]);
  const [previewPathId, setPreviewPathId] = useState<string | null>(null);
  const historyCounterRef = useRef(0);

  const allScenarios = [
    ...(supplyData?.disruptionScenarios ?? []),
    ...customScenarios,
  ];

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
    toast.success(`Custom incident "${scenario.name}" added and selected.`);
  };

  const clearHistory = () => {
    setRunHistory([]);
    toast.success("Run history cleared.");
  };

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

      // Record in run history
      const destNode = supplyData.locations.find((l) => l.id === destinationId);
      const destName = destNode ? `${destNode.name} (${destNode.id})` : destinationId;
      const weightsSummary = `C:${Math.round(weights.cost * 100)}% T:${Math.round(weights.time * 100)}% R:${Math.round(weights.risk * 100)}% Rel:${Math.round(weights.reliability * 100)}%`;
      const bestRoute = result.disrupted?.pathId ?? (result.feasible ? "N/A" : "No feasible route");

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
      };

      setRunHistory((prev) => [historyItem, ...prev].slice(0, 20));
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
      historyCounterRef.current += 1;
      const historyItem: RunHistoryItem = {
        id: `run-${Date.now()}-${historyCounterRef.current}`,
        timestamp: Date.now(),
        scenarioId: item.scenarioId,
        scenarioName: item.scenarioName,
        destinationId: item.destinationId,
        destinationName: destNode ? `${destNode.name} (${destNode.id})` : item.destinationId,
        weights: { ...item.weights },
        weightsSummary: item.weightsSummary,
        bestRoute: result.disrupted?.pathId ?? (result.feasible ? "N/A" : "No feasible route"),
        deltaCost: result.deltaCost,
        deltaDays: result.deltaDays,
        retailersAffected: impact.retailersAffected,
        totalRetailers: impact.totalRetailers,
      };

      setRunHistory((prev) => [historyItem, ...prev].slice(0, 20));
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
      };

      setRunHistory((prev) => [historyItem, ...prev].slice(0, 20));
    }, 600);
  };

  const resetSimulation = () => {
    setSimulationStatus("idle");
    setDecisionResult(null);
    setNetworkImpact(null);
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
    setPreviewPathId(null);
    setCustomScenarios([]);
    setRunHistory([]);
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
    setPreviewPathId(null);
    setCustomScenarios([]);
    setRunHistory([]);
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

