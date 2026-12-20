import React from "react";
import { AlertTriangle, Info } from "lucide-react";

interface Flag {
  id: string;
  severity: "medium" | "high" | string;
  text: string;
}

interface SynchronyMeterProps {
  score: number;
  label?: string;
  showFlags?: boolean;
  flags?: Flag[];
  className?: string;
}

export const SynchronyMeter: React.FC<SynchronyMeterProps> = ({
  score = 75,
  label = "Optimal Synchrony",
  showFlags = true,
  flags = [],
  className = ""
}) => {
  // SVG gauge circle calculations (radius 50, stroke-width 8, circumference = 2 * pi * r = 314.16)
  const radius = 50;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius; // ~314.16
  
  // We use a 270deg gauge (from 225deg, rotating 270deg to -45deg).
  // Total arc length is 3/4 of overall circle: 270/360 = 0.75
  const arcLength = circumference * 0.75; // ~235.6
  const strokeDashoffset = arcLength - (score / 100) * arcLength;

  // Decide colors based on score
  let strokeColor = "#10B981"; // green
  let glowColor = "rgba(16, 185, 129, 0.3)";
  if (score < 20) {
    strokeColor = "#EF4444"; // red
    glowColor = "rgba(239, 68, 68, 0.3)";
  } else if (score < 45) {
    strokeColor = "#F97316"; // orange
    glowColor = "rgba(249, 115, 22, 0.3)";
  } else if (score < 75) {
    strokeColor = "#F59E0B"; // amber
    glowColor = "rgba(245, 158, 11, 0.3)";
  }

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <div className="relative w-48 h-48 flex items-center justify-center">
        {/* SVG Circle Arc Gauge */}
        <svg className="w-full h-full transform -rotate-225" viewBox="0 0 120 120">
          {/* Track Circle (Background) */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="transparent"
            stroke="rgba(255, 255, 255, 0.05)"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={circumference * 0.25} // blank out bottom 90 deg
            strokeLinecap="round"
          />
          {/* Progress Circle (Foreground) */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="transparent"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset + circumference * 0.25}
            strokeLinecap="round"
            style={{
              transition: "stroke-dashoffset 0.8s ease-out, stroke 0.5s ease"
            }}
          />
        </svg>

        {/* Center Score Readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center mt-4">
          <span className="text-4xl font-extrabold font-sans tracking-tight text-white mb-0.5">
            {score}
          </span>
          <span className="text-[10px] font-mono tracking-widest text-[#F8FAFC]/45 uppercase">
            ALIGNED
          </span>
          <span
            className="text-[11px] font-semibold mt-1 px-2.5 py-0.5 rounded-full border border-white/5 bg-white/[0.02] tracking-wide"
            style={{ color: strokeColor }}
          >
            {label}
          </span>
        </div>
      </div>

      {showFlags && flags && flags.length > 0 && (
        <div className="w-full mt-4 space-y-2 max-h-32 overflow-y-auto pr-1">
          {flags.map((flag) => (
            <div
              key={flag.id}
              className={`flex items-start gap-2.5 p-3 rounded-lg border text-xs leading-relaxed ${
                flag.severity === "high"
                  ? "bg-red-500/5 border-red-500/20 text-red-200"
                  : "bg-amber-500/5 border-amber-500/20 text-amber-200"
              }`}
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-current" />
              <span>{flag.text}</span>
            </div>
          ))}
        </div>
      )}

      {showFlags && (!flags || flags.length === 0) && (
        <div className="flex items-center gap-2 p-3 rounded-lg border border-emerald-500/15 bg-emerald-500/5 text-emerald-200 text-xs w-full mt-4">
          <Info className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>Synchrony coherence levels secure. Continuous cognitive alignment verified.</span>
        </div>
      )}
    </div>
  );
};
