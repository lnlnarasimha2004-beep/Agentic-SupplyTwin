import React, { useState, useRef, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Play,
  Bell,
  Database,
  User,
  Settings,
  LogOut,
  ChevronRight,
  Sparkles,
  Loader2,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useAppContext } from "../../context/AppContext";
import { useAuth } from "../../context/AuthContext";

const ROUTE_TITLES: Record<string, string> = {
  "/app": "Command Center",
  "/app/map": "Network Map",
  "/app/simulate": "Simulation Studio",
  "/app/decisions": "Decisions",
  "/app/data": "Data Hub",
  "/app/audit": "Audit & Security",
  "/app/settings": "Settings",
};

export default function TopBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const {
    supplyData,
    dataSource,
    runSimulation,
    simulationStatus,
    currentDecision,
  } = useAppContext();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [hasNewResult, setHasNewResult] = useState(false);

  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const prevStatusRef = useRef(simulationStatus);

  useEffect(() => {
    if (prevStatusRef.current === "running" && simulationStatus === "completed") {
      setHasNewResult(true);
    }
    prevStatusRef.current = simulationStatus;
  }, [simulationStatus]);

  // Click outside listener
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const pageTitle = ROUTE_TITLES[location.pathname] ?? "Overview";

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-40 h-16 glass border-b border-white/5 bg-neutral-950/80 backdrop-blur-xl px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Breadcrumbs & Page Title */}
      <div className="flex items-center gap-2 min-w-0">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-gray-400">
          <Link
            to="/app"
            className="hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue rounded px-1"
          >
            App
          </Link>
          <ChevronRight className="w-3 h-3 text-gray-600 shrink-0" />
          <span className="font-semibold text-white truncate max-w-[140px] sm:max-w-xs">
            {pageTitle}
          </span>
        </nav>
      </div>

      {/* Right: Actions, Chip, Global Run, Bell, Profile */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Dataset Chip */}
        {supplyData ? (
          <Link
            to="/app/data"
            className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all text-xs font-mono text-gray-300 hover:text-white group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            title="Click to view loaded data in Data Hub"
          >
            <Database className="w-3.5 h-3.5 text-brand-blue group-hover:scale-110 transition-transform" />
            <span className="hidden sm:inline font-sans text-xs font-semibold text-white">
              {dataSource === "demo" ? "VoltEdge (Demo)" : "Uploaded Data"}
            </span>
            <span className="text-[11px] text-gray-400">
              {supplyData.locations.length}N • {supplyData.routes.length}R
            </span>
          </Link>
        ) : (
          <Link
            to="/setup"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-xs font-medium text-amber-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Load Dataset</span>
          </Link>
        )}

        {/* Global Run Simulation Button */}
        <button
          type="button"
          onClick={() => {
            runSimulation();
            if (location.pathname !== "/app/simulate") {
              navigate("/app/simulate");
            }
          }}
          disabled={!supplyData || simulationStatus === "running"}
          className="h-9 px-3 sm:px-3.5 rounded-xl bg-brand-blue hover:bg-blue-500 disabled:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-lg shadow-brand-blue/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue active:scale-98"
        >
          {simulationStatus === "running" ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span className="hidden sm:inline">Simulating...</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span className="hidden sm:inline">Run Simulation</span>
              <span className="sm:hidden">Run</span>
            </>
          )}
        </button>

        {/* Notifications Bell */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setIsNotificationsOpen(!isNotificationsOpen);
              setHasNewResult(false);
            }}
            className="w-9 h-9 rounded-xl hover:bg-white/5 border border-transparent hover:border-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-colors cursor-pointer relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {hasNewResult && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-brand-blue ring-2 ring-neutral-950 animate-pulse" />
            )}
          </button>

          <AnimatePresence>
            {isNotificationsOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute right-0 mt-2 w-72 glass rounded-2xl p-3.5 border border-white/10 shadow-2xl z-50 text-xs"
              >
                <div className="flex items-center justify-between pb-2 border-b border-white/5 mb-2">
                  <span className="font-bold text-white text-[11px] uppercase tracking-wider">
                    Notifications
                  </span>
                  <Sparkles className="w-3.5 h-3.5 text-brand-blue" />
                </div>
                {currentDecision ? (
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 space-y-1">
                    <p className="font-semibold text-white text-xs">
                      Simulation Complete - {currentDecision.id}
                    </p>
                    <p className="text-[11px] text-gray-400 leading-snug">
                      Scenario: {currentDecision.scenarioName}
                    </p>
                    <p className="text-[10px] text-brand-blue font-mono">
                      Status: {currentDecision.status}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-gray-500 py-3 text-center">
                    No new alerts. Engine standing by.
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-blue to-brand-purple p-[1px] cursor-pointer hover:ring-2 ring-brand-blue/30 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            aria-label="User profile menu"
          >
            <div className="w-full h-full rounded-full bg-neutral-950 flex items-center justify-center">
              <span className="text-[10px] font-bold text-white">
                {user?.operatorId ?? "OP—1"}
              </span>
            </div>
          </button>

          <AnimatePresence>
            {isProfileOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute right-0 mt-2 w-56 glass rounded-2xl p-2.5 border border-white/10 shadow-2xl z-50 text-xs"
              >
                <div className="p-2.5 border-b border-white/5 mb-1.5">
                  <p className="font-bold text-white text-xs">
                    {user?.name ?? "Lakki"}
                  </p>
                  <p className="text-[11px] text-gray-400 truncate">
                    {user?.role ?? "Chief Logistics Officer"}
                  </p>
                </div>
                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileOpen(false);
                      navigate("/app/settings");
                    }}
                    className="w-full h-10 flex items-center gap-2.5 px-3 rounded-xl hover:bg-white/5 text-gray-300 hover:text-white transition-colors cursor-pointer text-left"
                  >
                    <Settings className="w-4 h-4 text-gray-400" />
                    <span>Settings & Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full h-10 flex items-center gap-2.5 px-3 rounded-xl hover:bg-red-500/10 text-red-400 hover:text-red-300 transition-colors cursor-pointer text-left"
                  >
                    <LogOut className="w-4 h-4 text-red-400" />
                    <span>Terminate Session</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}

