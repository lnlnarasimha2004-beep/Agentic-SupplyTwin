import React from "react";

interface SkeletonProps {
  className?: string;
  variant?: "text" | "rect" | "circle";
}

export default function Skeleton({
  className = "",
  variant = "rect",
}: SkeletonProps) {
  const variantClasses = {
    text: "h-4 rounded",
    rect: "rounded-xl",
    circle: "rounded-full",
  };

  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-white/5 border border-white/5 ${variantClasses[variant]} ${className}`}
    />
  );
}

