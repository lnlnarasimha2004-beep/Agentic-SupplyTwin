/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion, AnimatePresence } from "motion/react";
import { useState, useRef, useEffect } from "react";
import { MapPin, Sliders, BarChart3, Route as RouteIcon, Settings2 } from "lucide-react";
import { toast } from "sonner";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import DigitalTwin from "./DigitalTwin";
import InsightsPanel from "./InsightsPanel";
import AIEvaluation from "./AIEvaluation";
import DataOnboarding from "./DataOnboarding";
import RouteMatrix from "./RouteMatrix";
import { useAppContext } from "../context/AppContext";

type MobileTab = "map" | "controls" | "insights" | "routes";

const MOBILE_TABS: { id: MobileTab; label: string; icon: typeof MapPin }[] = [
  { id: "map", label: "Map", icon: MapPin },
  { id: "controls", label: "Controls", icon: Sliders },
  { id: "insights", label: "Insights", icon: BarChart3 },
  { id: "routes", label: "Routes", icon: RouteIcon },
];

export default function DashboardContainer() {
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

  return (
    <div className="relative z-10 flex flex-col h-full min-h-0 flex-grow">
      {/* Dashboard-specific background glow - shrunk on mobile */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="hidden sm:block absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[800px] bg-brand-blue/10 rounded-full blur-[150px] opacity-50" />
      </div>
      
      <Navbar />

      {supplyData ? (
        <>
          {/* MOBILE DASHBOARD (< 768px): One tab visible at a time */}
          <div className="md:hidden flex-grow flex flex-col min-h-0">
            {activeTab === "map" && (
              <div className="flex-grow flex flex-col min-h-0 h-[calc(100dvh-56px-64px)] relative">
                <DigitalTwin activeTab="map" />
              </div>
            )}
            {activeTab === "controls" && (
              <div className="flex-grow flex flex-col min-h-0 overflow-y-auto">
                <Sidebar isMobileTab={true} />
              </div>
            )}
            {activeTab === "insights" && (
              <div className="flex-grow flex flex-col min-h-0 overflow-y-auto">
                <InsightsPanel isMobileTab={true} />
              </div>
            )}
            {activeTab === "routes" && (
              <div className="flex-grow flex flex-col min-h-0 overflow-y-auto">
                <RouteMatrix isMobileTab={true} onSelectCandidate={() => setActiveTab("map")} />
              </div>
            )}

            {/* Bottom tab bar */}
            <nav
              aria-label="Mobile Navigation"
              className="fixed bottom-0 left-0 right-0 z-50 glass border-t border-white/10 pb-safe bg-neutral-950/90 backdrop-blur-xl"
            >
              <div className="flex items-center justify-around h-16">
                {MOBILE_TABS.map(({ id, label, icon: Icon }) => {
                  const isActive = activeTab === id;
                  const showBadge = id === "insights" && hasUnreadInsights;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setActiveTab(id);
                        if (id === "insights") setHasUnreadInsights(false);
                      }}
                      className={`flex-1 h-full min-h-[44px] flex flex-col items-center justify-center gap-1 relative transition-colors cursor-pointer ${
                        isActive ? "text-brand-blue" : "text-gray-400 hover:text-white"
                      }`}
                    >
                      <div className="relative">
                        <Icon className={`w-5 h-5 ${isActive ? "text-brand-blue stroke-[2.5]" : ""}`} />
                        {showBadge && (
                          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-brand-blue ring-2 ring-neutral-950 animate-pulse" />
                        )}
                      </div>
                      <span className={`text-[11px] font-semibold tracking-tight ${isActive ? "text-white" : ""}`}>
                        {label}
                      </span>
                      {isActive && (
                        <span className="absolute bottom-1 w-6 h-0.5 rounded-full bg-brand-blue" />
                      )}
                    </button>
                  );
                })}
              </div>
            </nav>
          </div>

          {/* TABLET & DESKTOP (>= 768px) */}
          <div className="hidden md:flex flex-grow flex-col min-h-0">
            {/* Tablet Controls Button (768px - 1199px) */}
            <button
              onClick={() => setIsTabletDrawerOpen(true)}
              className="desktop:hidden fixed top-20 left-4 z-30 h-10 px-3.5 rounded-xl glass border border-white/10 hover:border-brand-blue/50 text-xs font-bold text-white flex items-center gap-2 shadow-xl shadow-black/40 hover:bg-white/5 transition-all cursor-pointer"
            >
              <Settings2 className="w-4 h-4 text-brand-blue" />
              Controls
            </button>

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
                    className="fixed top-0 left-0 bottom-0 w-80 max-w-[85vw] z-50 glass bg-neutral-950/95 desktop:hidden"
                  >
                    <Sidebar onClose={() => setIsTabletDrawerOpen(false)} />
                  </motion.div>
                </>
              )}
            </AnimatePresence>

            <main className="flex flex-grow min-h-0">
              {/* Desktop sidebar (1200px and up) */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="hidden desktop:flex h-full shrink-0"
              >
                <Sidebar />
              </motion.div>

              {/* Center Visualization & Route Matrix */}
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="flex-grow flex flex-col h-full min-w-0"
              >
                <DigitalTwin activeTab="map" />
                <RouteMatrix />
              </motion.div>

              {/* Right Insights Panel */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="flex h-full shrink-0"
              >
                <InsightsPanel />
              </motion.div>
            </main>

            {/* Bottom AI Evaluation footer */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="shrink-0"
            >
              <AIEvaluation />
            </motion.div>
          </div>
        </>
      ) : (
        <main className="flex flex-grow min-h-0">
          <DataOnboarding />
        </main>
      )}
    </div>
  );
}
