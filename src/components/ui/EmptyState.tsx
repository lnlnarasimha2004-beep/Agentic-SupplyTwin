import React, { type ReactNode } from "react";
import Card from "./Card";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  message: string;
  action?: ReactNode;
  className?: string;
}

export default function EmptyState({
  icon,
  title,
  message,
  action,
  className = "",
}: EmptyStateProps) {
  return (
    <Card
      variant="glass"
      className={`p-8 sm:p-12 text-center flex flex-col items-center justify-center border-dashed border-white/10 ${className}`}
    >
      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-brand-blue mb-4 shadow-lg shadow-black/20">
        {icon}
      </div>
      <h3 className="text-base sm:text-lg font-bold text-white mb-2 tracking-tight">
        {title}
      </h3>
      <p className="text-xs sm:text-sm text-gray-400 max-w-md leading-relaxed mb-6">
        {message}
      </p>
      {action && <div className="flex items-center gap-3">{action}</div>}
    </Card>
  );
}

