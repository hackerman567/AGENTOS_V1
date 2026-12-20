import React from "react";
import { motion } from "motion/react";
import { Loader2 } from "lucide-react";

interface NeonButtonProps {
  children: React.ReactNode;
  variant?: "primary" | "ghost" | "danger" | "success" | "warning";
  size?: "sm" | "md" | "lg";
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
  type?: "button" | "submit" | "reset";
  id?: string;
}

export const NeonButton: React.FC<NeonButtonProps> = ({
  children,
  variant = "primary",
  size = "md",
  onClick,
  loading = false,
  disabled = false,
  className = "",
  type = "button",
  id
}) => {
  const baseStyles = "relative inline-flex items-center justify-center font-semibold rounded-full overflow-hidden transition-all duration-200 uppercase tracking-wider font-mono text-xs";
  
  const sizeStyles = {
    sm: "px-4 py-2 text-[10px]",
    md: "px-6 py-3 text-xs",
    lg: "px-8 py-4 text-sm"
  };

  const variantStyles = {
    primary: "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-[0_0_20px_rgba(99,102,241,0.3)] hover:shadow-[0_0_35px_rgba(99,102,241,0.5)] border-none",
    ghost: "border border-white/10 text-white hover:border-indigo-500 hover:bg-white/5",
    danger: "border border-red-500/30 text-red-400 bg-red-950/10 hover:border-red-500 hover:shadow-[0_0_20px_rgba(239,68,68,0.2)]",
    success: "border border-emerald-500/30 text-emerald-400 bg-emerald-950/10 hover:border-emerald-500 hover:shadow-[0_0_20px_rgba(16,185,129,0.2)]",
    warning: "border border-amber-500/30 text-amber-400 bg-amber-950/10 hover:border-amber-500 hover:shadow-[0_0_20px_rgba(245,158,11,0.2)]"
  };

  const isDisabled = disabled || loading;

  return (
    <motion.button
      id={id}
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      whileTap={{ scale: 0.95 }}
      whileHover={{ scale: 1.02 }}
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${isDisabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"} ${className}`}
    >
      {loading ? (
        <span className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-current" />
          <span>Processing</span>
        </span>
      ) : (
        children
      )}
    </motion.button>
  );
};
