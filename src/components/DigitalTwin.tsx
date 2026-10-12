import { Network, Search, Maximize2, Minimize2, Loader2, Map as MapIcon, GitBranch, Play } from "lucide-react";
import { motion } from "motion/react";
import { useState, useMemo, useEffect } from "react";
import { useAppContext } from "../context/AppContext";
import { ReactFlow, Background, Controls, Node, Edge } from "reactflow";
import MapView from "./MapView";
import "reactflow/dist/style.css";

export const initialNodes: Node[] = [
  {
    id: "S1",
    data: { label: "Supplier: S1" },
    position: { x: 50, y: 50 },
    className: "glass transition-all duration-300 hover:scale-105 hover:glow-blue active:scale-95 cursor-pointer",
    style: {
      color: "#fff",
      border: "1px solid #22c55e",
      borderRadius: "12px",
      padding: "10px 20px",
      fontSize: "12px",
      fontWeight: "bold",
    },
  },
  {
    id: "S2",
    data: { label: "Supplier: S2" },
    position: { x: 250, y: 50 },
    className: "glass transition-all duration-300 hover:scale-105 hover:glow-blue active:scale-95 cursor-pointer",
    style: {
      color: "#fff",
      border: "1px solid #22c55e",
      borderRadius: "12px",
      padding: "10px 20px",
      fontSize: "12px",
      fontWeight: "bold",
    },
  },
  {
    id: "F1",
    data: { label: "Factory: F1" },
    position: { x: 150, y: 150 },
    className: "glass transition-all duration-300 hover:scale-105 hover:glow-blue active:scale-95 cursor-pointer",
    style: {
      color: "#fff",
      border: "1px solid #0ea5e9",
      borderRadius: "12px",
      padding: "10px 20px",
      fontSize: "12px",
      fontWeight: "bold",
    },
  },
  {
    id: "W1",
    data: { label: "Warehouse: W1" },
    position: { x: 150, y: 250 },
    className: "glass transition-all duration-300 hover:scale-105 hover:glow-purple active:scale-95 cursor-pointer",
    style: {
      color: "#fff",
      border: "1px solid #a855f7",
      borderRadius: "12px",
      padding: "10px 20px",
      fontSize: "12px",
      fontWeight: "bold",
    },
  },
  {
    id: "R1",
    data: { label: "Retailer: R1" },
    position: { x: 150, y: 350 },
    className: "glass transition-all duration-300 hover:scale-105 hover:glow-blue active:scale-95 cursor-pointer",
    style: {
      color: "#fff",
      border: "1px solid #f97316",
      borderRadius: "12px",
      padding: "10px 20px",
      fontSize: "12px",
      fontWeight: "bold",
    },
  },
];

export const initialEdges: Edge[] = [
  {
    id: "e1",
    source: "S1",
    target: "F1",
    animated: true,
    data: { cost: 100, time: 1 },
    label: "$100",
    style: { stroke: "#444", strokeWidth: 2 },
  },
  {
    id: "e2",
    source: "S2",
    target: "F1",
    animated: true,
    data: { cost: 150, time: 2 },
    label: "$150",
    style: { stroke: "#444", strokeWidth: 2 },
  },
  {
    id: "e3",
    source: "F1",
    target: "W1",
    animated: true,
    data: { cost: 300, time: 1 },
    label: "$300",
    style: { stroke: "#444", strokeWidth: 2 },
  },
  {
    id: "e4",
    source: "W1",
    target: "R1",
    animated: true,
    data: { cost: 200, time: 1 },
    label: "$200",
    style: { stroke: "#444", strokeWidth: 2 },
  },
];

