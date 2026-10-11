import { Box, Activity, ShieldCheck, ChevronDown, User, Settings, LogOut, HeartPulse, Zap, Globe } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useState, useRef, useEffect } from "react";
import { useAppContext } from "../context/AppContext";

export default function Navbar() {
  const { simulationStatus } = useAppContext();
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setActiveMenu(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleMenu = (menu: string) => {
    setActiveMenu(activeMenu === menu ? null : menu);
  };

  return (
    <nav
      id="top-navbar"
      className="h-14 sm:h-16 glass sticky top-0 z-50 px-3 sm:px-6 pt-safe flex items-center justify-between border-b border-white/5"
    >
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-brand-blue/20 flex items-center justify-center border border-brand-blue/30 glow-blue shrink-0">
          <Box className="w-5 h-5 sm:w-6 sm:h-6 text-brand-blue" />
        </div>
        <div className="min-w-0">
          <h1 className="text-xs sm:text-lg font-bold tracking-tight text-white flex items-center gap-1 sm:gap-2 uppercase truncate">
            Agentic{" "}
            <span className="text-brand-blue text-opacity-80">SupplyTwin</span>
          </h1>
          <p className="hidden sm:block text-[10px] text-gray-500 font-mono tracking-widest uppercase">
            Autonomous Disruption Management
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-6 shrink-0" ref={menuRef}>
        <div className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full bg-green-500/10 border border-green-500/20" title="System Active">
          <motion.div
            animate={{ opacity: [1, 0.4, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="w-2 h-2 rounded-full bg-green-500"
          />
          <span className="hidden sm:inline text-xs font-semibold text-green-400">
            System Active
          </span>
        </div>

        <div className="flex items-center gap-1 sm:gap-4 text-gray-400 relative">
          <div className="relative hidden sm:block">
            <button
              type="button"
              aria-label="Network Pulse"
              className={`w-9 h-9 flex items-center justify-center rounded-xl hover:text-white transition-colors cursor-pointer ${activeMenu === "activity" ? "text-white bg-white/5" : ""}`}
              onClick={() => toggleMenu("activity")}
            >
              <Activity className="w-5 h-5" />
            </button>
            <AnimatePresence>
              {activeMenu === "activity" && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 mt-3 w-64 glass rounded-2xl p-4 border border-white/10 z-[60] shadow-2xl"
                >
                  <h3 className="text-[11px] font-bold uppercase tracking-widest text-brand-blue mb-3 flex items-center gap-2">
                    <HeartPulse className="w-3.5 h-3.5" /> Network Pulse
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-400">Throughput</span>
                      <span className="text-xs font-mono text-green-400">98.4%</span>
                    </div>
                    <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                      <motion.div initial={{ width: 0 }} animate={{ width: "98.4%" }} className="h-full bg-green-500" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-400">Latency</span>
                      <span className="text-xs font-mono text-brand-blue">12.4ms</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-400">Active Agents</span>
                      <span className="text-xs font-mono text-white">4,201</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="relative hidden sm:block">
            <button
              type="button"
              aria-label="Security Core"
              className={`w-9 h-9 flex items-center justify-center rounded-xl hover:text-white transition-colors cursor-pointer ${activeMenu === "shield" ? "text-white bg-white/5" : ""}`}
              onClick={() => toggleMenu("shield")}
            >
              <ShieldCheck className="w-5 h-5" />
            </button>
            <AnimatePresence>
              {activeMenu === "shield" && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 mt-3 w-64 glass rounded-2xl p-4 border border-white/10 z-[60] shadow-2xl"
                >
                  <h3 className="text-[11px] font-bold uppercase tracking-widest text-brand-purple mb-3 flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5" /> Security Core
                  </h3>
                  <div className="space-y-2">
                    <div className="p-2 rounded-lg bg-green-500/5 border border-green-500/10 flex items-center justify-between">
                      <span className="text-xs text-green-400">Blockchain Sync</span>
                      <Zap className="w-3.5 h-3.5 text-green-400" />
                    </div>
                    <div className="p-2 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between">
                      <span className="text-xs text-gray-400">Quantum Encryption</span>
                      <span className="text-[10px] font-mono p-0.5 px-1.5 bg-brand-blue/20 rounded text-brand-blue">ACTIVE</span>
                    </div>
                    <div className="p-2 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between">
                      <span className="text-xs text-gray-400">Node Status</span>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-white">Verified</span>
                        <Globe className="w-3.5 h-3.5 text-brand-blue" />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="relative">
            <button
              type="button"
              aria-label="Profile Menu"
              className="w-11 h-11 flex items-center justify-center rounded-full hover:ring-2 ring-brand-blue/20 transition-all cursor-pointer"
              onClick={() => toggleMenu("profile")}
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-blue to-brand-purple p-[1px]">
                <div className="w-full h-full rounded-full bg-app-bg flex items-center justify-center overflow-hidden">
                  <span className="text-[10px] font-bold text-white">OP—1</span>
                </div>
              </div>
            </button>
            
            <AnimatePresence>
              {activeMenu === "profile" && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 mt-3 w-56 max-w-[calc(100vw-24px)] glass rounded-2xl p-2.5 border border-white/10 z-[60] shadow-2xl"
                >
                  <div className="p-3 border-b border-white/5 mb-1.5">
                    <p className="text-xs font-bold text-white">Lakki</p>
                    <p className="text-[11px] text-gray-500">Chief Logistics Officer</p>
                  </div>
                  <div className="space-y-1">
                    <button className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 hover:bg-white/5 rounded-xl transition-colors text-xs text-gray-300 hover:text-white">
                      <User className="w-4 h-4 text-gray-400" /> Profile Settings
                    </button>
                    <button className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 hover:bg-white/5 rounded-xl transition-colors text-xs text-gray-300 hover:text-white">
                      <Settings className="w-4 h-4 text-gray-400" /> Node Configuration
                    </button>
                    <button className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 hover:bg-red-500/10 rounded-xl transition-colors text-xs text-red-400">
                      <LogOut className="w-4 h-4 text-red-400" /> Terminate Session
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </nav>
  );
}
