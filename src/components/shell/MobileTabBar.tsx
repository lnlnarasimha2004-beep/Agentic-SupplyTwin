import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Globe,
  Sliders,
  CheckCircle2,
  MoreHorizontal,
  Database,
  ShieldAlert,
  Settings,
  LogOut,
  ChevronRight,
} from "lucide-react";
import Drawer from "../ui/Drawer";
import { useAuth } from "../../context/AuthContext";

interface TabItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

const TABS: TabItem[] = [
  { to: "/app", label: "Home", icon: LayoutDashboard, end: true },
  { to: "/app/map", label: "Map", icon: Globe },
  { to: "/app/simulate", label: "Simulate", icon: Sliders },
  { to: "/app/decisions", label: "Decisions", icon: CheckCircle2 },
];

export default function MobileTabBar() {
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleNavigation = (path: string) => {
    setIsMoreOpen(false);
    navigate(path);
  };

  const handleLogout = () => {
    setIsMoreOpen(false);
    logout();
    navigate("/login");
  };

  return (
    <>
      <nav
        aria-label="Mobile Navigation Bar"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 glass border-t border-white/10 pb-safe bg-neutral-950/95 backdrop-blur-xl"
      >
        <div className="flex items-center justify-around h-16">
          {TABS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex-1 h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer relative ${
                  isActive ? "text-brand-blue" : "text-gray-400 hover:text-white"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={`w-5 h-5 ${isActive ? "text-brand-blue stroke-[2.5]" : ""}`} />
                  <span
                    className={`text-[10px] font-semibold tracking-tight ${
                      isActive ? "text-white" : ""
                    }`}
                  >
                    {label}
                  </span>
                  {isActive && (
                    <span className="absolute bottom-1 w-6 h-0.5 rounded-full bg-brand-blue" />
                  )}
                </>
              )}
            </NavLink>
          ))}

          {/* More Tab */}
          <button
            type="button"
            onClick={() => setIsMoreOpen(true)}
            className={`flex-1 h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer text-gray-400 hover:text-white ${
              isMoreOpen ? "text-brand-blue" : ""
            }`}
          >
            <MoreHorizontal className="w-5 h-5" />
            <span className="text-[10px] font-semibold tracking-tight">More</span>
          </button>
        </div>
      </nav>

      {/* More Sheet */}
      <Drawer
        isOpen={isMoreOpen}
        onClose={() => setIsMoreOpen(false)}
        title="More Features"
      >
        <div className="space-y-4">
          {/* User card snippet */}
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between">
            <div>
              <p className="font-bold text-sm text-white">{user?.name ?? "Lakki"}</p>
              <p className="text-xs text-gray-400">{user?.role ?? "Chief Logistics Officer"}</p>
            </div>
            <span className="text-[10px] font-mono text-brand-blue px-2 py-1 bg-brand-blue/10 border border-brand-blue/20 rounded-lg">
              {user?.operatorId ?? "OP—1"}
            </span>
          </div>

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => handleNavigation("/app/data")}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl hover:bg-white/5 border border-transparent hover:border-white/5 flex items-center justify-between text-xs font-semibold text-gray-300 hover:text-white transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <Database className="w-4 h-4 text-brand-blue" />
                <span>Data Hub</span>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-600" />
            </button>

            <button
              type="button"
              onClick={() => handleNavigation("/app/audit")}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl hover:bg-white/5 border border-transparent hover:border-white/5 flex items-center justify-between text-xs font-semibold text-gray-300 hover:text-white transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <ShieldAlert className="w-4 h-4 text-brand-purple" />
                <span>Audit & Security</span>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-600" />
            </button>

            <button
              type="button"
              onClick={() => handleNavigation("/app/settings")}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl hover:bg-white/5 border border-transparent hover:border-white/5 flex items-center justify-between text-xs font-semibold text-gray-300 hover:text-white transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <Settings className="w-4 h-4 text-gray-400" />
                <span>Settings</span>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-600" />
            </button>
          </div>

          <div className="pt-2 border-t border-white/5">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 flex items-center gap-3 text-xs font-bold text-red-400 transition-colors cursor-pointer text-left"
            >
              <LogOut className="w-4 h-4" />
              <span>Terminate Session (Logout)</span>
            </button>
          </div>
        </div>
      </Drawer>
    </>
  );
}

