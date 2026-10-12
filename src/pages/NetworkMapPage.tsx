import React, { useState, useMemo, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  MapPin,
  Network,
  Maximize2,
  Minimize2,
  Play,
  Filter,
  Search,
  X,
  ChevronDown,
  Layers,
  ArrowRight,
  ShieldAlert,
  AlertTriangle,
  Boxes,
  Truck,
  CheckCircle2,
  Eye,
  FileText,
} from "lucide-react";
import { ReactFlow, Background, Controls, Node as FlowNode, Edge as FlowEdge } from "reactflow";
import "reactflow/dist/style.css";

import {
  Drawer,
  StatusBadge,
  DataTable,
  type ColumnDef,
} from "../components/ui";
import MapView, { type MapLayerFilters } from "../components/MapView";
import ActionPlanView from "../components/ActionPlanView";
import { useAppContext } from "../context/AppContext";
import { decisionStatusTone } from "../lib/dashboardMetrics";
import type { LocationNode, Route, DisruptionScenario } from "../types/supply";

const TYPE_COLORS: Record<string, string> = {
  supplier: "#22c55e",
  port: "#14b8a6",
  factory: "#0ea5e9",
  warehouse: "#a855f7",
  retailer: "#f97316",
};

export default function NetworkMapPage() {
  const navigate = useNavigate();
  const {
    supplyData,
    destinationId,
    setDestinationId,
    scenarioId,
    setScenarioId,
    weights,
    runSimulation,
    simulationStatus,
    decisionResult,
    networkImpact,
    currentDecision,
    allScenarios,
    simulateAdHocScenario,
    originalGraph,
    modifiedGraph,
  } = useAppContext();

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // View mode
  const [viewMode, setViewMode] = useState<"map" | "graph">("map");
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Panels & overlays
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [actionPlanOpen, setActionPlanOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchSuggestionsOpen, setSearchSuggestionsOpen] = useState(false);
  const [flyToCoords, setFlyToCoords] = useState<[number, number] | null>(null);

  // Selection inspection
  const [selectedNode, setSelectedNode] = useState<LocationNode | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);

  // Layer filters
  const [layerFilters, setLayerFilters] = useState<MapLayerFilters>({
    nodeTypes: {
      supplier: true,
      port: true,
      factory: true,
      warehouse: true,
      retailer: true,
    },
    routeModes: {
      sea: true,
      air: true,
      road: true,
      rail: true,
    },
    onlyChosenPath: false,
    onlyAffectedAssets: false,
    showNodeLabels: false,
  });

  const isRunning = simulationStatus === "running";

  // Retailer node list
  const retailerLocations = useMemo(
    () =>
      (supplyData?.locations ?? []).filter(
        (l) => l.type.trim().toLowerCase() === "retailer",
      ),
    [supplyData],
  );

  // Set of offline / removed nodes and routes
  const removedNodeIds = useMemo(
    () =>
      new Set(
        decisionResult?.affectedAssets
          .filter((a) => a.kind === "removed_node")
          .map((a) => a.id) ?? [],
      ),
    [decisionResult],
  );

  const removedRouteIds = useMemo(
    () =>
      new Set(
        decisionResult?.affectedAssets
          .filter((a) => a.kind === "removed_route")
          .map((a) => a.id) ?? [],
      ),
    [decisionResult],
  );

  const degradedRouteIds = useMemo(
    () =>
      new Set(
        decisionResult?.affectedAssets
          .filter((a) => a.kind === "degraded_route")
          .map((a) => a.id) ?? [],
      ),
    [decisionResult],
  );

  const chosenRouteIds = useMemo(
    () => new Set(decisionResult?.disrupted?.routes.map((r) => r.route_id) ?? []),
    [decisionResult],
  );

  // Search filtered nodes
  const matchingNodes = useMemo(() => {
    if (!searchQuery.trim() || !supplyData) return [];
    const q = searchQuery.toLowerCase();
    return supplyData.locations.filter(
      (loc) =>
        loc.name.toLowerCase().includes(q) ||
        loc.id.toLowerCase().includes(q) ||
        loc.city.toLowerCase().includes(q) ||
        loc.type.toLowerCase().includes(q),
    );
  }, [searchQuery, supplyData]);

  // Connected routes for selected node
  const connectedRoutes = useMemo(() => {
    if (!selectedNode || !supplyData) return [];
    return supplyData.routes.filter(
      (r) => r.from_id === selectedNode.id || r.to_id === selectedNode.id,
    );
  }, [selectedNode, supplyData]);

  // Retailer impact details if selected node is a retailer
  const selectedRetailerImpact = useMemo(() => {
    if (!selectedNode || !networkImpact) return null;
    return (
      networkImpact.retailers.find((r) => r.retailerId === selectedNode.id) ??
      null
    );
  }, [selectedNode, networkImpact]);

  // Fullscreen listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  // Keyboard shortcuts: '/' focuses search, 'Escape' closes drawer/filters
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        setFiltersOpen(true);
        setTimeout(() => {
          searchInputRef.current?.focus();
        }, 50);
      } else if (e.key === "Escape") {
        setSelectedNode(null);
        setSelectedRoute(null);
        setSearchSuggestionsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleSelectNode = (node: LocationNode) => {
    setSelectedRoute(null);
    setSelectedNode(node);
    if (Number.isFinite(node.lat) && Number.isFinite(node.lng)) {
      setFlyToCoords([node.lat, node.lng]);
    }
  };

  const handleSelectRoute = (route: Route) => {
    setSelectedNode(null);
    setSelectedRoute(route);
  };

  const handleDeselect = () => {
    setSelectedNode(null);
    setSelectedRoute(null);
  };

  const handleSearchSelect = (node: LocationNode) => {
    setSearchQuery(node.name);
    setSearchSuggestionsOpen(false);
    handleSelectNode(node);
  };

  // Connected routes table columns
  const routeColumns: ColumnDef<Route>[] = [
    {
      key: "direction",
      header: "Direction",
      render: (r) => {
        const isInbound = r.to_id === selectedNode?.id;
        return (
          <span
            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
              isInbound
                ? "bg-teal-500/10 text-teal-300 border border-teal-500/20"
                : "bg-blue-500/10 text-blue-300 border border-blue-500/20"
            }`}
          >
            {isInbound ? "INBOUND" : "OUTBOUND"}
          </span>
        );
      },
    },
    {
      key: "peer",
      header: "Endpoint",
      render: (r) => {
        const peerId = r.to_id === selectedNode?.id ? r.from_id : r.to_id;
        const peerNode = supplyData?.locations.find((l) => l.id === peerId);
        return (
          <div className="text-xs">
            <span className="font-bold text-white block">
              {peerNode ? peerNode.name : peerId}
            </span>
            <span className="text-[10px] text-gray-400 font-mono">({peerId})</span>
          </div>
        );
      },
    },
    {
      key: "mode",
      header: "Mode",
      render: (r) => (
        <span className="text-[11px] font-medium text-gray-300 uppercase">
          {r.mode}
        </span>
      ),
    },
    {
      key: "transit",
      header: "Transit",
      render: (r) => (
        <span className="text-xs font-mono text-gray-300">
          {r.transit_days}d
        </span>
      ),
    },
    {
      key: "cost",
      header: "Cost",
      render: (r) => (
        <span className="text-xs font-mono text-gray-300">
          ${r.cost_usd_per_batch.toLocaleString()}
        </span>
      ),
    },
  ];

  // Graph nodes and edges for ReactFlow
  const graphData = useMemo(() => {
    return modifiedGraph ?? originalGraph;
  }, [modifiedGraph, originalGraph]);

  const flowNodes: FlowNode[] = useMemo(() => {
    if (!graphData?.nodes) return [];
    if (!searchQuery.trim()) return graphData.nodes;
    const q = searchQuery.toLowerCase();
    return graphData.nodes.map((n) => {
      const match =
        (n.data?.label as string)?.toLowerCase().includes(q) ||
        n.id.toLowerCase().includes(q);
      return {
        ...n,
        className: `${n.className || ""} ${
          match
            ? "!ring-2 !ring-brand-blue !ring-offset-2 !ring-offset-black !scale-110 z-50"
            : "!opacity-20"
        }`,
      };
    });
  }, [graphData, searchQuery]);

  const flowEdges: FlowEdge[] = useMemo(() => {
    return graphData?.edges ?? [];
  }, [graphData]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[calc(100dvh-64px)] overflow-hidden bg-neutral-950 flex flex-col select-none"
    >
      {/* 1. TOP-CENTER FLOATING SCENARIO BAR */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[400] max-w-[96vw] pointer-events-auto">
        <div className="glass border border-white/10 rounded-2xl px-3 py-2 shadow-2xl flex items-center gap-2 sm:gap-3 flex-wrap justify-center backdrop-blur-xl">
          {/* Scenario Selector Chip */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/5 border border-white/10 text-xs text-white">
            <span className="text-[10px] uppercase font-bold text-gray-400">
              Scenario:
            </span>
            <select
              value={scenarioId}
              onChange={(e) => setScenarioId(e.target.value)}
              disabled={isRunning}
              className="bg-transparent text-white font-bold text-xs focus:outline-none cursor-pointer max-w-[130px] sm:max-w-[180px] truncate"
            >
              {allScenarios.map((sc) => (
                <option
                  key={sc.scenario_id}
                  value={sc.scenario_id}
                  className="bg-gray-900 text-white"
                >
                  {sc.name}{sc.scenario_id ? ` (${sc.scenario_id})` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Destination Selector Chip */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/5 border border-white/10 text-xs text-white">
            <span className="text-[10px] uppercase font-bold text-gray-400">
              Destination:
            </span>
            <select
              value={destinationId}
              onChange={(e) => setDestinationId(e.target.value)}
              disabled={isRunning}
              className="bg-transparent text-white font-bold text-xs focus:outline-none cursor-pointer max-w-[120px] sm:max-w-[150px] truncate"
            >
              {retailerLocations.map((ret) => (
                <option
                  key={ret.id}
                  value={ret.id}
                  className="bg-gray-900 text-white"
                >
                  {ret.name} ({ret.id})
                </option>
              ))}
            </select>
          </div>

          {/* Weights Summary Chip */}
          <div className="hidden lg:flex items-center gap-2 px-2.5 py-1 rounded-xl bg-white/5 border border-white/10 text-[11px] font-mono text-gray-300">
            <span>
              <strong className="text-brand-blue font-bold">C:</strong>
              {(weights.cost * 100).toFixed(0)}%
            </span>
            <span>
              <strong className="text-brand-purple font-bold">T:</strong>
              {(weights.time * 100).toFixed(0)}%
            </span>
            <span>
              <strong className="text-amber-400 font-bold">R:</strong>
              {(weights.risk * 100).toFixed(0)}%
            </span>
          </div>

          {/* Map vs Graph Toggle */}
          <div className="flex items-center bg-white/5 border border-white/10 rounded-xl p-0.5">
            <button
              onClick={() => setViewMode("map")}
              aria-label="Map View"
              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === "map"
                  ? "bg-brand-blue text-white shadow-sm"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Map</span>
            </button>
            <button
              onClick={() => setViewMode("graph")}
              aria-label="Graph View"
              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === "graph"
                  ? "bg-brand-blue text-white shadow-sm"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Graph</span>
            </button>
          </div>

          {/* Fullscreen Button */}
          <button
            onClick={toggleFullscreen}
            aria-label="Toggle Fullscreen"
            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white transition-colors cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>

          {/* Run Simulation Button */}
          <button
            onClick={() => {
              runSimulation();
              navigate("/app/simulate");
            }}
            disabled={isRunning || !supplyData}
            className="px-3.5 py-1.5 rounded-xl bg-brand-blue hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-brand-blue/20 cursor-pointer"
          >
            {isRunning ? (
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
            <span>{isRunning ? "Running..." : "Simulate"}</span>
          </button>
        </div>
      </div>

      {/* 2. LEFT "LAYERS & FILTERS" PANEL (COLLAPSIBLE) */}
      <div className="absolute top-16 sm:top-20 left-3 sm:left-4 z-[400] flex flex-col items-start pointer-events-auto">
        <button
          onClick={() => setFiltersOpen(!filtersOpen)}
          aria-expanded={filtersOpen}
          aria-label="Toggle layers and filters panel"
          className="px-3 py-2 rounded-xl glass border border-white/10 text-xs font-bold text-gray-200 hover:text-white flex items-center gap-2 shadow-xl backdrop-blur-md cursor-pointer transition-colors"
        >
          <Layers className="w-4 h-4 text-brand-blue" />
          <span>Layers & Filters</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-gray-400 transition-transform ${
              filtersOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {filtersOpen && (
          <div className="mt-2 w-72 sm:w-80 max-h-[calc(100dvh-200px)] overflow-y-auto glass border border-white/10 rounded-2xl p-4 shadow-2xl backdrop-blur-2xl space-y-4">
            {/* Search Input with quick key shortcut */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-3 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchSuggestionsOpen(true);
                }}
                onFocus={() => setSearchSuggestionsOpen(true)}
                placeholder="Search nodes (press /)..."
                className="w-full pl-8 pr-7 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-brand-blue"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-2.5 text-gray-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Suggestions Dropdown */}
              {searchSuggestionsOpen && matchingNodes.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-neutral-900 border border-white/15 rounded-xl shadow-2xl z-50 p-1">
                  {matchingNodes.slice(0, 6).map((node) => (
                    <button
                      key={node.id}
                      onClick={() => handleSearchSelect(node)}
                      className="w-full text-left p-2 rounded-lg hover:bg-white/10 transition-colors flex items-center justify-between text-xs cursor-pointer"
                    >
                      <div>
                        <span className="font-bold text-white block">
                          {node.name}
                        </span>
                        <span className="text-[10px] text-gray-400 font-mono">
                          {node.id} &bull; {node.city}, {node.country}
                        </span>
                      </div>
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded uppercase"
                        style={{
                          backgroundColor: `${TYPE_COLORS[node.type.toLowerCase()] ?? "#64748b"}20`,
                          color: TYPE_COLORS[node.type.toLowerCase()] ?? "#cbd5e1",
                        }}
                      >
                        {node.type}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Node Types Toggle */}
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-2">
                Facility Types
              </span>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                {[
                  { key: "supplier", label: "Suppliers", color: "bg-green-500" },
                  { key: "port", label: "Ports", color: "bg-teal-500" },
                  { key: "factory", label: "Factories", color: "bg-sky-500" },
                  { key: "warehouse", label: "Warehouses", color: "bg-purple-500" },
                  { key: "retailer", label: "Retailers", color: "bg-orange-500" },
                ].map((type) => {
                  const active =
                    layerFilters.nodeTypes?.[type.key] ?? true;
                  return (
                    <button
                      key={type.key}
                      onClick={() =>
                        setLayerFilters((prev) => ({
                          ...prev,
                          nodeTypes: {
                            ...prev.nodeTypes,
                            [type.key]: !active,
                          },
                        }))
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-left flex items-center gap-2 transition-all cursor-pointer ${
                        active
                          ? "bg-white/10 border-white/20 text-white"
                          : "bg-white/5 border-transparent text-gray-500"
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${type.color}`} />
                      <span>{type.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Route Modes Toggle */}
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-2">
                Transport Modes
              </span>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                {[
                  { key: "sea", label: "Maritime" },
                  { key: "air", label: "Air Cargo" },
                  { key: "road", label: "Road Freight" },
                  { key: "rail", label: "Intermodal Rail" },
                ].map((mode) => {
                  const active =
                    layerFilters.routeModes?.[mode.key] ?? true;
                  return (
                    <button
                      key={mode.key}
                      onClick={() =>
                        setLayerFilters((prev) => ({
                          ...prev,
                          routeModes: {
                            ...prev.routeModes,
                            [mode.key]: !active,
                          },
                        }))
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between transition-all cursor-pointer ${
                        active
                          ? "bg-white/10 border-white/20 text-white"
                          : "bg-white/5 border-transparent text-gray-500"
                      }`}
                    >
                      <span>{mode.label}</span>
                      <span className="text-[10px] uppercase font-mono text-gray-400">
                        {active ? "ON" : "OFF"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Highlight Filters */}
            <div className="pt-2 border-t border-white/10 space-y-2">
              <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">
                Display Options
              </span>

              <label className="flex items-center gap-2.5 text-xs text-gray-300 hover:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(layerFilters.onlyChosenPath)}
                  onChange={(e) =>
                    setLayerFilters((prev) => ({
                      ...prev,
                      onlyChosenPath: e.target.checked,
                    }))
                  }
                  className="rounded bg-white/5 border-white/20 text-brand-blue focus:ring-brand-blue"
                />
                <span>Chosen pathway only</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-gray-300 hover:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(layerFilters.onlyAffectedAssets)}
                  onChange={(e) =>
                    setLayerFilters((prev) => ({
                      ...prev,
                      onlyAffectedAssets: e.target.checked,
                    }))
                  }
                  className="rounded bg-white/5 border-white/20 text-brand-blue focus:ring-brand-blue"
                />
                <span>Affected assets only</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-gray-300 hover:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(layerFilters.showNodeLabels)}
                  onChange={(e) =>
                    setLayerFilters((prev) => ({
                      ...prev,
                      showNodeLabels: e.target.checked,
                    }))
                  }
                  className="rounded bg-white/5 border-white/20 text-brand-blue focus:ring-brand-blue"
                />
                <span>Always show facility labels</span>
              </label>
            </div>

            {/* Map Legend */}
            <div className="pt-2 border-t border-white/10 text-[11px] text-gray-400 space-y-1.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block">
                Visual Legend
              </span>
              <div className="flex items-center gap-2">
                <span className="w-3 h-0.5 bg-brand-blue rounded" />
                <span>Optimal Chosen Route</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-0.5 bg-red-500 rounded border-dashed" />
                <span>Corridor Offline / Removed</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-0.5 bg-amber-400 rounded" />
                <span>Corridor Congested / Degraded</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                <span>Node Disrupted / Offline</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. MAIN WORKSPACE VIEWPORT (MAP OR GRAPH) */}
      <div className="flex-1 w-full h-full relative">
        {viewMode === "map" ? (
          <MapView
            fullscreen={isFullscreen}
            layerFilters={layerFilters}
            selectedNodeId={selectedNode?.id}
            selectedRouteId={selectedRoute?.route_id}
            onSelectNode={handleSelectNode}
            onSelectRoute={handleSelectRoute}
            onDeselect={handleDeselect}
            flyToCoords={flyToCoords}
            className="w-full h-full"
          />
        ) : (
          <div className="w-full h-full">
            <ReactFlow
              nodes={flowNodes}
              edges={flowEdges}
              fitView
              onNodeClick={(_, node) => {
                const loc = supplyData?.locations.find((l) => l.id === node.id);
                if (loc) handleSelectNode(loc);
              }}
              preventScrolling={false}
              zoomOnScroll={true}
              panOnDrag={true}
              nodesDraggable={true}
            >
              <Background
                color="#ffffff"
                variant={"dots" as any}
                gap={40}
                size={1}
                style={{ opacity: 0.08 }}
              />
              <Controls className="opacity-60 hover:opacity-100 transition-opacity" />
            </ReactFlow>
          </div>
        )}
      </div>

      {/* 4. BOTTOM SIMULATION RESULT STRIP */}
      {decisionResult && (
        <div className="absolute bottom-3 left-3 right-3 sm:left-6 sm:right-6 z-[400] pointer-events-auto">
          <div className="glass border border-white/10 rounded-2xl p-3 sm:p-4 shadow-2xl backdrop-blur-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
            {/* Left: Summary Metrics */}
            <div className="flex flex-wrap items-center gap-3 sm:gap-6 min-w-0">
              <div className="flex items-center gap-2">
                <StatusBadge
                  tone={decisionStatusTone(currentDecision?.status)}
                  size="md"
                >
                  {currentDecision?.status ?? "Draft"}
                </StatusBadge>
                <span className="text-xs font-bold text-white truncate max-w-[200px] sm:max-w-xs">
                  {decisionResult.disrupted?.pathId ?? (decisionResult.feasible ? "Baseline optimal" : "Unreachable")}
                </span>
              </div>

              <div className="flex items-center gap-4 text-xs font-mono">
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-sans font-bold block">
                    Total Cost
                  </span>
                  <span className="text-white font-bold">
                    ${decisionResult.disrupted ? decisionResult.disrupted.metrics.totalCost.toFixed(0) : "N/A"}
                  </span>
                  {decisionResult.deltaCost !== 0 && (
                    <span
                      className={`text-[11px] ml-1.5 ${
                        decisionResult.deltaCost > 0
                          ? "text-red-400"
                          : "text-green-400"
                      }`}
                    >
                      {decisionResult.deltaCost > 0 ? "+" : ""}
                      ${decisionResult.deltaCost.toFixed(0)}
                    </span>
                  )}
                </div>

                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-sans font-bold block">
                    Transit Days
                  </span>
                  <span className="text-white font-bold">
                    {decisionResult.disrupted ? `${decisionResult.disrupted.metrics.totalDays.toFixed(1)}d` : "N/A"}
                  </span>
                  {decisionResult.deltaDays !== 0 && (
                    <span
                      className={`text-[11px] ml-1.5 ${
                        decisionResult.deltaDays > 0
                          ? "text-amber-400"
                          : "text-green-400"
                      }`}
                    >
                      {decisionResult.deltaDays > 0 ? "+" : ""}
                      {decisionResult.deltaDays.toFixed(1)}d
                    </span>
                  )}
                </div>

                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-sans font-bold block">
                    Path Risk
                  </span>
                  <span className="text-amber-400 font-bold">
                    {decisionResult.disrupted ? `${(decisionResult.disrupted.metrics.pathRisk * 100).toFixed(0)}%` : "N/A"}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
              <Link
                to="/app/simulate"
                className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <span>Studio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <button
                onClick={() => setActionPlanOpen(true)}
                disabled={!currentDecision}
                className="px-3.5 py-1.5 rounded-xl bg-brand-purple hover:bg-purple-600 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Action Plan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. RIGHT INSPECTION DRAWER (SLIDE-OVER ON DESKTOP, BOTTOM SHEET ON MOBILE) */}
      <Drawer
        isOpen={Boolean(selectedNode || selectedRoute)}
        onClose={handleDeselect}
        title={
          selectedNode
            ? `Facility: ${selectedNode.name}`
            : selectedRoute
              ? `Corridor: ${selectedRoute.route_id}`
              : "Inspector"
        }
        size="lg"
      >
        {selectedNode && (
          <div className="space-y-5">
            {/* Header / Identification */}
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold text-white">
                    {selectedNode.name}
                  </span>
                  <span className="text-xs font-mono text-gray-400">
                    ({selectedNode.id})
                  </span>
                </div>
                <p className="text-xs text-gray-300 mt-1">
                  {selectedNode.city}, {selectedNode.country}
                </p>
              </div>

              <div className="flex flex-col items-end gap-1.5">
                <span
                  className="text-xs font-bold px-2 py-0.5 rounded-md uppercase"
                  style={{
                    backgroundColor: `${TYPE_COLORS[selectedNode.type.toLowerCase()] ?? "#64748b"}25`,
                    color: TYPE_COLORS[selectedNode.type.toLowerCase()] ?? "#cbd5e1",
                    border: `1px solid ${TYPE_COLORS[selectedNode.type.toLowerCase()] ?? "#64748b"}40`,
                  }}
                >
                  {selectedNode.type}
                </span>

                {removedNodeIds.has(selectedNode.id) ? (
                  <StatusBadge tone="danger" size="sm">
                    Offline
                  </StatusBadge>
                ) : (
                  <StatusBadge tone="success" size="sm">
                    Operational
                  </StatusBadge>
                )}
              </div>
            </div>

            {/* Core Node Metrics */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block">
                  Weekly Capacity
                </span>
                <span className="text-sm font-bold text-white font-mono mt-0.5 block">
                  {selectedNode.capacity_per_week?.toLocaleString() ?? 0} units
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block">
                  Reliability Score
                </span>
                <span className="text-sm font-bold text-green-400 font-mono mt-0.5 block">
                  {((selectedNode.reliability ?? 0.95) * 100).toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Retailer Specific Impact Evaluation */}
            {selectedRetailerImpact && (
              <div className="p-4 rounded-2xl bg-brand-blue/10 border border-brand-blue/20 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-blue flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Demand Impact Evaluation</span>
                  </span>
                  <StatusBadge
                    tone={
                      selectedRetailerImpact.status === "unaffected"
                        ? "success"
                        : selectedRetailerImpact.status === "unreachable"
                          ? "danger"
                          : "warning"
                    }
                    size="sm"
                  >
                    {selectedRetailerImpact.status}
                  </StatusBadge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="p-2 rounded-lg bg-black/30">
                    <span className="text-[10px] text-gray-400 block font-sans">
                      Cost Delta
                    </span>
                    <span
                      className={`font-bold ${
                        selectedRetailerImpact.deltaCost > 0
                          ? "text-red-400"
                          : "text-green-400"
                      }`}
                    >
                      {selectedRetailerImpact.deltaCost > 0 ? "+" : ""}
                      ${selectedRetailerImpact.deltaCost.toFixed(0)}
                    </span>
                  </div>

                  <div className="p-2 rounded-lg bg-black/30">
                    <span className="text-[10px] text-gray-400 block font-sans">
                      Transit Delta
                    </span>
                    <span
                      className={`font-bold ${
                        selectedRetailerImpact.deltaDays > 0
                          ? "text-amber-400"
                          : "text-green-400"
                      }`}
                    >
                      {selectedRetailerImpact.deltaDays > 0 ? "+" : ""}
                      {selectedRetailerImpact.deltaDays.toFixed(1)}d
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-gray-300">
                  <span className="text-gray-400 font-bold block mb-0.5">
                    Baseline Optimal:
                  </span>
                  <span className="font-mono text-gray-200">
                    {selectedRetailerImpact.baselineBestPath?.pathId ??
                      "No path found"}
                  </span>
                </div>

                <div className="text-[11px] text-gray-300">
                  <span className="text-gray-400 font-bold block mb-0.5">
                    Disrupted Optimal:
                  </span>
                  <span className="font-mono text-brand-blue">
                    {selectedRetailerImpact.disruptedBestPath?.pathId ??
                      "Unreachable"}
                  </span>
                </div>
              </div>
            )}

            {/* Connected Routes (DataTable) */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-white uppercase tracking-wider block">
                Connected Corridors ({connectedRoutes.length})
              </span>
              <DataTable<Route>
                data={connectedRoutes}
                columns={routeColumns}
                keyExtractor={(r) => r.route_id}
                searchable={false}
                initialPageSize={10}
                onRowClick={(r) => handleSelectRoute(r)}
                emptyTitle="No corridors mapped"
                emptyMessage="This facility is isolated from the multi-modal graph."
              />
            </div>

            {/* Outage Simulation Trigger */}
            <div className="pt-3 border-t border-white/10">
              <button
                onClick={() =>
                  simulateAdHocScenario({
                    scenario_id: `ADHOC_${selectedNode.id}`,
                    name: `Outage at ${selectedNode.name}`,
                    category: "ad_hoc",
                    target_kind: "node",
                    target: selectedNode.id,
                    effect: "offline",
                    cost_multiplier: 1,
                    added_days: 0,
                    description: `Simulated outage at ${selectedNode.name} (${selectedNode.id})`,
                  } satisfies DisruptionScenario)
                }
                className="w-full py-2.5 px-4 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-200 hover:text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4 text-red-400" />
                <span>Simulate facility outage here</span>
              </button>
            </div>
          </div>
        )}

        {selectedRoute && (
          <div className="space-y-5">
            {/* Route Header */}
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-white font-mono">
                  {selectedRoute.route_id}
                </span>
                <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-brand-blue/20 text-brand-blue border border-brand-blue/30">
                  {selectedRoute.mode}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-300 font-mono">
                <span>{selectedRoute.from_id}</span>
                <span>&rarr;</span>
                <span>{selectedRoute.to_id}</span>
              </div>
            </div>

            {/* Route Status Evaluation */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block">
                  Batch Freight Cost
                </span>
                <span className="text-sm font-bold text-white font-mono mt-0.5 block">
                  ${selectedRoute.cost_usd_per_batch.toLocaleString()}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block">
                  Transit Duration
                </span>
                <span className="text-sm font-bold text-white font-mono mt-0.5 block">
                  {selectedRoute.transit_days} days
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block">
                  Physical Distance
                </span>
                <span className="text-sm font-bold text-gray-300 font-mono mt-0.5 block">
                  {selectedRoute.distance_km.toLocaleString()} km
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block">
                  Segment Risk Index
                </span>
                <span className="text-sm font-bold text-amber-400 font-mono mt-0.5 block">
                  {(selectedRoute.risk_score * 100).toFixed(0)}%
                </span>
              </div>
            </div>

            {/* Outage Simulation Trigger */}
            <div className="pt-3 border-t border-white/10">
              <button
                onClick={() =>
                  simulateAdHocScenario({
                    scenario_id: `ADHOC_${selectedRoute.route_id}`,
                    name: `Closure of ${selectedRoute.route_id}`,
                    category: "ad_hoc",
                    target_kind: "edge",
                    target: selectedRoute.route_id,
                    effect: "offline",
                    cost_multiplier: 1,
                    added_days: 0,
                    description: `Simulated closure of corridor ${selectedRoute.from_id} -> ${selectedRoute.to_id}`,
                  } satisfies DisruptionScenario)
                }
                className="w-full py-2.5 px-4 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-200 hover:text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4 text-red-400" />
                <span>Simulate corridor closure here</span>
              </button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Action Plan Modal */}
      <ActionPlanView
        isOpen={actionPlanOpen}
        onClose={() => setActionPlanOpen(false)}
      />
    </div>
  );
}
