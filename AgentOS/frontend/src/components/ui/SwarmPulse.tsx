import React from "react";
import { motion } from "motion/react";
import { AgentEmotionOrb } from "./AgentEmotionOrb";

interface SwarmPulseProps {
  agentIds?: string[];
  size?: "sm" | "md";
  className?: string;
}

export const SwarmPulse: React.FC<SwarmPulseProps> = ({
  agentIds = ["sentir-care", "nova-sync", "holo-sec"],
  size = "md",
  className = ""
}) => {
  const customOrbs = [
    { id: agentIds[0] || "sentir-care", x: "15%", y: "45%", emotion: "recovering" },
    { id: agentIds[1] || "nova-sync", x: "50%", y: "15%", emotion: "confident" },
    { id: agentIds[2] || "holo-sec", x: "85%", y: "75%", emotion: "anxious" }
  ];

  return (
    <div className={`relative w-full h-32 border border-white/[0.04] bg-white/[0.01] rounded-xl overflow-hidden flex items-center justify-center ${className}`}>
      {/* Animated SVG Topology background lines */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" xmlns="http://www.w3.org/2000/svg">
        {/* Connector lines */}
        <line x1="15%" y1="45%" x2="50%" y2="15%" stroke="rgba(99, 102, 241, 0.15)" strokeWidth="1.5" />
        <line x1="50%" y1="15%" x2="85%" y2="75%" stroke="rgba(99, 102, 241, 0.15)" strokeWidth="1.5" strokeDasharray="4 4" />
        <line x1="15%" y1="45%" x2="85%" y2="75%" stroke="rgba(6, 182, 212, 0.15)" strokeWidth="1" />

        {/* Floating signaling dots along the connector channels */}
        <motion.circle
          cx="15%"
          cy="45%"
          r="2.5"
          fill="#06B6D4"
          animate={{
            cx: ["15%", "50%"],
            cy: ["45%", "15%"]
          }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: "linear"
          }}
        />
        <motion.circle
          cx="50%"
          cy="15%"
          r="2.5"
          fill="#6366F1"
          animate={{
            cx: ["50%", "85%"],
            cy: ["15%", "75%"]
          }}
          transition={{
            duration: 2.5,
            repeat: Infinity,
            ease: "linear"
          }}
        />
      </svg>

      {/* Positioned Agent Orbs */}
      {customOrbs.map((orb, index) => (
        <div
          key={orb.id || index}
          style={{ position: "absolute", left: orb.x, top: orb.y, transform: "translate(-50%, -50%)" }}
          className="flex flex-col items-center"
        >
          <AgentEmotionOrb agentId={orb.id} emotion={orb.emotion} size={size === "sm" ? 18 : 28} />
          {size !== "sm" && (
            <span className="text-[8px] font-mono tracking-widest text-[#F8FAFC]/40 mt-1 uppercase scale-95 uppercase">
              Agent #{index + 1}
            </span>
          )}
        </div>
      ))}

      {/* Subtle bottom scanline pulse */}
      <motion.div
        className="absolute bottom-0 left-0 w-full h-[1px] bg-indigo-500/10 shadow-[0_0_8px_rgba(99,102,241,0.5)] pointer-events-none"
        animate={{ y: [-128, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
      />
    </div>
  );
};
