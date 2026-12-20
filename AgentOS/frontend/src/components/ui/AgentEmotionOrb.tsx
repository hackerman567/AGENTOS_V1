import React, { useEffect, useState } from "react";
import axios from "axios";

interface AgentEmotionOrbProps {
  agentId?: string;
  emotion?: string; // Optional passed emotion, overrides fetch
  size?: "sm" | "md" | "lg" | number;
  showLabel?: boolean;
  className?: string;
}

const colorMap: Record<string, { color: string; label: string; shadow: string; pulseClass: string }> = {
  confident: {
    color: "#10B981",
    label: "Confident",
    shadow: "shadow-[0_0_20px_rgba(16,185,129,0.5)]",
    pulseClass: "animate-pulse" // Slow steady pulse
  },
  anxious: {
    color: "#F59E0B",
    label: "Anxious",
    shadow: "shadow-[0_0_24px_rgba(245,158,11,0.6)]",
    pulseClass: "animate-[ping_1.2s_cubic-bezier(0,0,0.2,1)_infinite]" // Rapid pulse
  },
  burnt_out: {
    color: "#EF4444",
    label: "Burnt out",
    shadow: "shadow-[0_0_15px_rgba(239,68,68,0.4)]",
    pulseClass: "animate-[pulse_3s_ease-in-out_infinite]" // Slow throb
  },
  recovering: {
    color: "#06B6D4",
    label: "Recovering",
    shadow: "shadow-[0_0_20px_rgba(6,182,212,0.5)]",
    pulseClass: "animate-[pulse_1.5s_ease-in-out_infinite]" // Medium pulse
  },
  neutral: {
    color: "#6B7280",
    label: "Neutral",
    shadow: "shadow-[0_0_10px_rgba(107,114,128,0.3)]",
    pulseClass: "animate-[pulse_4s_ease-in-out_infinite]" // Very slow pulse
  }
};

export const AgentEmotionOrb: React.FC<AgentEmotionOrbProps> = ({
  agentId,
  emotion: passedEmotion,
  size = "md",
  showLabel = false,
  className = ""
}) => {
  const [emotionState, setEmotionState] = useState<string>("neutral");

  useEffect(() => {
    if (passedEmotion) {
      setEmotionState(passedEmotion.toLowerCase());
      return;
    }

    if (!agentId) return;

    const fetchEmotion = async () => {
      try {
        const res = await axios.get(`/api/v1/agents/${agentId}/emotion`);
        setEmotionState(res.data.emotion.toLowerCase());
      } catch (err) {
        console.warn("Fails loading emotion for ", agentId);
      }
    };

    fetchEmotion();
    const interval = setInterval(fetchEmotion, 8000);
    return () => clearInterval(interval);
  }, [agentId, passedEmotion]);

  const config = colorMap[emotionState] || colorMap.neutral;

  // Custom sizing calculations
  let orbSize = 24;
  if (typeof size === "number") {
    orbSize = size;
  } else {
    const sizeMap = { sm: 16, md: 24, lg: 36 };
    orbSize = sizeMap[size] || 24;
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div 
        className="relative flex items-center justify-center shrink-0"
        style={{ width: orbSize, height: orbSize }}
      >
        {/* Core pulsing outer halo */}
        <div 
          className={`absolute rounded-full w-full h-full opacity-40 ${config.pulseClass}`}
          style={{ backgroundColor: config.color }}
        />
        {/* Solid center dot */}
        <div 
          className={`relative rounded-full border border-white/20 ${config.shadow}`}
          style={{ 
            width: Math.max(8, orbSize * 0.6), 
            height: Math.max(8, orbSize * 0.6), 
            backgroundColor: config.color 
          }}
        />
      </div>
      {showLabel && (
        <span 
          className="text-xs font-mono uppercase tracking-wider font-semibold"
          style={{ color: config.color }}
        >
          {config.label}
        </span>
      )}
    </div>
  );
};
