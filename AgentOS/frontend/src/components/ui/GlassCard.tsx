import React from "react";
import { motion } from "motion/react";

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  level?: 1 | 2 | 3;
  onClick?: () => void;
  id?: string;
  // glow parameter to highlight card margins with an emotion-sensitive or custom variable
  glow?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = "",
  level = 2,
  onClick,
  id,
  glow = false
}) => {
  // Styles for different z-depth glass levels
  const levelStyles = {
    1: {
      background: "rgba(255, 255, 255, 0.012)",
      backdropFilter: "blur(40px) saturate(180%)",
      WebkitBackdropFilter: "blur(40px) saturate(180%)",
      border: "1px solid rgba(255, 255, 255, 0.04)"
    },
    2: {
      background: "rgba(255, 255, 255, 0.025)",
      backdropFilter: "blur(20px) saturate(150%)",
      WebkitBackdropFilter: "blur(20px) saturate(150%)",
      border: "1px solid rgba(255, 255, 255, 0.08)"
    },
    3: {
      background: "rgba(99, 102, 241, 0.06)",
      backdropFilter: "blur(20px)",
      WebkitBackdropFilter: "blur(20px)",
      border: "1px solid rgba(99, 102, 241, 0.25)"
    }
  };

  const selectedStyle = levelStyles[level];

  // Base card element
  if (level === 1) {
    return (
      <div
        id={id}
        onClick={onClick}
        style={selectedStyle}
        className={`rounded-2xl p-7 transition-all duration-300 relative overflow-hidden ${glow ? "glow-indigo" : ""} ${className}`}
      >
        {children}
      </div>
    );
  }

  // Active level 2 & 3 support rising hover micro-interactions
  return (
    <motion.div
      id={id}
      onClick={onClick}
      style={selectedStyle}
      whileHover={{
        y: -4,
        borderColor: level === 2 ? "rgba(99, 102, 241, 0.5)" : "rgba(99, 102, 241, 0.7)",
        boxShadow: "0 20px 60px rgba(0,0,0,0.6), 0 0 25px rgba(99,102,241,0.15)"
      }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={`rounded-2xl p-7 relative overflow-hidden cursor-pointer ${className} ${glow ? "glow-indigo" : ""}`}
    >
      {/* Soft inner glow line */}
      <div className="absolute inset-0 border-t border-white/[0.05] pointer-events-none rounded-2xl" />
      {children}
    </motion.div>
  );
};
