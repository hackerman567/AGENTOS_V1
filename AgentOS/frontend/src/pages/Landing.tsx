import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowRight, Activity, Terminal, BrainCircuit, Globe2 } from "lucide-react";
import { NeonButton } from "../components/ui/NeonButton";
import { GlassCard } from "../components/ui/GlassCard";
import axios from "axios";

export const Landing: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [health, setHealth] = useState<any>(null);

  useEffect(() => {
    // Fetch live backend stats and health
    axios.get("/api/v1/marketplace/stats").then(res => setStats(res.data)).catch(() => {});
    axios.get("/health").then(res => setHealth(res.data)).catch(() => {});
  }, []);

  return (
    <div className="min-h-[calc(100vh-64px)] relative flex flex-col justify-center items-center text-[#F8FAFC] px-6 overflow-hidden pt-12 pb-24">
      {/* Dynamic Background */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.02] z-0 bg-noise" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-indigo-500/10 blur-[120px] rounded-full pointer-events-none" />

      {/* Hero Section */}
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="max-w-4xl mx-auto text-center relative z-10"
      >
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.08] text-[10px] font-mono text-cyan-400 tracking-widest uppercase mb-8">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
          </span>
          AgentOS v4.0 Active
        </div>

        <h1 className="text-5xl md:text-7xl font-sans font-bold tracking-tight mb-6 bg-gradient-to-r from-white via-indigo-200 to-cyan-200 text-transparent bg-clip-text leading-tight">
          The Cognitive Runtime <br/>for Autonomous Swarms
        </h1>
        
        <p className="text-sm md:text-base text-slate-400 mb-10 max-w-2xl mx-auto leading-relaxed">
          AgentOS provides the infrastructure to discover, compose, and deploy multi-agent cognitive pipelines. Integrate enterprise-grade intelligence securely.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link to="/composer">
            <NeonButton variant="primary" className="gap-2 px-8 py-3 w-full sm:w-auto text-sm">
              <Terminal className="h-4 w-4" /> Open Composer
            </NeonButton>
          </Link>
          <Link to="/marketplace">
            <NeonButton variant="ghost" className="gap-2 px-8 py-3 w-full sm:w-auto text-sm">
              <Globe2 className="h-4 w-4" /> Browse Agents
            </NeonButton>
          </Link>
        </div>
      </motion.div>

      {/* Live Stats */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4, duration: 1 }}
        className="mt-24 grid grid-cols-1 md:grid-cols-4 gap-6 w-full max-w-5xl z-10"
      >
        <GlassCard level={1} className="text-center p-6 border-t-[3px] border-t-indigo-500">
          <div className="text-3xl font-mono font-bold text-indigo-400 mb-1">
            {stats?.total_listings ?? "—"}
          </div>
          <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Active Models</div>
        </GlassCard>

        <GlassCard level={1} className="text-center p-6 border-t-[3px] border-t-cyan-400">
          <div className="text-3xl font-mono font-bold text-cyan-400 mb-1">
            {stats?.total_installs != null ? stats.total_installs.toLocaleString() : "—"}
          </div>
          <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Total Installs</div>
        </GlassCard>

        <GlassCard level={1} className="text-center p-6 border-t-[3px] border-t-emerald-400">
          <div className="text-3xl font-mono font-bold text-emerald-400 mb-1 flex items-center justify-center gap-2">
            <Activity className="h-5 w-5" /> 
            {health ? "Online" : "—"}
          </div>
          <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Backend Status</div>
        </GlassCard>

        <GlassCard level={1} className="text-center p-6 border-t-[3px] border-t-pink-400">
          <div className="text-3xl font-mono font-bold text-pink-400 mb-1">
            {stats ? Object.keys(stats.category_distribution || {}).length : "—"}
          </div>
          <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Domains</div>
        </GlassCard>
      </motion.div>

      {/* Footer Info */}
      <div className="mt-24 text-center z-10 max-w-xl">
        <GlassCard level={2} className="p-4 flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <BrainCircuit className="h-5 w-5 text-indigo-400" />
            <span className="text-slate-300">Powered by the AgentOS Intelligence Layer</span>
          </div>
          <Link to="/intelligence" className="text-cyan-400 hover:text-cyan-300 font-mono tracking-wide flex items-center gap-1 group">
            Consult <ArrowRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
          </Link>
        </GlassCard>
      </div>
    </div>
  );
};