export default function DigitalTwin({ activeTab }: { activeTab?: string } = {}) {
  const { simulationStatus, modifiedGraph, supplyData, runSimulation } = useAppContext();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [view, setView] = useState<"map" | "graph">("map");

  const baseNodes = modifiedGraph?.nodes.length
    ? modifiedGraph.nodes
    : initialNodes;
  const edges = modifiedGraph?.edges.length
    ? modifiedGraph.edges
    : initialEdges;
  const coordinateCount =
    supplyData?.locations.filter(
      (node) =>
        Number.isFinite(node.lat) &&
        Number.isFinite(node.lng) &&
        node.lat >= -90 &&
        node.lat <= 90 &&
        node.lng >= -180 &&
        node.lng <= 180,
    ).length ?? 0;
  const canShowMap = coordinateCount >= 2;

  useEffect(() => {
    if (!canShowMap) setView("graph");
  }, [canShowMap]);

  const displayNodes = useMemo(() => {
    if (!searchQuery.trim()) return baseNodes;
    
    const query = searchQuery.toLowerCase();
    return baseNodes.map((node) => {
      const matches = node.data.label.toLowerCase().includes(query);
      return {
        ...node,
        className: `${node.className || ""} ${
          matches 
            ? "!ring-2 !ring-brand-blue !ring-offset-2 !ring-offset-black !scale-110 z-50" 
            : "!opacity-20"
        }`,
      };
    });
  }, [baseNodes, searchQuery]);

  return (
    <section
      id="digital-twin"
      className={`flex-grow flex flex-col p-3 sm:p-6 min-w-0 transition-all duration-300 ${
        isFullscreen
          ? "fixed inset-0 z-50 bg-neutral-950 p-4 sm:p-10"
          : "relative h-full"
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-3 sm:mb-4">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Network className="w-5 h-5 text-brand-blue shrink-0" />
          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-widest text-white truncate">
            Digital Twin
          </h2>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="h-9 sm:h-8 rounded-lg bg-white/5 border border-white/10 p-1 flex items-center gap-1">
            <button
              onClick={() => canShowMap && setView("map")}
              disabled={!canShowMap}
              className={`h-7 sm:h-6 px-2.5 sm:px-2 rounded-md text-xs font-bold flex items-center gap-1 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
                view === "map" ? "bg-brand-blue text-white" : "text-gray-400 hover:text-white"
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              Map
            </button>
            <button
              onClick={() => setView("graph")}
              className={`h-7 sm:h-6 px-2.5 sm:px-2 rounded-md text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                view === "graph" ? "bg-brand-blue text-white" : "text-gray-400 hover:text-white"
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              Graph
            </button>
          </div>
          <div className="h-9 sm:h-8 px-2.5 sm:px-3 rounded-lg bg-white/5 border border-white/10 flex items-center gap-1.5 hover:bg-white/10 transition-colors group focus-within:ring-1 focus-within:ring-brand-blue/50 focus-within:bg-white/10">
            <Search className="w-3.5 h-3.5 text-gray-400 group-focus-within:text-brand-blue" />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent border-none outline-none text-xs font-medium text-gray-200 placeholder:text-gray-500 w-16 xs:w-20 sm:w-32 transition-all"
            />
          </div>
          <button
            type="button"
            aria-label={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center cursor-pointer hover:bg-white/10 transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 text-gray-400" />
            ) : (
              <Maximize2 className="w-4 h-4 text-gray-400" />
            )}
          </button>
        </div>
      </div>

      <div className="flex-grow glass rounded-[2rem] overflow-hidden relative group">
        {/* Abstract Grid Canvas */}
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.1) 1px, transparent 0)",
            backgroundSize: "40px 40px",
          }}
        />

        {/* Animated Background Glows */}
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.15, 0.3, 0.15],
          }}
          transition={{ duration: 10, repeat: Infinity }}
          className="absolute -top-20 -left-20 w-96 h-96 bg-brand-blue/50 rounded-full blur-[100px] pointer-events-none"
        />
        <motion.div
          animate={{
            scale: [1.2, 1, 1.2],
            opacity: [0.15, 0.25, 0.15],
          }}
          transition={{ duration: 15, repeat: Infinity }}
          className="absolute -bottom-20 -right-20 w-96 h-96 bg-brand-purple/50 rounded-full blur-[100px] pointer-events-none"
        />

        {/* View Switching Logic */}
        {simulationStatus === "idle" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-12">
            <div className="w-20 h-20 mb-6 relative">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 border-2 border-dashed border-white/10 rounded-full"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <Network className="w-8 h-8 text-white/20" />
              </div>
            </div>
            <h3 className="text-lg font-medium mb-2">System Ready</h3>
            <p className="text-sm text-gray-500 max-w-sm mb-8 leading-relaxed">
              The autonomous digital twin engine is idling. Select a disruption
              scenario and click <b>Run Simulation</b> to visualize the
              real-time rerouting logic.
            </p>
            <div className="flex gap-4">
              {[1, 2, 3].map((i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="w-16 h-1 bg-white/10 rounded-full overflow-hidden"
                >
                  <motion.div
                    animate={{ x: ["-100%", "100%"] }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      delay: i * 0.5,
                    }}
                    className="w-full h-full bg-brand-blue/30"
                  />
                </motion.div>
              ))}
            </div>
          </div>
        ) : simulationStatus === "running" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-12 gap-4">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              className="w-12 h-12 border-4 border-brand-blue/20 border-t-brand-blue rounded-full"
            />
            <h3 className="text-2xl font-bold tracking-tighter text-white animate-pulse uppercase">
              Simulation Running...
            </h3>
            <div className="flex items-center gap-2 px-3 py-1 bg-brand-blue/10 border border-brand-blue/20 rounded-full">
              <Loader2 className="w-3 h-3 text-brand-blue animate-spin" />
              <span className="text-[10px] font-mono text-brand-blue uppercase font-bold">
                Processing Real-time Rerouting
              </span>
            </div>
          </div>
        ) : view === "map" && canShowMap ? (
          <MapView fullscreen={isFullscreen} activeTab={activeTab} />
        ) : (
          <div className="absolute inset-0">
            <ReactFlow
              nodes={displayNodes}
              edges={edges}
              fitView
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
                style={{ opacity: 0.1 }}
              />
              <Controls className="opacity-50 hover:opacity-100 transition-opacity" />
            </ReactFlow>
          </div>
        )}

      </div>

      {supplyData && (
        <button
          onClick={runSimulation}
          disabled={simulationStatus === "running"}
          className="fixed md:hidden bottom-20 left-4 right-4 z-[400] h-12 min-h-[48px] bg-brand-blue hover:bg-brand-blue/90 disabled:opacity-50 text-white rounded-2xl flex items-center justify-center gap-2 font-bold shadow-xl shadow-brand-blue/30 active:scale-95 transition-all cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          {simulationStatus === "running" ? "Running Simulation..." : "Run Simulation"}
        </button>
      )}
    </section>
  );
}
