import React, { type ReactNode, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X } from "lucide-react";

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "md:max-w-sm",
  md: "md:max-w-md",
  lg: "md:max-w-lg",
  xl: "md:max-w-xl",
};

export default function Drawer({
  isOpen,
  onClose,
  title,
  children,
  size = "md",
  className = "",
}: DrawerProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            aria-hidden="true"
          />

          {/* Desktop Drawer (Right Side) */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className={`hidden md:flex ml-auto relative w-full ${SIZE_CLASSES[size]} h-full bg-neutral-950 border-l border-white/10 glass flex-col shadow-2xl z-10 ${className}`}
            role="dialog"
            aria-modal="true"
            aria-label={title ?? "Drawer"}
          >
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-white/10 shrink-0">
              {title && (
                <h2 className="text-base font-bold text-white tracking-tight">
                  {title}
                </h2>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-xl hover:bg-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                aria-label="Close drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-grow overflow-y-auto custom-scrollbar p-4 sm:p-5">
              {children}
            </div>
          </motion.div>

          {/* Mobile Bottom Sheet (< 768px) */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            className={`md:hidden mt-auto relative w-full max-h-[85vh] bg-neutral-950 border-t border-white/10 glass rounded-t-3xl flex flex-col shadow-2xl z-10 pb-safe ${className}`}
            role="dialog"
            aria-modal="true"
            aria-label={title ?? "Drawer"}
          >
            {/* Grab handle */}
            <div className="w-12 h-1 bg-white/20 rounded-full mx-auto my-3 shrink-0" />
            <div className="flex items-center justify-between px-5 pb-3 border-b border-white/10 shrink-0">
              {title && (
                <h2 className="text-base font-bold text-white tracking-tight">
                  {title}
                </h2>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-xl hover:bg-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue ml-auto"
                aria-label="Close sheet"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-grow overflow-y-auto custom-scrollbar p-5">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

