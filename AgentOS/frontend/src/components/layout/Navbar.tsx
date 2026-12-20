import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useSessionStore } from "../../store/useSessionStore";
import { Sparkles, Terminal, Activity, HelpCircle } from "lucide-react";
import { EmotionBadge } from "../ui/EmotionBadge";

export const Navbar: React.FC = () => {
  const location = useLocation();
  const { currentEmotion } = useSessionStore();

  const links = [
    { path: "/", label: "Home" },
    { path: "/marketplace", label: "Marketplace" },
    { path: "/composer", label: "Composer" },
    { path: "/intelligence", label: "Intelligence" },
    { path: "/studio", label: "Portal" },
    { path: "/observatory", label: "Observatory" },
    { path: "/developer", label: "Dev Hub" },
    { path: "/aws-deploy", label: "AWS" }
  ];

  return (
    <header className="fixed top-0 left-0 w-full h-16 bg-[#080810]/50 backdrop-blur-2xl border-b border-white/[0.06] z-[1000] px-6 transition-all duration-300">
      {/* Emotion-Sensitive Dynamic Underline Accent of the Header */}
      <div 
        className="absolute bottom-0 left-0 h-[1.5px] transition-all duration-1000 ease-out"
        style={{ 
          width: "100%", 
          backgroundColor: "var(--emotion-color, #6366F1)",
          boxShadow: "0 0 12px var(--emotion-color, #6366F1)"
        }}
      />

      <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-4">
        {/* Left Side: Animated SVG Circuit Board Logo + Wordmark */}
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <svg 
            className="w-7 h-7 text-white" 
            viewBox="0 0 32 32" 
            fill="none" 
            xmlns="http://www.w3.org/2000/svg"
          >
            <path 
              d="M16 4V12M16 12L10 18M16 12L22 18M10 18H6M10 18V24M22 18H26M22 18V24" 
              stroke="currentColor" 
              strokeWidth="2.5" 
              strokeLinecap="round" 
            />
            {/* Pulsing visual nodes */}
            <circle cx="16" cy="4" r="2.5" fill="var(--emotion-color)" className="animate-ping" style={{ transformOrigin: "16px 4px" }} />
            <circle cx="6" cy="18" r="2.5" fill="#06B6D4" />
            <circle cx="26" cy="18" r="2.5" fill="#06B6D4" />
          </svg>
          <span className="font-extrabold font-sans text-lg tracking-tight text-white group-hover:text-indigo-400 transition-colors duration-150">
            Agent<span className="text-indigo-500 font-normal">OS</span>
          </span>
        </Link>

        {/* Center: Interactive Nav links with bottom border slide underneath on hover */}
        <nav className="hidden md:flex items-center gap-4 lg:gap-6">
          {links.map((link) => {
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`relative py-1 text-[11px] font-mono tracking-wider uppercase whitespace-nowrap transition-all duration-200 ${
                  isActive 
                    ? "text-white font-medium" 
                    : "text-[#F8FAFC]/55 hover:text-white"
                }`}
              >
                {/* Underline on hover or active */}
                <span>{link.label}</span>
                {isActive && (
                  <span 
                    className="absolute -bottom-1.5 left-0 w-full h-[2px] rounded-full transition-all duration-300"
                    style={{ backgroundColor: "var(--emotion-color)", boxShadow: "0 0 8px var(--emotion-color)" }}
                  />
                )}
                {!isActive && (
                  <span className="absolute -bottom-1.5 left-0 w-0 h-[1.5px] bg-indigo-400 group-hover:w-full transition-all duration-200" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Operational controls / Session statuses */}
        <div className="flex items-center gap-4">
          {/* Active session tracker dot */}
          <div className="hidden lg:flex items-center gap-2 px-3 py-1 bg-white/[0.02] border border-white/[0.05] rounded-full">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-mono text-emerald-400/80 uppercase tracking-wider">
              Network Active
            </span>
          </div>

          {/* Core global emotion indicator badge */}
          <EmotionBadge emotion={currentEmotion} size="sm" className="hidden sm:inline-flex" />

        </div>
      </div>
    </header>
  );
};
export default Navbar;
