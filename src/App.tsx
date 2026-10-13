/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import { AuthProvider } from "./context/AuthContext";
import { Toaster } from "sonner";
import LoginPage from "./components/LoginPage";
import IntroPage from "./components/IntroPage";
import DataOnboarding from "./components/DataOnboarding";
import AppShell from "./components/shell/AppShell";
import RequireAuth from "./components/routing/RequireAuth";
import RequireDataset from "./components/routing/RequireDataset";
import { ErrorBoundaryWrapper } from "./components/ui/ErrorBoundary";

import CommandCenterPage from "./pages/CommandCenterPage";
import NetworkMapPage from "./pages/NetworkMapPage";
import SimulationPage from "./pages/SimulationPage";
import DecisionsPage from "./pages/DecisionsPage";
import DataHubPage from "./pages/DataHubPage";
import AuditPage from "./pages/AuditPage";
import SettingsPage from "./pages/SettingsPage";

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <BrowserRouter>
          <Toaster position="top-right" theme="dark" richColors />
          <div className="min-h-dvh bg-app-bg text-gray-100 selection:bg-brand-blue/30 relative overflow-x-hidden">
            {/* Background radial gradients for depth */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
              <div className="hidden sm:block absolute top-0 left-1/4 w-[1000px] h-[600px] bg-brand-blue/15 rounded-full blur-[120px] -translate-y-1/2" />
              <div className="hidden sm:block absolute bottom-0 right-1/4 w-[800px] h-[500px] bg-brand-purple/15 rounded-full blur-[120px] translate-y-1/2" />
              <div className="sm:hidden absolute top-0 left-1/2 w-[300px] h-[300px] bg-brand-blue/10 rounded-full blur-[60px] -translate-x-1/2 -translate-y-1/2" />
            </div>

            {/* Ambient noise texture overlay - hidden on mobile for performance */}
            <div
              className="hidden md:block fixed inset-0 opacity-[0.03] pointer-events-none z-[100]"
              style={{
                backgroundImage:
                  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")",
              }}
            />

            <ErrorBoundaryWrapper>
              <Routes>
                {/* Public route */}
                <Route path="/login" element={<LoginPage />} />

                {/* Protected routes */}
                <Route element={<RequireAuth />}>
                  <Route path="/welcome" element={<IntroPage />} />
                  <Route path="/setup" element={<DataOnboarding />} />

                  {/* Authenticated application area under /app */}
                  <Route path="/app" element={<AppShell />}>
                    {/* Routes requiring loaded supply chain dataset */}
                    <Route element={<RequireDataset />}>
                      <Route index element={<CommandCenterPage />} />
                      <Route path="map" element={<NetworkMapPage />} />
                      <Route path="simulate" element={<SimulationPage />} />
                      <Route path="decisions" element={<DecisionsPage />} />
                      <Route path="data" element={<DataHubPage />} />
                      <Route path="audit" element={<AuditPage />} />
                    </Route>

                    {/* Settings accessible without a loaded dataset */}
                    <Route path="settings" element={<SettingsPage />} />
                  </Route>
                </Route>

                {/* Redirections for root & unknown paths */}
                <Route path="/" element={<Navigate to="/app" replace />} />
                <Route path="*" element={<Navigate to="/app" replace />} />
              </Routes>
            </ErrorBoundaryWrapper>
          </div>
        </BrowserRouter>
      </AppProvider>
    </AuthProvider>
  );
}
