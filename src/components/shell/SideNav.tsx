import React, { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Globe,
  Sliders,
  CheckCircle2,
  Database,
  ShieldAlert,
  Settings,
  ChevronLeft,
  ChevronRight,
  Box,
} from "lucide-react";

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: "/app", label: "Command Center", icon: LayoutDashboard, end: true },
  { to: "/app/map", label: "Network Map", icon: Globe },
  { to: "/app/simulate", label: "Simulation Studio", icon: Sliders },
  { to: "/app/decisions", label: "Decisions", icon: CheckCircle2 },
  { to: "/app/data", label: "Data Hub", icon: Database },
  { to: "/app/audit", label: "Audit & Security", icon: ShieldAlert },
  { to: "/app/settings", label: "Settings", icon: Settings },
];

const STORAGE_KEY = "supplytwin_sidebar_collapsed";

export default function SideNav() {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // LocalStorage not available or restricted
      }
      return next;
    });
  };

  return (
    <aside
      aria-label="Sidebar Navigation"
      className={`hidden md:flex flex-col shrink-0 border-r border-white/5 glass bg-neutral-950/80 transition-all duration-300 z-30 sticky top-0 h-screen ${
        isCollapsed ? "md:w-[72px] lg:w-[72px]" : "md:w-[72px] lg:w-[264px]"
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center px-4 border-b border-white/5 overflow-hidden">
        <NavLink
          to="/app"
          className="flex items-center gap-3 min-w-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue rounded-xl p-1"
        >
          <div className="w-10 h-10 rounded-xl bg-brand-blue/20 flex items-center justify-center border border-brand-blue/30 glow-blue shrink-0 group-hover:scale-105 transition-transform">
            <Box className="w-5 h-5 text-brand-blue" />
          </div>
          <div
            className={`min-w-0 transition-opacity duration-200 ${
              isCollapsed ? "lg:hidden md:hidden" : "hidden lg:block"
            }`}
          >
            <span className="text-sm font-bold tracking-tight text-white block uppercase leading-tight truncate">
              Agentic <span className="text-brand-blue">SupplyTwin</span>
            </span>
            <span className="text-[9px] text-gray-500 font-mono tracking-widest uppercase block truncate">
              Autonomous Disruption
            </span>
          </div>
        </NavLink>
      </div>

      {/* Nav Items */}
      <nav className="flex-grow p-3 space-y-1.5 overflow-y-auto custom-scrollbar">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue ${
                isActive
                  ? "bg-brand-blue/15 text-white border border-brand-blue/30 shadow-md shadow-brand-blue/10"
                  : "text-gray-400 hover:text-white hover:bg-white/5 border border-transparent"
              }`
            }
            title={label}
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`w-5 h-5 shrink-0 transition-transform group-hover:scale-110 ${
                    isActive ? "text-brand-blue" : "text-gray-400 group-hover:text-gray-200"
                  }`}
                />
                <span
                  className={`truncate transition-opacity duration-200 ${
                    isCollapsed ? "lg:hidden md:hidden" : "hidden lg:block"
                  }`}
                >
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Collapse Toggle Footer (hidden on tablet, visible on desktop) */}
      <div className="p-3 border-t border-white/5 hidden lg:block">
        <button
          type="button"
          onClick={toggleCollapse}
          className="w-full h-10 flex items-center justify-center gap-2 rounded-xl text-xs font-semibold text-gray-400 hover:text-white hover:bg-white/5 border border-white/5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4" />
              <span>Collapse Sidebar</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}

