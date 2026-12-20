import React from "react";

interface EmotionBadgeProps {
  emotion: string;
  confidence?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export const EmotionBadge: React.FC<EmotionBadgeProps> = ({
  emotion = "neutral",
  confidence,
  size = "md",
  className = ""
}) => {
  const norm = emotion.toLowerCase();

  const config: Record<string, { bg: string; border: string; text: string; icon: string; label: string }> = {
    frustrated: {
      bg: "bg-red-500/10",
      border: "border-red-500/20",
      text: "text-red-400",
      icon: "😤",
      label: "FRUSTRATED"
    },
    curious: {
      bg: "bg-cyan-500/10",
      border: "border-cyan-500/20",
      text: "text-cyan-400",
      icon: "🤔",
      label: "CURIOUS"
    },
    confident: {
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/20",
      text: "text-emerald-400",
      icon: "💪",
      label: "CONFIDENT"
    },
    confused: {
      bg: "bg-amber-500/10",
      border: "border-amber-500/20",
      text: "text-amber-400",
      icon: "😕",
      label: "CONFUSED"
    },
    anxious: {
      bg: "bg-orange-500/10",
      border: "border-orange-500/20",
      text: "text-orange-400",
      icon: "😟",
      label: "ANXIOUS"
    },
    burnt_out: {
      bg: "bg-rose-600/10",
      border: "border-rose-500/20",
      text: "text-rose-400",
      icon: "🔥",
      label: "BURNT OUT"
    },
    recovering: {
      bg: "bg-purple-500/10",
      border: "border-purple-500/20",
      text: "text-purple-400",
      icon: "🌱",
      label: "RECOVERING"
    },
    neutral: {
      bg: "bg-slate-500/10",
      border: "border-slate-500/20",
      text: "text-slate-400",
      icon: "😐",
      label: "NEUTRAL"
    }
  };

  const current = config[norm] || config.neutral;

  const sizeStyles = {
    sm: "px-2 py-0.5 text-[9px] gap-1",
    md: "px-3 py-1 text-[11px] gap-1.5",
    lg: "px-4 py-2 text-xs gap-2"
  };

  return (
    <span
      className={`inline-flex items-center font-mono font-medium rounded-full border uppercase tracking-wider ${current.bg} ${current.border} ${current.text} ${sizeStyles[size]} ${className}`}
    >
      <span>{current.icon}</span>
      <span>{current.label}</span>
      {confidence !== undefined && (
        <span className="text-white/40 ml-1">({confidence}%)</span>
      )}
    </span>
  );
};
