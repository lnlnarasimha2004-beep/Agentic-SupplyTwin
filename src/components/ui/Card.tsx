import React, { type ReactNode, forwardRef, type HTMLAttributes } from "react";

export type CardVariant = "default" | "glass" | "highlighted";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  variant?: CardVariant;
  hoverEffect?: boolean;
  className?: string;
}

const Card = forwardRef<HTMLDivElement, CardProps>(
  (
    {
      children,
      variant = "glass",
      hoverEffect = false,
      className = "",
      ...props
    },
    ref,
  ) => {
    const variantStyles = {
      default: "bg-[#111116] border border-white/10 rounded-2xl",
      glass: "glass rounded-2xl",
      highlighted:
        "glass border border-brand-blue/30 bg-gradient-to-br from-brand-blue/[0.08] to-brand-purple/[0.04] rounded-2xl shadow-xl shadow-brand-blue/10",
    };

    const hoverStyles = hoverEffect
      ? "transition-all duration-200 hover:border-white/20 hover:translate-y-[-2px]"
      : "";

    return (
      <div
        ref={ref}
        className={`${variantStyles[variant]} ${hoverStyles} ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  },
);

Card.displayName = "Card";

export default Card;

