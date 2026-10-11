import { createContext, ReactNode, useContext, useState } from "react";
import { Edge, Node } from "reactflow";
import { toast } from "sonner";
import {
  DecisionResult,
  DecisionWeights,
  DEFAULT_WEIGHTS,
  normalizeWeights,
  runDecision,
} from "../engine";
import { toGraph } from "../lib/toGraph";
import type { DisruptionScenario, SupplyChainData } from "../types/supply";

interface GraphData {
  nodes: Node[];
  edges: Edge[];
}

type DataSource = "demo" | "upload" | null;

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
  const [previewPathId, setPreviewPathId] = useState<string | null>(null);

  const setWeights = (nextWeights: DecisionWeights) => {
    setWeightsState(normalizeWeights(nextWeights));
  };

  const resetWeights = () => {
    setWeightsState(DEFAULT_WEIGHTS);
  };

  const runSimulation = () => {
    if (!supplyData || !destinationId) {
      toast.error("Load data and choose a destination before running.");
      return;
    }

    setSimulationStatus("running");
    setDecisionResult(null);
    setPreviewPathId(null);
    setModifiedGraph(originalGraph);

    window.setTimeout(() => {
      const scenario =
        scenarioId === "none"
          ? null
          : supplyData.disruptionScenarios.find(
              (candidate) => candidate.scenario_id === scenarioId,
            ) ?? null;
      const result = runDecision({
        data: supplyData,
        scenario,
        destinationId,
        weights,
      });

      setDecisionResult(result);
      setModifiedGraph(graphForDecision(supplyData, result));
      setSimulationStatus("completed");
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
    setPreviewPathId(null);
    setModifiedGraph(originalGraph);

    window.setTimeout(() => {
      const result = runDecision({
        data: supplyData,
        scenario,
        destinationId,
        weights,
      });

      setDecisionResult(result);
      setModifiedGraph(graphForDecision(supplyData, result));
      setSimulationStatus("completed");
    }, 600);
  };

  const resetSimulation = () => {
    setSimulationStatus("idle");
    setDecisionResult(null);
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
    setPreviewPathId(null);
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
    setPreviewPathId(null);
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
