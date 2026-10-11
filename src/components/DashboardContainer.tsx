/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from "motion/react";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import DigitalTwin from "./DigitalTwin";
import InsightsPanel from "./InsightsPanel";
import AIEvaluation from "./AIEvaluation";
import DataOnboarding from "./DataOnboarding";
import RouteMatrix from "./RouteMatrix";
import { useAppContext } from "../context/AppContext";

export default function DashboardContainer() {
  const { supplyData } = useAppContext();

  return (
    <div className="relative z-10 flex flex-col h-full overflow-hidden">
      {/* Dashboard-specific background glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[800px] bg-brand-blue/10 rounded-full blur-[150px] opacity-50" />
      </div>
      
      <Navbar />

      {supplyData ? (
        <>
          <main className="flex flex-grow min-h-0">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="flex h-full"
            >
              <Sidebar />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="flex-grow flex flex-col h-full min-w-0"
            >
              <DigitalTwin />
              <RouteMatrix />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="flex h-full"
            >
              <InsightsPanel />
            </motion.div>
          </main>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <AIEvaluation />
          </motion.div>
        </>
      ) : (
        <main className="flex flex-grow min-h-0">
          <DataOnboarding />
        </main>
      )}
    </div>
  );
}
