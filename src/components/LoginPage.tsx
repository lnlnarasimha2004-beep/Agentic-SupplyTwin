/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { Lock, User, KeyRound, AlertCircle, ChevronRight, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useAppContext } from "../context/AppContext";

interface LoginPageProps {
  onLogin?: () => void;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const { login, isAuthenticated, hasSeenWelcome } = useAuth();
  const { supplyData } = useAppContext();
  const navigate = useNavigate();

  // If already authenticated, redirect sensibly
  useEffect(() => {
    if (isAuthenticated) {
      if (!hasSeenWelcome) {
        navigate("/welcome", { replace: true });
      } else if (!supplyData) {
        navigate("/setup", { replace: true });
      } else {
        navigate("/app", { replace: true });
      }
    }
  }, [isAuthenticated, hasSeenWelcome, supplyData, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const result = await login(username, password);
      if (result.success) {
        onLogin?.();
        if (!hasSeenWelcome) {
          navigate("/welcome");
        } else if (!supplyData) {
          navigate("/setup");
        } else {
          navigate("/app");
        }
      } else {
        setError(result.error ?? "Invalid credentials. Please try again.");
      }
    } catch {
      setError("An unexpected error occurred during authentication.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickFill = () => {
    setUsername("Lakki");
    setPassword("Lakki1234");
    setError("");
  };

  return (
    <div className="relative z-10 flex items-center justify-center min-h-dvh w-full px-4 py-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md"
      >
        <div className="glass p-6 sm:p-8 rounded-3xl overflow-hidden relative group">
          {/* Decorative glow background element */}
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-brand-blue/20 rounded-full blur-[60px] group-hover:bg-brand-blue/30 transition-all duration-700" />
          <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-brand-purple/20 rounded-full blur-[60px] group-hover:bg-brand-purple/30 transition-all duration-700" />

          <div className="relative z-10">
            <div className="flex flex-col items-center mb-8">
              <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 20 }}
                className="w-16 h-16 bg-gradient-to-br from-brand-blue to-brand-purple rounded-2xl flex items-center justify-center shadow-lg shadow-brand-blue/20 mb-4"
              >
                <Lock className="text-white w-8 h-8" />
              </motion.div>
              <h1 className="text-[clamp(1.5rem,6vw,2rem)] font-bold tracking-tight text-white mb-2">
                Welcome Back
              </h1>
              <p className="text-gray-400 text-sm">Sign in to access your digital twin</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-widest pl-1">
                  Username
                </label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/50 focus:border-brand-blue/50 transition-all placeholder:text-gray-600 text-sm"
                    placeholder="Enter username (e.g. Lakki)"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-widest pl-1">
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/50 focus:border-brand-blue/50 transition-all placeholder:text-gray-600 text-sm"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>

              <AnimatePresence mode="wait">
                {error && (
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 flex items-center gap-3 text-red-400 text-xs"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full relative overflow-hidden group/btn rounded-2xl cursor-pointer"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-brand-blue to-brand-purple opacity-100 group-hover/btn:scale-105 transition-transform duration-500" />
                <div className="relative z-10 flex items-center justify-center gap-2 py-3.5 px-6 text-white font-semibold shadow-xl shadow-brand-blue/20">
                  {isLoading ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                    />
                  ) : (
                    <>
                      Sign In
                      <ChevronRight className="w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />
                    </>
                  )}
                </div>
              </button>

              {/* Quick Fill Demo Helper Button */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleQuickFill}
                  className="w-full py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-gray-300 hover:text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-brand-blue" />
                  <span>Fill Demo Credentials (Lakki / Lakki1234)</span>
                </button>
              </div>
            </form>

            <div className="mt-8 pt-6 border-t border-white/5 text-center">
              <p className="text-gray-500 text-xs">
                Protected supply chain intelligence system.
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
