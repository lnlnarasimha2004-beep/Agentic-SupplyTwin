import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { MapPin, Sliders, BarChart3, Route as RouteIcon, Settings2 } from "lucide-react";
import { toast } from "sonner";
import Sidebar from "../components/Sidebar";
import DigitalTwin from "../components/DigitalTwin";
import InsightsPanel from "../components/InsightsPanel";
import AIEvaluation from "../components/AIEvaluation";
import RouteMatrix from "../components/RouteMatrix";
import { SegmentedControl, type SegmentedOption } from "../components/ui";
import { useAppContext } from "../context/AppContext";

type MobileTab = "map" | "controls" | "insights" | "routes";

export default function SimulationPage() {
  const { supplyData, simulationStatus } = useAppContext();
  const [activeTab, setActiveTab] = useState<MobileTab>("map");
  const [hasUnreadInsights, setHasUnreadInsights] = useState(false);
  const [isTabletDrawerOpen, setIsTabletDrawerOpen] = useState(false);
  const prevStatusRef = useRef(simulationStatus);

  useEffect(() => {
    if (prevStatusRef.current === "running" && simulationStatus === "completed") {
      toast.success("Simulation complete! Results ready in Insights.");
      if (activeTab !== "insights") {
        setHasUnreadInsights(true);
      }
    }
    prevStatusRef.current = simulationStatus;
  }, [simulationStatus, activeTab]);

  const mobileTabOptions: SegmentedOption<MobileTab>[] = [
    { id: "map", label: "Map", icon: <MapPin className="w-3.5 h-3.5" /> },
    { id: "controls", label: "Controls", icon: <Sliders className="w-3.5 h-3.5" /> },
    {
      id: "insights",
      label: "Insights",
      icon: <BarChart3 className="w-3.5 h-3.5" />,
      badge: hasUnreadInsights ? (
        <span className="w-2 h-2 rounded-full bg-brand-blue animate-pulse ml-0.5" />
      ) : undefined,
    },
    { id: "routes", label: "Routes", icon: <RouteIcon className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-6">
      {/* MOBILE VIEW (< 768px): Segmented control at top of page, no second bottom bar! */}
      <div className="md:hidden space-y-4">
        {/* Segmented Control directly under top bar */}
        <div className="sticky top-16 z-20 pt-1 pb-2 bg-app-bg/90 backdrop-blur-md">
          <SegmentedControl<MobileTab>
            value={activeTab}
            onChange={(tab) => {
              setActiveTab(tab);
              if (tab === "insights") setHasUnreadInsights(false);
            }}
            options={mobileTabOptions}
            className="w-full flex justify-between"
          />
        </div>

        {/* Selected tab content */}
        <div>
          {activeTab === "map" && (
            <div className="min-h-[500px] h-[65vh] rounded-2xl overflow-hidden glass border border-white/10 relative">
              <DigitalTwin activeTab="map" />
            </div>
          )}
          {activeTab === "controls" && (
            <div className="rounded-2xl glass border border-white/10 p-2">
              <Sidebar isMobileTab={true} />
            </div>
          )}
          {activeTab === "insights" && (
            <div className="rounded-2xl glass border border-white/10 p-2">
              <InsightsPanel isMobileTab={true} />
            </div>
          )}
          {activeTab === "routes" && (
            <div className="rounded-2xl glass border border-white/10 p-2">
              <RouteMatrix
                isMobileTab={true}
                onSelectCandidate={() => setActiveTab("map")}
              />
            </div>
          )}
        </div>
      </div>

      {/* TABLET & DESKTOP (>= 768px) */}
      <div className="hidden md:block space-y-6">
        {/* Tablet Controls Trigger Button (768px - 1199px) */}
        <div className="desktop:hidden flex justify-start">
          <button
            type="button"
            onClick={() => setIsTabletDrawerOpen(true)}
            className="h-10 px-4 rounded-xl glass border border-white/10 hover:border-brand-blue/50 text-xs font-bold text-white flex items-center gap-2 shadow-xl hover:bg-white/5 transition-all cursor-pointer"
          >
            <Settings2 className="w-4 h-4 text-brand-blue" />
            <span>Open Scenario Controls</span>
          </button>
        </div>

        {/* Tablet Slide-over Drawer (768px - 1199px) */}
        <AnimatePresence>
          {isTabletDrawerOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsTabletDrawerOpen(false)}
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 desktop:hidden"
              />
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="fixed top-0 left-0 bottom-0 w-80 max-w-[85vw] z-50 glass bg-neutral-950/95 desktop:hidden overflow-y-auto"
              >
                <Sidebar onClose={() => setIsTabletDrawerOpen(false)} />
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Main Tri-Panel Grid */}
        <div className="flex flex-col desktop:flex-row gap-6">
          {/* Desktop Left Sidebar (>= 1200px) */}
          <div className="hidden desktop:block w-[300px] shrink-0">
            <Sidebar />
          </div>

          {/* Center Column: Digital Twin & Route Matrix */}
          <div className="flex-1 min-w-0 space-y-6 flex flex-col">
            <div className="min-h-[500px] h-[580px] rounded-2xl overflow-hidden glass border border-white/10 relative">
              <DigitalTwin activeTab="map" />
            </div>
            <RouteMatrix />
          </div>

          {/* Right Column: Insights Panel */}
          <div className="w-full desktop:w-[360px] shrink-0">
            <InsightsPanel />
          </div>
        </div>

        {/* Bottom AI Autonomous Reasoning Footer */}
        <AIEvaluation />
      </div>
    </div>
  );
}

