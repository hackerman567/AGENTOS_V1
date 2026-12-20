import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Check, CloudDownload, Terminal } from "lucide-react";
import { Agent } from "../../types";
import { useMarketplaceStore } from "../../store/useMarketplaceStore";
import { NeonButton } from "../ui/NeonButton";
import { GlassCard } from "../ui/GlassCard";
import toast from "react-hot-toast";

interface InstallAgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  agent: Agent | null;
}

export const InstallAgentModal: React.FC<InstallAgentModalProps> = ({ isOpen, onClose, agent }) => {
  const { installAgent } = useMarketplaceStore();
  const [installing, setInstalling] = useState(false);
  const [step, setStep] = useState<"ready" | "success">("ready");

  if (!agent) return null;

  const handleInstall = async () => {
    setInstalling(true);
    // Simulate container download & verification in isolated sandbox
    setTimeout(async () => {
      await installAgent(agent.id);
      setInstalling(false);
      setStep("success");
      toast.success(`${agent.name} fully integrated across local clusters!`, {
        duration: 4000,
        style: {
          background: "rgba(13, 13, 26, 0.95)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          color: "#fff"
        }
      });
    }, 1800);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-lg overflow-hidden bg-[#07070F] border border-white/[0.08] rounded-2xl shadow-[0_24px_50px_rgba(0,0,0,0.8)] z-10"
          >
            {/* Top color strip */}
            <div className="h-[3px] bg-gradient-to-r from-indigo-500 via-cyan-400 to-indigo-600" />

            <div className="p-7">
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-sans font-bold text-lg text-white">
                  {step === "ready" ? "Configure Core Integration" : "Operational Alignment Established"}
                </h3>
                <button
                  onClick={onClose}
                  className="text-white/40 hover:text-white p-1 rounded-full hover:bg-white/5 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {step === "ready" ? (
                <div>
                  <div className="flex items-start gap-4 mb-6">
                    <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                      <CloudDownload className="h-6 w-6" />
                    </div>
                    <div>
                      <h4 className="font-sans font-semibold text-white">{agent.name}</h4>
                      <span className="text-[10px] font-mono text-[#F8FAFC]/45 uppercase tracking-wider block mt-0.5">
                        BY {agent.developer} · TIER: {agent.trustStatus}
                      </span>
                      <p className="text-xs text-white/60 leading-relaxed mt-2">
                        This workflow initializes in standard container sandboxes. Security rating guarantees gVisor isolated kernels and fully vetted schema integrity.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4 mb-2">
                    <div className="p-4 bg-white/[0.02] border border-white/[0.05] rounded-xl flex justify-between items-center text-xs">
                      <span className="text-white/50">Pricing Structure:</span>
                      <span className="font-mono text-cyan-400 uppercase font-semibold">
                        {agent.priceMode === "free" ? "Free" : agent.priceMode === "per_call" ? `$${agent.price} / call` : `$${agent.price} / month`}
                      </span>
                    </div>

                    <div className="p-4 bg-white/[0.02] border border-white/[0.05] rounded-xl flex justify-between items-center text-xs">
                      <span className="text-white/50">Average Latency:</span>
                      <span className="font-mono text-emerald-400 font-semibold">{agent.avgLatencyMs}ms</span>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 mt-8">
                    <NeonButton variant="ghost" onClick={onClose}>
                      Cancel
                    </NeonButton>
                    <NeonButton variant="primary" onClick={handleInstall} loading={installing}>
                      Authorize and Install
                    </NeonButton>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <div className="mx-auto w-12 h-12 rounded-full border border-emerald-500/20 bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-4 animate-bounce">
                    <Check className="h-6 w-6" />
                  </div>
                  <h4 className="font-sans font-bold text-white text-base">Cluster Active</h4>
                  <p className="text-xs text-white/50 max-w-sm mx-auto mt-2 leading-relaxed">
                    The {agent.name} has been certified and synchronized. Use the Composer to route inputs through its secure ports.
                  </p>

                  <div className="mt-6 p-4 bg-black/60 border border-white/[0.05] rounded-lg text-left">
                    <div className="flex items-center gap-2 mb-2 text-[10px] font-mono text-[#F8FAFC]/45 tracking-widest upper">
                      <Terminal className="h-3 w-3 text-cyan-400" />
                      <span>INITIALIZATION VECTOR</span>
                    </div>
                    <pre className="text-[10px] font-mono text-indigo-300 overflow-x-auto">
                      npx agentos install {agent.id} --cluster=prod-v4
                    </pre>
                  </div>

                  <div className="flex justify-center mt-8">
                    <NeonButton variant="primary" onClick={onClose} size="sm">
                      Acknowledge status
                    </NeonButton>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
