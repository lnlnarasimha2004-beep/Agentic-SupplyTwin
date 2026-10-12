import L, { LatLngBoundsExpression, LatLngExpression } from "leaflet";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from "react-leaflet";
import {
  Boxes,
  Building2,
  Factory,
  LucideIcon,
  MapPin,
  PackageCheck,
  Ship,
  Store,
} from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import { useEffect, useMemo, useState } from "react";
import { useAppContext } from "../context/AppContext";
import type { DisruptionScenario, LocationNode, Route } from "../types/supply";

type RouteStatus = "normal" | "chosen" | "offline" | "degraded" | "preview";
type NodeStatus = "normal" | "offline" | "destination";

const TYPE_COLORS: Record<string, string> = {
  supplier: "#22c55e",
  port: "#14b8a6",
  factory: "#0ea5e9",
  warehouse: "#a855f7",
  retailer: "#f97316",
};

const TYPE_ICONS: Record<string, LucideIcon> = {
  supplier: PackageCheck,
  port: Ship,
  factory: Factory,
  warehouse: Boxes,
  retailer: Store,
};

const typeOf = (type: string) => type.trim().toLowerCase();
const hasCoords = (node: LocationNode) =>
  Number.isFinite(node.lat) &&
  Number.isFinite(node.lng) &&
  node.lat >= -90 &&
  node.lat <= 90 &&
  node.lng >= -180 &&
  node.lng <= 180;
