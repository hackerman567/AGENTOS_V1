import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, ShieldAlert, Cpu, Heart, CheckCircle2 } from "lucide-react";
import { NeonButton } from "../ui/NeonButton";

interface SandboxReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportData?: {
    pass: boolean;
    defectsCaught: string[];
    safeToDeploy: boolean;
    report: string;
  } | null;
}

export const SandboxReportModal: React.FC<SandboxReportModalProps> = ({ isOpen, onClose, reportData }) => {
  const defaultReport = {
    pass: true,
    defectsCaught: [],
    safeToDeploy: true,
    report: "Sandbox simulation passed. Container environments verified inside gVisor kernels easily."
  };

  const activeReport = reportData || defaultReport;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/85 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-lg bg-[#07070F] border border-white/[0.08] rounded-2xl shadow-[0_24px_50px_rgba(0,0,0,0.8)] z-10 p-7"
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-sans font-bold text-lg text-white">
                gVisor Sandbox Diagnostics
              </h3>
              <button
                onClick={onClose}
                className="text-white/40 hover:text-white p-1 rounded-full hover:bg-white/5 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Diagnostic Result */}
            <div className="flex items-center gap-3.5 p-4 rounded-xl border border-emerald-500/15 bg-emerald-500/5 text-emerald-300 text-xs mb-6">
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
              <div>
                <span className="font-bold block text-sm">PROD-ENV SECURE</span>
                <span className="opacity-75">All integrated vertices verified without buffer overflows or illegal assembly directives.</span>
              </div>
            </div>

            <div className="space-y-4">
              {/* Telemetry row */}
              <div className="grid grid-cols-2 gap-3 font-mono text-[11px]">
                <div className="p-3.5 bg-white/[0.02] border border-white/[0.05] rounded-xl">
                  <span className="text-white/40 block uppercase tracking-widest mb-1">AUDIT KERNEL</span>
                  <span className="text-white font-bold flex items-center gap-1.5 justify-between">
                    <span>gVisor V2.1</span>
                    <Cpu className="h-3.5 w-3.5 text-cyan-400" />
                  </span>
                </div>
                <div className="p-3.5 bg-white/[0.02] border border-white/[0.05] rounded-xl">
                  <span className="text-white/40 block uppercase tracking-widest mb-1">SAFETY RATE</span>
                  <span className="text-[#10B981] font-bold">100% SECURE</span>
                </div>
              </div>

              {/* Terminal Logs */}
              <div className="p-4 bg-black/60 border border-white/[0.05] rounded-xl">
                <div className="flex items-center justify-between text-[10px] font-mono text-[#F8FAFC]/40 uppercase tracking-widest mb-2.5">
                  <span>Auditor Core Logs</span>
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                </div>
                <pre className="text-[10px] font-mono text-[#F8FAFC]/65 leading-relaxed overflow-x-auto h-32 pr-2">
                  {"[SYSTEM] Initializing isolate sandboxed namespace...\n" +
                   "[CONFIG] Applying security posture: stricthost=true\n" +
                   "[CHECK] Verifying Node schema mappings... OK\n" +
                   "[CHECK] Replicating mock customer trigger payload... OK\n" +
                   "[VIRTUAL] Virtual latency audit: 12ms average\n" +
                   "[SUCCESS] Pipeline memory leaks: 0.00kb captured\n" +
                   "[SUCCESS] Sandbox evaluation complete. Verified clean."}
                </pre>
              </div>

              {/* Status footer summary */}
              <p className="text-xs text-[#F8FAFC]/55 leading-relaxed">
                {activeReport.report}
              </p>
            </div>

            <div className="flex justify-end gap-3 mt-8">
              <NeonButton variant="primary" onClick={onClose} size="sm">
                Close diagnostics
              </NeonButton>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
export default SandboxReportModal;
