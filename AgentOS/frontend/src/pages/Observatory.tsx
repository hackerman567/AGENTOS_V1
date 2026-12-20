import React, { useEffect, useState } from "react";
import { useAgentStore } from "../store/useAgentStore";
import { useMarketplaceStore } from "../store/useMarketplaceStore";
import { GlassCard } from "../components/ui/GlassCard";
import { AgentEmotionOrb } from "../components/ui/AgentEmotionOrb";
import { Activity, Brain, Server, HeartPulse } from "lucide-react";
import { NeonButton } from "../components/ui/NeonButton";

export const Observatory: React.FC = () => {
  const { agents, loadAgents, loadAllEmotions, swarmMood, loadSwarmMood } = useAgentStore();
  const { installedAgents } = useMarketplaceStore();
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    loadAgents().then(() => {
      loadAllEmotions();
      loadSwarmMood();
    });
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      loadAllEmotions();
      loadSwarmMood();
    }, 5000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const activeAgents = agents.filter(a => installedAgents.includes(a.id));

  return (
    <div className="max-w-7xl mx-auto px-6 pt-24 pb-12 text-[#F8FAFC]">
      <div className="flex justify-between items-end mb-8 border-b border-white/[0.04] pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Swarm Observatory</h1>
          <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">
            Real-time cognitive monitoring · {activeAgents.length} Agents Online
          </p>
        </div>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-xs font-mono text-slate-400 cursor-pointer">
            <input 
              type="checkbox" 
              checked={autoRefresh} 
              onChange={e => setAutoRefresh(e.target.checked)}
              className="accent-cyan-500"
            />
            Auto-Sync (5s)
          </label>
          <NeonButton variant="ghost" size="sm" onClick={() => { loadAllEmotions(); loadSwarmMood(); }}>
            Manual Sync
          </NeonButton>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
        <GlassCard level={2} className="p-6 lg:col-span-3 border-l-[3px] border-l-cyan-400">
          <div className="flex items-start gap-4">
            <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
              <Brain className="h-8 w-8 text-cyan-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-bold text-white mb-1 uppercase font-mono">Global Swarm Coherence</h3>
              <p className="text-xs text-slate-400 mb-4 max-w-2xl">
                The aggregated emotional and cognitive state of all connected agents. High anxiety or burnout may cause pipeline failures.
              </p>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
                <div>
                  <div className="text-[10px] font-mono text-slate-500 uppercase mb-1">Primary State</div>
                  <div className={`text-lg font-bold capitalize ${
                    swarmMood?.overallMood === 'frustrated' ? 'text-red-400' :
                    swarmMood?.overallMood === 'anxious' ? 'text-orange-400' :
                    'text-emerald-400'
                  }`}>
                    {swarmMood?.overallMood || 'Neutral'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono text-slate-500 uppercase mb-1">Anxiety Index</div>
                  <div className="text-lg font-mono font-bold text-orange-400">
                    {(swarmMood?.anxietyIndex || 0).toFixed(1)}%
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono text-slate-500 uppercase mb-1">Confidence</div>
                  <div className="text-lg font-mono font-bold text-emerald-400">
                    {(swarmMood?.confidenceIndex || 0).toFixed(1)}%
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono text-slate-500 uppercase mb-1">Entropy</div>
                  <div className="text-lg font-mono font-bold text-indigo-400">
                    {(swarmMood?.entropyDegree || 0).toFixed(2)} rad
                  </div>
                </div>
              </div>
            </div>
          </div>
        </GlassCard>

        <GlassCard level={1} className="p-6 flex flex-col justify-center border-t-[3px] border-t-pink-500">
          <h3 className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest text-center mb-4">State Distribution</h3>
          <div className="space-y-3">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-emerald-400">Confident</span>
              <span className="text-white">{swarmMood?.confidentCount || 0}</span>
            </div>
            <div className="flex justify-between text-xs font-mono">
              <span className="text-orange-400">Anxious</span>
              <span className="text-white">{swarmMood?.anxiousCount || 0}</span>
            </div>
            <div className="flex justify-between text-xs font-mono">
              <span className="text-red-400">Burnt Out</span>
              <span className="text-white">{swarmMood?.burntOutCount || 0}</span>
            </div>
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-400">Neutral</span>
              <span className="text-white">{swarmMood?.neutralCount || 0}</span>
            </div>
          </div>
        </GlassCard>
      </div>

      <h3 className="font-sans font-bold text-lg text-white mb-6">Active Agent Telemetry</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {activeAgents.map(agent => (
          <GlassCard key={agent.id} level={1} className="p-5 flex flex-col">
            <div className="flex justify-between items-start mb-4 border-b border-white/[0.04] pb-3">
              <div>
                <div className="font-bold text-sm text-white mb-0.5">{agent.name}</div>
                <div className="text-[10px] font-mono text-slate-500 uppercase">{agent.id}</div>
              </div>
              <div className="p-1.5 bg-white/[0.03] rounded-md">
                <Server className="h-4 w-4 text-slate-400" />
              </div>
            </div>
            
            <div className="flex-1 space-y-4">
              <div className="flex justify-between items-center bg-[#05050A] p-3 rounded-lg border border-white/[0.04]">
                <span className="text-xs font-mono text-slate-400">Core Emotion</span>
                <AgentEmotionOrb agentId={agent.id} showLabel size={18} />
              </div>
              
              <div className="flex justify-between items-center bg-[#05050A] p-3 rounded-lg border border-white/[0.04]">
                <span className="text-xs font-mono text-slate-400">Latency</span>
                <span className="text-xs font-mono text-cyan-400 flex items-center gap-1.5">
                  <Activity className="h-3 w-3" /> {agent.avgLatencyMs}ms
                </span>
              </div>
            </div>
          </GlassCard>
        ))}

        {activeAgents.length === 0 && (
          <div className="col-span-full text-center py-12 border border-dashed border-white/10 rounded-xl">
            <HeartPulse className="h-8 w-8 text-slate-600 mx-auto mb-3" />
            <p className="text-sm text-slate-400">No agents are currently installed or active.</p>
          </div>
        )}
      </div>
    </div>
  );
};
