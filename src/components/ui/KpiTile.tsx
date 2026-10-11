import React, { type ReactNode } from "react";
import Card from "./Card";

export interface KpiTileProps {
  label: string;
  value: string | number;
  delta?: string;
  deltaTone?: "good" | "bad" | "neutral";
  icon?: ReactNode;
  accent?: "blue" | "purple" | "green" | "red" | "neutral";
  subtitle?: string;
  className?: string;
}

const ACCENT_STYLES: Record<string, { iconBg: string; text: string }> = {
  blue: {
    iconBg: "bg-brand-blue/10 border-brand-blue/20 text-brand-blue",
    text: "text-brand-blue",
  },
  purple: {
    iconBg: "bg-brand-purple/10 border-brand-purple/20 text-brand-purple",
    text: "text-brand-purple",
  },
  green: {
    iconBg: "bg-green-500/10 border-green-500/20 text-green-400",
    text: "text-green-400",
  },
  red: {
    iconBg: "bg-red-500/10 border-red-500/20 text-red-400",
    text: "text-red-400",
  },
  neutral: {
    iconBg: "bg-white/5 border-white/10 text-gray-300",
    text: "text-gray-300",
  },
};

export default function KpiTile({
  label,
  value,
  delta,
  deltaTone = "neutral",
  icon,
  accent = "blue",
  subtitle,
  className = "",
}: KpiTileProps) {
  const accentStyle = ACCENT_STYLES[accent] ?? ACCENT_STYLES.blue;
  const deltaColor =
    deltaTone === "good"
      ? "text-green-400 bg-green-500/10 border-green-500/20"
      : deltaTone === "bad"
        ? "text-red-400 bg-red-500/10 border-red-500/20"
        : "text-gray-400 bg-white/5 border-white/10";

  return (
    <Card hoverEffect className={`p-4 sm:p-5 flex flex-col justify-between ${className}`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
          {label}
        </span>
        {icon && (
          <div
            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${accentStyle.iconBg}`}
          >
            {icon}
          </div>
        )}
      </div>

      <div>
        <div className="flex items-baseline gap-2.5 flex-wrap">
          <span className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            {value}
          </span>
          {delta && (
            <span
              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${deltaColor}`}
            >
              {delta}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="mt-1 text-xs text-gray-400 leading-snug">
            {subtitle}
          </p>
        )}
      </div>
    </Card>
  );
}

