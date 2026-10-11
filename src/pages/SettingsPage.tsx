import React from "react";
import { useNavigate } from "react-router-dom";
import { Settings, User, LogOut, ShieldCheck, Database, Sliders } from "lucide-react";
import { PageHeader, Card, StatusBadge } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useAppContext } from "../context/AppContext";

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const { dataSource, supplyData, clearData } = useAppContext();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleClearData = () => {
    clearData();
    navigate("/setup");
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Settings & System Configuration"
        subtitle="Manage authenticated operator session, dataset connections, and UI preferences."
      />

      {/* User Profile Card */}
      <Card variant="glass" className="p-6">
        <div className="flex items-start justify-between gap-4 pb-6 border-b border-white/5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-blue to-brand-purple p-[1px]">
              <div className="w-full h-full rounded-2xl bg-neutral-950 flex items-center justify-center">
                <User className="w-6 h-6 text-brand-blue" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">{user?.name ?? "Lakki"}</h2>
                <StatusBadge tone="success" size="sm">
                  Active Session
                </StatusBadge>
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                {user?.role ?? "Chief Logistics Officer"} • Operator ID:{" "}
                <span className="font-mono text-gray-300">{user?.operatorId ?? "OP—1"}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="h-10 px-4 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6">
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1">
              Authentication Method
            </span>
            <span className="text-xs font-mono text-white">Client Prototype Session</span>
          </div>
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1">
              Role Authority
            </span>
            <span className="text-xs font-mono text-brand-blue">Decision Review & Sign-Off</span>
          </div>
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1">
              Environment
            </span>
            <span className="text-xs font-mono text-green-400">In-Browser Sandbox</span>
          </div>
        </div>
      </Card>

      {/* Dataset & Storage Management Card */}
      <Card variant="glass" className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-brand-blue/10 border border-brand-blue/20 flex items-center justify-center text-brand-blue">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Data Management</h3>
            <p className="text-xs text-gray-400">
              Active dataset: {dataSource === "demo" ? "VoltEdge Demo Dataset" : "Custom Uploaded Data"}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-white">
              {supplyData
                ? `${supplyData.locations.length} Locations & ${supplyData.routes.length} Routes Loaded`
                : "No dataset currently loaded"}
            </p>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Data is processed strictly in-browser memory and is never persisted to disk or server.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate("/setup")}
              className="h-9 px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white transition-colors cursor-pointer"
            >
              Switch Dataset
            </button>
            {supplyData && (
              <button
                type="button"
                onClick={handleClearData}
                className="h-9 px-3.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-xs font-bold text-red-400 transition-colors cursor-pointer"
              >
                Clear Data
              </button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}

