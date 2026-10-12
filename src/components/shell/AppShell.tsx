import React from "react";
import { Outlet, useLocation } from "react-router-dom";
import SideNav from "./SideNav";
import TopBar from "./TopBar";
import MobileTabBar from "./MobileTabBar";
import { ErrorBoundaryWrapper } from "../ui/ErrorBoundary";

export default function AppShell() {
  const location = useLocation();
  const isFullBleed = location.pathname === "/app/map";

  return (
    <div className="min-h-screen bg-app-bg text-gray-100 flex selection:bg-brand-blue/30 relative">
      {/* Background ambient radial gradients */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="hidden sm:block absolute top-0 left-1/4 w-[1000px] h-[600px] bg-brand-blue/10 rounded-full blur-[140px] -translate-y-1/2" />
        <div className="hidden sm:block absolute bottom-0 right-1/4 w-[800px] h-[500px] bg-brand-purple/10 rounded-full blur-[140px] translate-y-1/2" />
      </div>

      {/* Side Navigation (Desktop 1024px+ and Tablet 768-1023px rail) */}
      <SideNav />

      {/* Main Document Flow */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Bar */}
        <TopBar />

        {/* Normal document scrollable content area vs full-bleed for Map */}
        <main
          className={
            isFullBleed
              ? "flex-1 p-0 pb-16 md:pb-0 w-full relative overflow-hidden"
              : "flex-1 p-4 sm:p-6 lg:p-8 pb-24 md:pb-8 max-w-7xl w-full mx-auto"
          }
        >
          <ErrorBoundaryWrapper>
            <Outlet />
          </ErrorBoundaryWrapper>
        </main>

        {/* Mobile Bottom Tab Bar (< 768px) */}
        <MobileTabBar />
      </div>
    </div>
  );
}