const latLng = (node: LocationNode): LatLngExpression => [node.lat, node.lng];
const money = (value: number) => `$${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
const pct = (value: number) => `${(value * 100).toFixed(1)}%`;

function FitBounds({
  bounds,
  refreshKey,
  disabled,
}: {
  bounds: LatLngBoundsExpression | null;
  refreshKey: string;
  disabled?: boolean;
}) {
  const map = useMap();

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      try {
        if (map.getContainer()) {
          map.invalidateSize();
        }
      } catch {
        // safely ignore unmounted map
      }
    }, 0);

    if (bounds && !disabled) {
      try {
        if (map.getContainer()) {
          map.fitBounds(bounds, { padding: [40, 40], maxZoom: 6 });
        }
      } catch {
        // safely ignore unmounted map
      }
    }

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [bounds, map, refreshKey, disabled]);

  return null;
}

function FlyToCoords({ coords }: { coords: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (coords) {
      try {
        if (map.getContainer()) {
          map.flyTo(coords, 6, { duration: 1.2 });
        }
      } catch {
        // safely ignore unmounted map
      }
    }
  }, [coords, map]);
  return null;
}

function MapButtons({
  bounds,
  focusBounds,
}: {
  bounds: LatLngBoundsExpression | null;
  focusBounds: LatLngBoundsExpression | null;
}) {
  const map = useMap();
  return (
    <div className="absolute top-3 sm:top-4 right-3 sm:right-4 z-[500] flex gap-2">
      <button
        type="button"
        onClick={() => {
          try {
            if (map.getContainer()) {
              map.invalidateSize();
              if (focusBounds) map.fitBounds(focusBounds, { padding: [50, 50], maxZoom: 7 });
            }
          } catch {
            // safely ignore
          }
        }}
        disabled={!focusBounds}
        className="h-10 min-h-[44px] px-3.5 rounded-xl bg-black/75 border border-white/10 text-xs font-bold text-white hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
      >
        Focus
      </button>
      <button
        type="button"
        onClick={() => {
          try {
            if (map.getContainer()) {
              map.invalidateSize();
              if (bounds) map.fitBounds(bounds, { padding: [40, 40], maxZoom: 6 });
            }
          } catch {
            // safely ignore
          }
        }}
        className="h-10 min-h-[44px] px-3.5 rounded-xl bg-black/75 border border-white/10 text-xs font-bold text-white hover:bg-white/10 transition-colors cursor-pointer"
      >
        Recenter
      </button>
    </div>
  );
}

function ZoomWatcher({ onZoom }: { onZoom: (zoom: number) => void }) {
  const map = useMapEvents({
    zoomend: () => {
      try {
        if (map.getContainer()) {
          onZoom(map.getZoom());
        }
      } catch {
        // safely ignore
      }
    },
  });

  useEffect(() => {
    try {
      if (map.getContainer()) {
        onZoom(map.getZoom());
      }
    } catch {
      // safely ignore
    }
  }, [map, onZoom]);

  return null;
}

function MapClickHandler({ onDeselect }: { onDeselect?: () => void }) {
  useMapEvents({
    click: () => {
      onDeselect?.();
    },
  });
  return null;
}

function MapResize({ trigger, activeTab }: { trigger?: boolean; activeTab?: string }) {
  const map = useMap();
  useEffect(() => {
    let active = true;
    const safeInvalidate = () => {
      if (!active) return;
      try {
        if (map.getContainer()) {
          map.invalidateSize();
        }
      } catch {
        // safely ignore unmounted map
      }
    };

    const handleResize = () => {
      safeInvalidate();
    };
    const observer = new ResizeObserver(() => {
      safeInvalidate();
    });
    try {
      const container = map.getContainer();
      if (container) {
        observer.observe(container);
      }
    } catch {
      // safely ignore
    }
    window.addEventListener("resize", handleResize);

    const t1 = window.setTimeout(safeInvalidate, 50);
    const t2 = window.setTimeout(safeInvalidate, 200);
    const t3 = window.setTimeout(safeInvalidate, 400);

    return () => {
      active = false;
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      observer.disconnect();
      window.removeEventListener("resize", handleResize);
    };
  }, [map, trigger, activeTab]);
  return null;
}

const markerSizeForZoom = (zoom: number) => {
  if (zoom <= 4) return 22;
  if (zoom <= 6) return 30;
  return 38;
};

const makeNodeIcon = (
  node: LocationNode,
  status: NodeStatus,
  zoom: number,
  isSelected: boolean,
) => {
  const key = typeOf(node.type);
  const size = markerSizeForZoom(zoom);
  const color = status === "offline" ? "#ef4444" : TYPE_COLORS[key] ?? "#64748b";
  const Icon = TYPE_ICONS[key] ?? MapPin;
  return L.divIcon({
    className: "",
    html: renderToStaticMarkup(
      <div
        className={`supply-map-node ${status === "destination" ? "destination" : ""} ${status === "offline" ? "offline" : ""} ${isSelected ? "ring-4 ring-white" : ""}`}
        style={{ background: color, width: size, height: size }}
      >
        <Icon size={Math.max(11, Math.round(size * 0.48))} />
      </div>,
    ),
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
};

const pulseIcon = L.divIcon({
  className: "",
  html: '<div class="supply-pulse-ring"></div>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

const curvePoints = (
  from: LocationNode,
  to: LocationNode,
  bend = 0.15,
): LatLngExpression[] => {
  const points: LatLngExpression[] = [];
  const lat1 = from.lat;
  const lng1 = from.lng;
  const lat2 = to.lat;
  const lng2 = to.lng;
  const dx = lng2 - lng1;
  const dy = lat2 - lat1;
  const distance = Math.sqrt(dx * dx + dy * dy);
  const offsetLat = distance ? (-dx / distance) * bend * distance : 0;
  const offsetLng = distance ? (dy / distance) * bend * distance : 0;

  for (let step = 0; step <= 24; step += 1) {
    const t = step / 24;
    const curve = Math.sin(Math.PI * t);
    points.push([
      lat1 + (lat2 - lat1) * t + offsetLat * curve,
      lng1 + (lng2 - lng1) * t + offsetLng * curve,
    ]);
  }

  return points;
};

const routePoints = (
  route: Route,
  from: LocationNode,
  to: LocationNode,
): LatLngExpression[] =>
  route.mode === "sea" || route.mode === "air"
    ? curvePoints(from, to, 0.15)
    : [latLng(from), latLng(to)];

const midpoint = (points: LatLngExpression[]) => {
  const point = points[Math.floor(points.length / 2)] as [number, number];
  return point;
};

const routeStyle = (route: Route, status: RouteStatus, isSelected: boolean) => {
  const base = {
    color: "#64748b",
    weight: 2,
    opacity: 0.45,
    dashArray: route.mode === "rail" ? "8 7" : route.mode === "air" ? "1 9" : undefined,
    className: "",
  };
  if (isSelected) {
    return { ...base, color: "#ffffff", weight: 6, opacity: 1 };
  }
  if (status === "chosen") {
    return {
      ...base,
      color: "#3b82f6",
      weight: 5,
      opacity: 0.95,
      dashArray: "10 8",
      className: "supply-route-flow",
    };
  }
  if (status === "preview") {
    return { ...base, color: "#93c5fd", weight: 4, opacity: 0.9, dashArray: "4 8" };
  }
  if (status === "offline") {
    return { ...base, color: "#ef4444", weight: 3, opacity: 0.35, dashArray: "7 7" };
  }
  if (status === "degraded") {
    return { ...base, color: "#f59e0b", weight: 3, opacity: 0.85 };
  }
  if (route.mode === "sea") {
    return { ...base, color: "#38bdf8", opacity: 0.4 };
  }
  if (route.mode === "road") {
    return { ...base, color: "#94a3b8", opacity: 0.45 };
  }
  return base;
};

export interface MapLayerFilters {
  nodeTypes?: Record<string, boolean>;
  routeModes?: Record<string, boolean>;
  onlyChosenPath?: boolean;
  onlyAffectedAssets?: boolean;
  showNodeLabels?: boolean;
}

export interface MapViewProps {
  fullscreen?: boolean;
  activeTab?: string;
  compact?: boolean;
  readOnly?: boolean;
  onSelectNode?: (node: LocationNode) => void;
  onSelectRoute?: (route: Route) => void;
  onDeselect?: () => void;
  selectedNodeId?: string;
  selectedRouteId?: string;
  layerFilters?: MapLayerFilters;
  flyToCoords?: [number, number] | null;
  className?: string;
}

export default function MapView({
  fullscreen = false,
  activeTab,
  compact = false,
  readOnly = false,
  onSelectNode,
  onSelectRoute,
  onDeselect,
  selectedNodeId,
  selectedRouteId,
  layerFilters,
  flyToCoords,
  className = "",
}: MapViewProps) {
  const {
    supplyData,
    decisionResult,
    destinationId,
    previewPathId,
    simulateAdHocScenario,
    networkImpact,
  } = useAppContext();
  const [legendOpen, setLegendOpen] = useState(false);
  const [fallbackNoticeVisible, setFallbackNoticeVisible] = useState(true);
  const [tilesAvailable, setTilesAvailable] = useState(true);
  const [zoom, setZoom] = useState(4);
  const cartoApiKey = import.meta.env.VITE_CARTO_API_KEY?.trim();
  const useCartoTiles = Boolean(cartoApiKey);

  const isInteractive = !compact && !readOnly;

  const retailerImpactMap = useMemo(() => {
    if (!networkImpact) return new Map<string, string>();
    return new Map(networkImpact.retailers.map((r) => [r.retailerId, r.status]));
  }, [networkImpact]);

  const nodes = useMemo(() => supplyData?.locations ?? [], [supplyData]);
  const drawableNodes = useMemo(() => nodes.filter(hasCoords), [nodes]);
  const skippedCount = nodes.length - drawableNodes.length;

  const nodeById = useMemo(
    () => new Map(drawableNodes.map((node) => [node.id, node])),
    [drawableNodes],
  );

  const bounds = useMemo<LatLngBoundsExpression | null>(() => {
    if (drawableNodes.length < 2) return null;
    return drawableNodes.map((node) => latLng(node)) as LatLngBoundsExpression;
  }, [drawableNodes]);

  const destinationCountry = useMemo(
    () => nodes.find((node) => node.id === destinationId)?.country,
    [nodes, destinationId],
  );

  const focusBounds = useMemo<LatLngBoundsExpression | null>(() => {
    if (!destinationCountry) return null;
    const countryNodes = drawableNodes.filter((node) => node.country === destinationCountry);
    if (countryNodes.length < 2) return null;
    return countryNodes.map((node) => latLng(node)) as LatLngBoundsExpression;
  }, [destinationCountry, drawableNodes]);

  const removedNodeIds = useMemo(
    () =>
      new Set(
        decisionResult?.affectedAssets
          .filter((effect) => effect.kind === "removed_node")
          .map((effect) => effect.id) ?? [],
      ),
    [decisionResult],
  );

  const removedRouteIds = useMemo(
    () =>
      new Set(
        decisionResult?.affectedAssets
          .filter((effect) => effect.kind === "removed_route")
          .map((effect) => effect.id) ?? [],
      ),
    [decisionResult],
  );

  const degradedRouteIds = useMemo(
    () =>
      new Set(
        decisionResult?.affectedAssets
          .filter((effect) => effect.kind === "degraded_route")
          .map((effect) => effect.id) ?? [],
      ),
    [decisionResult],
  );

  const chosenRouteIds = useMemo(() => {
    const best = decisionResult?.disrupted;
    if (!best) return new Set<string>();
    return new Set(best.routes.map((route) => route.route_id));
  }, [decisionResult]);

  const previewRouteIds = useMemo(() => {
    if (!previewPathId || !decisionResult) return new Set<string>();
    const preview = decisionResult.rankedCandidates.find((c) => c.pathId === previewPathId);
    if (!preview) return new Set<string>();
    return new Set(preview.routes.map((route) => route.route_id));
  }, [previewPathId, decisionResult]);

  // Filter routes and nodes according to layerFilters
  const filteredNodes = useMemo(() => {
    if (!layerFilters) return drawableNodes;
    return drawableNodes.filter((node) => {
      const typeKey = typeOf(node.type);
      if (layerFilters.nodeTypes && layerFilters.nodeTypes[typeKey] === false) {
        return false;
      }
      if (layerFilters.onlyAffectedAssets) {
        const isOffline = removedNodeIds.has(node.id);
        const retStatus = retailerImpactMap.get(node.id);
        const isAffectedRetailer = retStatus && retStatus !== "unaffected";
        if (!isOffline && !isAffectedRetailer) return false;
      }
      return true;
    });
  }, [drawableNodes, layerFilters, removedNodeIds, retailerImpactMap]);

  const routeLayers = useMemo(
    () =>
      (supplyData?.routes ?? [])
        .map((route) => {
          const from = nodeById.get(route.from_id);
          const to = nodeById.get(route.to_id);
          if (!from || !to) return null;

          const modeKey = route.mode.toLowerCase();
          if (layerFilters?.routeModes && layerFilters.routeModes[modeKey] === false) {
            return null;
          }

          const status: RouteStatus = previewRouteIds.has(route.route_id)
            ? "preview"
            : chosenRouteIds.has(route.route_id)
              ? "chosen"
              : removedRouteIds.has(route.route_id)
                ? "offline"
                : degradedRouteIds.has(route.route_id)
                  ? "degraded"
                  : "normal";

          if (layerFilters?.onlyChosenPath && status !== "chosen" && status !== "preview") {
            return null;
          }
          if (
            layerFilters?.onlyAffectedAssets &&
            status !== "offline" &&
            status !== "degraded"
          ) {
            return null;
          }

          const points = routePoints(route, from, to);
          return { route, from, to, status, points };
        })
        .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry)),
    [
      supplyData,
      nodeById,
      previewRouteIds,
      chosenRouteIds,
      removedRouteIds,
      degradedRouteIds,
      layerFilters,
    ],
  );

  if (drawableNodes.length < 2) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-center p-10 bg-neutral-950">
        <Building2 className="w-10 h-10 text-brand-blue/50 mb-4" />
        <h3 className="text-lg font-bold text-white mb-2">Map unavailable</h3>
        <p className="text-sm text-gray-500 max-w-md">
          Fewer than two nodes have valid latitude and longitude. Switch to Graph view to
          inspect this dataset.
        </p>
      </div>
    );
  }

  const containerHeightClass = compact
    ? "h-[280px] sm:h-[420px]"
    : "h-full min-h-[360px]";

  return (
    <div className={`relative w-full ${containerHeightClass} bg-neutral-950 ${className}`}>
      <MapContainer
        className={`w-full h-full z-0 ${useCartoTiles ? "" : "supply-map-fallback-tiles"}`}
        center={latLng(drawableNodes[0])}
        zoom={4}
        zoomControl={isInteractive}
        dragging={isInteractive}
        scrollWheelZoom={isInteractive}
        doubleClickZoom={isInteractive}
        touchZoom={isInteractive}
        boxZoom={isInteractive}
        keyboard={isInteractive}
      >
        {tilesAvailable && (
          <TileLayer
            attribution={
              useCartoTiles
                ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }
            url={
              useCartoTiles
                ? `https://{s}.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png?key=${encodeURIComponent(cartoApiKey!)}`
                : "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            }
            eventHandlers={{ tileerror: () => setTilesAvailable(false) }}
          />
        )}
        <FitBounds
          bounds={bounds}
          refreshKey={`${supplyData?.locations.length ?? 0}-${destinationId}`}
          disabled={Boolean(flyToCoords)}
        />
        <FlyToCoords coords={flyToCoords ?? null} />
        <MapResize trigger={fullscreen} activeTab={activeTab} />
        {isInteractive && <ZoomWatcher onZoom={setZoom} />}
        {isInteractive && !onSelectNode && (
          <MapButtons bounds={bounds} focusBounds={focusBounds} />
        )}
        {onDeselect && <MapClickHandler onDeselect={onDeselect} />}

        {/* Polylines */}
        {routeLayers.map(({ route, status, points }) => {
          const isSelected = route.route_id === selectedRouteId;
          return (
            <Polyline
              key={route.route_id}
              positions={points}
              pathOptions={routeStyle(route, status, isSelected)}
              eventHandlers={{
                click: (e) => {
                  if (onSelectRoute) {
                    L.DomEvent.stopPropagation(e);
                    onSelectRoute(route);
                  }
                },
              }}
            >
              {isInteractive && !onSelectRoute && (
                <Popup>
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-white">
                      {route.from_id} &gt; {route.to_id}
                    </p>
                    <p>Status: {status}</p>
                    <p>Mode: {route.mode}</p>
                    <p>Distance: {route.distance_km} km</p>
                    <p>Cost: {money(route.cost_usd_per_batch)}</p>
                    <p>Days: {route.transit_days}</p>
                    <p>Risk: {pct(route.risk_score)}</p>
                  </div>
                </Popup>
              )}
            </Polyline>
          );
        })}

        {/* Route offline/degraded pulses */}
        {routeLayers
          .filter(({ status }) => status === "offline" || status === "degraded")
          .map(({ route, points }) => (
            <Marker
              key={`pulse-${route.route_id}`}
              position={midpoint(points)}
              icon={pulseIcon}
            />
          ))}

        {/* Location Markers */}
        {filteredNodes.map((node) => {
          const status: NodeStatus = removedNodeIds.has(node.id)
            ? "offline"
            : node.id === destinationId
              ? "destination"
              : "normal";
          const isSelected = node.id === selectedNodeId;

          return (
            <Marker
              key={node.id}
              position={latLng(node)}
              icon={makeNodeIcon(node, status, zoom, isSelected)}
              eventHandlers={{
                click: (e) => {
                  if (onSelectNode) {
                    L.DomEvent.stopPropagation(e);
                    onSelectNode(node);
                  }
                },
              }}
            >
              {isInteractive && (
                <Tooltip
                  direction="top"
                  offset={[0, -12]}
                  opacity={0.95}
                  permanent={Boolean(layerFilters?.showNodeLabels)}
                >
                  {node.name}
                </Tooltip>
              )}
              {isInteractive && !onSelectNode && (
                <Popup>
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-white">
                      {node.name} ({node.id})
                    </p>
                    <p>Status: {status}</p>
                    <p>Type: {node.type}</p>
                    <p>City: {node.city || "Unknown"}</p>
                    <p>Capacity: {node.capacity_per_week}</p>
                    <p>Reliability: {pct(node.reliability)}</p>
                    <button
                      type="button"
                      onClick={() =>
                        simulateAdHocScenario({
                          scenario_id: `ADHOC_${node.id}`,
                          name: `Outage at ${node.id}`,
                          category: "ad_hoc",
                          target_kind: "node",
                          target: node.id,
                          effect: "offline",
                          cost_multiplier: 1,
                          added_days: 0,
                          description: `Ad-hoc outage at ${node.name}`,
                        } satisfies DisruptionScenario)
                      }
                      className="mt-2 w-full min-h-[44px] rounded-xl bg-red-500/20 border border-red-500/30 px-3 py-2 text-xs font-bold text-red-200 hover:bg-red-500/30 cursor-pointer flex items-center justify-center"
                    >
                      Simulate outage here
                    </button>
                  </div>
                </Popup>
              )}
            </Marker>
          );
        })}

        {filteredNodes
          .filter((node) => removedNodeIds.has(node.id))
          .map((node) => (
            <Marker key={`offline-pulse-${node.id}`} position={latLng(node)} icon={pulseIcon} />
          ))}

        {filteredNodes
          .filter((node) => node.id === destinationId)
          .map((node) => (
            <CircleMarker
              key={`destination-${node.id}`}
              center={latLng(node)}
              radius={18}
              pathOptions={{ color: "#f97316", weight: 2, fillOpacity: 0, opacity: 0.8 }}
            />
          ))}

        {/* Network impact status colour rings for retailers */}
        {filteredNodes
          .filter((node) => typeOf(node.type) === "retailer")
          .map((node) => {
            const status = retailerImpactMap.get(node.id);
            if (!status || status === "unaffected") return null;
            const ringColor =
              status === "unreachable"
                ? "#ef4444"
                : status === "degraded"
                  ? "#f59e0b"
                  : status === "rerouted"
                    ? "#3b82f6"
                    : null;
            if (!ringColor) return null;
            return (
              <CircleMarker
                key={`retailer-status-${node.id}`}
                center={latLng(node)}
                radius={22}
                pathOptions={{
                  color: ringColor,
                  weight: 3.5,
                  fillOpacity: 0.15,
                  opacity: 0.95,
                  dashArray: status === "unreachable" ? "4 4" : undefined,
                }}
              />
            );
          })}
      </MapContainer>

      {!useCartoTiles && fallbackNoticeVisible && isInteractive && (
        <div className="absolute top-16 right-3 sm:right-4 z-[500] max-w-xs rounded-xl bg-black/75 border border-white/10 px-3 py-2 text-[11px] text-gray-200 shadow-2xl">
          <div className="flex items-start gap-3">
            <p>Using fallback map tiles. Add VITE_CARTO_API_KEY for the dark basemap.</p>
            <button
              type="button"
              onClick={() => setFallbackNoticeVisible(false)}
              className="w-9 h-9 min-h-[36px] min-w-[36px] flex items-center justify-center text-gray-400 hover:text-white font-bold cursor-pointer"
              aria-label="Dismiss fallback tile notice"
            >
              x
            </button>
          </div>
        </div>
      )}

      {/* Legend for standalone view if not in dedicated map workspace */}
      {isInteractive && !onSelectNode && (
        <div className="absolute left-3 sm:left-4 bottom-3 sm:bottom-4 z-[500] space-y-2">
          {skippedCount > 0 && (
            <div className="rounded-xl bg-black/70 border border-white/10 px-3 py-2 text-[11px] text-yellow-200">
              {skippedCount} nodes skipped without coordinates.
            </div>
          )}
          <div className="rounded-xl bg-black/70 border border-white/10 overflow-hidden">
            <button
              type="button"
              onClick={() => setLegendOpen((open) => !open)}
              className="w-full min-h-[44px] px-3.5 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-white hover:bg-white/10 cursor-pointer flex items-center"
            >
              Legend
            </button>
            {legendOpen && (
              <div className="px-3 pb-3 space-y-2 text-[11px] text-gray-300">
                {Object.entries(TYPE_COLORS).map(([type, color]) => (
                  <div key={type} className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ background: color }} />
                    <span className="capitalize">{type}</span>
                  </div>
                ))}
                <div className="pt-2 border-t border-white/10 space-y-1">
                  <p>
                    <span className="text-red-400 font-bold">Red ring</span> unreachable retailer
                  </p>
                  <p>
                    <span className="text-amber-400 font-bold">Amber ring</span> degraded retailer
                  </p>
                  <p>
                    <span className="text-blue-400 font-bold">Blue ring</span> rerouted retailer
                  </p>
                  <p>
                    <span className="text-brand-blue font-bold">Blue thick</span> chosen route
                  </p>
                  <p>
                    <span className="text-yellow-400 font-bold">Amber</span> degraded route
                  </p>
                  <p>
                    <span className="text-red-400 font-bold">Red dashed</span> offline route
                  </p>
                  <p>Rail dashed, air dotted, sea curved</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
