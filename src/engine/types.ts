import type { DisruptionScenario, LocationNode, Route, SupplyChainData } from "../types/supply";

export type DecisionWeights = {
  cost: number;
  time: number;
  risk: number;
  reliability: number;
};

export type AppliedEffect = {
  kind: "removed_node" | "removed_route" | "degraded_route";
  id: string;
  description: string;
};

export type ModifiedNetwork = {
  data: SupplyChainData;
  effects: AppliedEffect[];
};

export type PathCandidate = {
  nodeIds: string[];
  routes: Route[];
};

export type PathMetrics = {
  totalCost: number;
  totalDays: number;
  pathRisk: number;
  pathReliability: number;
  minCapacity: number;
  hops: number;
  modesUsed: string[];
  supplier: LocationNode;
};

export type CandidatePath = PathCandidate & {
  pathId: string;
  metrics: PathMetrics;
  warning?: string;
};

export type AgentScore = {
  score: number;
  rationale: string;
  veto?: string;
};

export type CandidateScores = {
  logistics: AgentScore;
  procurement: AgentScore;
  finance: AgentScore;
  risk: AgentScore;
};

export type RankedCandidate = CandidatePath & {
  agentScores: CandidateScores;
  weightedScore: number;
  status: "Optimal" | "Viable" | "Vetoed";
};

export type EnumerationResult = {
  paths: CandidatePath[];
  capped: boolean;
};

export type DecisionResult = {
  feasible: boolean;
  explanation: string;
  baseline: RankedCandidate | null;
  disrupted: RankedCandidate | null;
  rankedCandidates: RankedCandidate[];
  deltaCost: number;
  deltaDays: number;
  deltaCostPct: number;
  deltaDaysPct: number;
  affectedAssets: AppliedEffect[];
  baselineCandidatesLost: number;
  decisionMargin: {
    gap: number;
    viableCandidates: number;
  };
  log: string[];
  facts: {
    bestRoute?: string;
    runnerUpRoute?: string;
    bestCost?: number;
    runnerUpCost?: number;
    costDifference?: number;
    bestDays?: number;
    runnerUpDays?: number;
    daysDifference?: number;
    bestRisk?: number;
    runnerUpRisk?: number;
    riskDifference?: number;
  };
  network: SupplyChainData;
  scenario: DisruptionScenario | null;
  weights: DecisionWeights;
};

export type BaselineReferences = {
  refCost: number;
  refDays: number;
  refHops?: number;
  maxCapacity?: number;
};

export type AgentContext = {
  allCandidates: CandidatePath[];
  offlineSupplierIds: Set<string>;
  references?: BaselineReferences;
};
