import type { Edge, Node } from "reactflow";
import type { LocationNode, SupplyChainData } from "../types/supply";

export type GraphData = {
  nodes: Node[];
  edges: Edge[];
};

const TYPE_ORDER = ["supplier", "port", "factory", "warehouse", "retailer"];

const TYPE_STYLES: Record<string, { border: string; shadow: string }> = {
  supplier: { border: "#22c55e", shadow: "rgba(34,197,94,0.3)" },
  port: { border: "#38bdf8", shadow: "rgba(56,189,248,0.3)" },
  factory: { border: "#0ea5e9", shadow: "rgba(14,165,233,0.3)" },
  warehouse: { border: "#a855f7", shadow: "rgba(168,85,247,0.3)" },
  retailer: { border: "#f97316", shadow: "rgba(249,115,22,0.3)" },
};

const normalizeType = (type: string) => type.trim().toLowerCase();

const titleType = (type: string) => {
  const normalized = normalizeType(type);
  return normalized ? normalized[0].toUpperCase() + normalized.slice(1) : "Node";
};

const getTier = (node: LocationNode) => {
  const index = TYPE_ORDER.indexOf(normalizeType(node.type));
  return index >= 0 ? index : TYPE_ORDER.length;
};

export function toGraph(data: SupplyChainData): GraphData {
  const grouped = new Map<number, LocationNode[]>();

  for (const node of data.locations) {
    const tier = getTier(node);
    grouped.set(tier, [...(grouped.get(tier) ?? []), node]);
  }

  const nodes: Node[] = data.locations.map((location) => {
    const tier = getTier(location);
    const tierNodes = grouped.get(tier) ?? [];
    const tierIndex = tierNodes.findIndex((node) => node.id === location.id);
    const width = Math.max(tierNodes.length - 1, 1);
    const typeKey = normalizeType(location.type);
    const typeStyle = TYPE_STYLES[typeKey] ?? {
      border: "#64748b",
      shadow: "rgba(100,116,139,0.3)",
    };

    return {
      id: location.id,
      data: { label: `${titleType(location.type)}: ${location.id}` },
      position: {
        x: 80 + (tierIndex * 920) / width,
        y: 50 + tier * 140,
      },
      className:
        "glass transition-all duration-300 hover:scale-105 hover:glow-blue active:scale-95 cursor-pointer",
      style: {
        background: "#050505",
        color: "#fff",
        border: `1px solid ${typeStyle.border}`,
        boxShadow: `0 0 10px ${typeStyle.shadow}`,
        borderRadius: "8px",
        padding: "10px 20px",
        fontSize: "12px",
        fontWeight: "bold",
      },
    };
  });

  const edges: Edge[] = data.routes.map((route) => ({
    id: route.route_id || `${route.from_id}-${route.to_id}`,
    source: route.from_id,
    target: route.to_id,
    animated: true,
    label: `$${route.cost_usd_per_batch}`,
    data: {
      cost: route.cost_usd_per_batch,
      time: route.transit_days,
    },
    style: { stroke: "#444", strokeWidth: 2 },
  }));

  return { nodes, edges };
}
