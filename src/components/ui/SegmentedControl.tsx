import React, { type ReactNode, useRef, type KeyboardEvent } from "react";
import { motion } from "motion/react";

export interface SegmentedOption<T extends string = string> {
  id: T;
  label: string;
  icon?: ReactNode;
  badge?: ReactNode;
}

interface SegmentedControlProps<T extends string = string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: "sm" | "md";
  className?: string;
  ariaLabel?: string;
}

export default function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  size = "md",
  className = "",
  ariaLabel = "Segmented Options",
}: SegmentedControlProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = index;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      nextIndex = (index + 1) % options.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      nextIndex = (index - 1 + options.length) % options.length;
    } else {
      return;
    }

    onChange(options[nextIndex].id);
    const buttons = containerRef.current?.querySelectorAll<HTMLButtonElement>("button");
    buttons?.[nextIndex]?.focus();
  };

  const sizeClass = size === "sm" ? "h-8 text-xs p-0.5" : "h-10 text-xs sm:text-sm p-1";
  const buttonPad = size === "sm" ? "px-2.5 py-1" : "px-3.5 py-1.5";

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center rounded-xl bg-neutral-950/70 border border-white/10 ${sizeClass} ${className}`}
    >
      {options.map((option, idx) => {
        const isSelected = option.id === value;
        return (
          <button
            key={option.id}
            role="tab"
            type="button"
            aria-selected={isSelected}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onChange(option.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`relative z-10 flex items-center justify-center gap-1.5 font-semibold rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue ${buttonPad} ${
              isSelected ? "text-white" : "text-gray-400 hover:text-gray-200"
            }`}
          >
            {isSelected && (
              <motion.div
                layoutId={`segmented-active-${ariaLabel}`}
                className="absolute inset-0 bg-white/10 rounded-lg shadow-sm border border-white/10 -z-10"
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
            {option.icon && <span className="shrink-0">{option.icon}</span>}
            <span>{option.label}</span>
            {option.badge && <span className="shrink-0">{option.badge}</span>}
          </button>
        );
      })}
    </div>
  );
}

