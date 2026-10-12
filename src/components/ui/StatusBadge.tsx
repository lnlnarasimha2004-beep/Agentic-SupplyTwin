import React, { type ReactNode } from "react";

export type StatusTone = "success" | "info" | "warning" | "danger" | "neutral" | "accent";

interface StatusBadgeProps {
  key?: React.Key;
  children: ReactNode;
  tone?: StatusTone;
  icon?: ReactNode;
  pulse?: boolean;
  className?: string;
  size?: "sm" | "md";
}

const TONE_CLASSES: Record<StatusTone, { badge: string; pulse: string }> = {
  success: {
    badge: "bg-green-500/10 text-green-400 border-green-500/20",
    pulse: "bg-green-400",
  },
  info: {
    badge: "bg-brand-blue/10 text-brand-blue border-brand-blue/20",
    pulse: "bg-brand-blue",
  },
  warning: {
    badge: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    pulse: "bg-amber-400",
  },
  danger: {
    badge: "bg-red-500/10 text-red-400 border-red-500/20",
    pulse: "bg-red-400",
  },
  neutral: {
    badge: "bg-white/5 text-gray-300 border-white/10",
    pulse: "bg-gray-400",
  },
  accent: {
    badge: "bg-brand-purple/10 text-brand-purple border-brand-purple/20",
    pulse: "bg-brand-purple",
  },
};

export default function StatusBadge({
  children,
  tone = "neutral",
  icon,
  pulse = false,
  className = "",
  size = "md",
}: StatusBadgeProps) {
  const { badge, pulse: pulseColor } = TONE_CLASSES[tone];
  const sizeClasses =
    size === "sm"
      ? "text-[10px] px-2 py-0.5"
      : "text-xs px-2.5 py-1";

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded-full border tracking-wide uppercase font-mono ${badge} ${sizeClasses} ${className}`}
    >
      {pulse && (
        <span className="relative flex h-2 w-2">
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${pulseColor}`}
          />
          <span
            className={`relative inline-flex rounded-full h-2 w-2 ${pulseColor}`}
          />
        </span>
      )}
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}

