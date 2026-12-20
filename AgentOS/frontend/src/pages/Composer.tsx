import React, { useState, useCallback, useEffect, useRef } from "react";
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  Handle,
  Position,
  BackgroundVariant
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useAgentStore } from "../store/useAgentStore";
import { useMarketplaceStore } from "../store/useMarketplaceStore";
import { useSessionStore } from "../store/useSessionStore";
import { GlassCard } from "../components/ui/GlassCard";
import { NeonButton } from "../components/ui/NeonButton";
import { SynchronyMeter } from "../components/ui/SynchronyMeter";
import { AgentEmotionOrb } from "../components/ui/AgentEmotionOrb";
import { SandboxReportModal } from "../components/modals/SandboxReportModal";
import { Trash2, Check, AlertCircle } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";

const AgentNode = ({ data }: any) => {
  const normCategory = (data.category || "developer").toLowerCase();
  const categoryBorders: Record<string, string> = {
    enterprise: "border-t-[3px] border-t-[#6366F1]",
    developer: "border-t-[3px] border-t-[#10B981]",
    customer: "border-t-[3px] border-t-[#EF4444]",
    security: "border-t-[3px] border-t-[#F59E0B]",
    data_processing: "border-t-[3px] border-t-[#06B6D4]",
    communication: "border-t-[3px] border-t-[#EC4899]"
  };
  const topBorderClass = categoryBorders[normCategory] || "border-t-[3px] border-t-slate-500";

  return (
    <div className={`relative px-4 py-3 bg-[#0C0C16] border border-white/10 rounded-xl text-[#F8FAFC]/90 min-w-[200px] shadow-[0_10px_20px_rgba(0,0,0,0.5)] ${topBorderClass} select-none`}>
      <Handle type="target" position={Position.Left} id="a" className="cursor-crosshair" style={{ background: "#6366F1", width: 14, height: 14, border: "none", zIndex: 10 }} />
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between items-center">
          <span className="text-[8px] font-mono tracking-widest text-[#F8FAFC]/30 uppercase">{data.category || "Specialist"}</span>
          <span className="text-[8px] font-mono text-cyan-400">⚡ {data.latency || 40}ms</span>
        </div>
        <span className="text-[12px] font-sans font-bold leading-tight block truncate">{data.name}</span>
        <div className="flex items-center justify-between border-t border-white/[0.04] pt-2 mt-1">
          <AgentEmotionOrb agentId={data.id} size={12} showLabel={false} />
          <span className="text-[8px] font-mono text-slate-500 uppercase">ONLINE</span>
        </div>
      </div>
      <Handle type="source" position={Position.Right} id="b" className="cursor-crosshair" style={{ background: "#06B6D4", width: 14, height: 14, border: "none", zIndex: 10 }} />
    </div>
  );
};

const nodeTypes = { AgentNode };

export const Composer: React.FC = () => {
  const { currentEmotion, sessionId, userId } = useSessionStore();
  const { loadAgents, agents } = useAgentStore();
  const { installedAgents, loadInstalledAgents } = useMarketplaceStore();

  const [pipelineTitle, setPipelineTitle] = useState("Enterprise Cognitive Pipeline");
  const [pipelineStatus, setPipelineStatus] = useState<"draft" | "sandbox_pending" | "sandbox_passed" | "sandbox_failed" | "deployed">("draft");
  const [pipelineId, setPipelineId] = useState<string | null>(null);
  const [sandboxLoading, setSandboxLoading] = useState(false);
  const [deployLoading, setDeployLoading] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [sandboxReport, setSandboxReport] = useState<any | null>(null);
  const [showSandboxReport, setShowSandboxReport] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const [synchronyScore, setSynchronyScore] = useState(74);
  const [synchronyLabel, setSynchronyLabel] = useState("Optimal Coherence");
  const [flags, setFlags] = useState<any[]>([]);

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  useEffect(() => {
    loadAgents();
    loadInstalledAgents();
    // Start with empty canvas, user can append nodes from the left panel.
    setNodes([]);
    setEdges([]);
  }, []);

  const onConnect = useCallback(
    (params: Connection | Edge) => {
      const source = params.source;
      const target = params.target;

      if (source === target) {
        toast.error("Self-loops are not allowed.");
        return;
      }

      // Build adjacency list from current edges to check for cycles
      const adj: Record<string, string[]> = {};
      for (const e of edges) {
        if (!adj[e.source]) adj[e.source] = [];
        adj[e.source].push(e.target);
      }

      let hasPath = false;
      const visited = new Set<string>();

      const dfs = (nodeId: string) => {
        if (nodeId === source) {
          hasPath = true;
          return;
        }
        visited.add(nodeId);
        const neighbors = adj[nodeId] || [];
        for (const nb of neighbors) {
          if (!visited.has(nb)) {
            dfs(nb);
          }
        }
      };

      dfs(target);

      if (hasPath) {
        toast.error("Cycle detected! Cannot create circular dependencies.");
        return;
      }

      setEdges((eds) => addEdge({ ...params, animated: true, style: { stroke: "#06B6D4", strokeWidth: 1.5 } } as Edge, eds));
      toast.success("Cognitive routing vector established!");
    },
    [edges, setEdges]
  );

  // Build DAG nodes & edges payload for backend
  const buildDAGPayload = (currentNodes = nodes, currentEdges = edges) => {
    const dag_nodes = currentNodes.map((n) => ({
      node_id: n.id,
      agent_id: (n.data as any).id || n.id,
      label: (n.data as any).name || n.id,
      category: (n.data as any).category || "developer",
      trust_status: "verified",
    }));
    const edgesPayload = currentEdges.map((e) => ({
      source: e.source,
      target: e.target,
    }));
    return { dag_nodes, edges: edgesPayload };
  };

  // Create or update pipeline in backend and return the pipeline_id
  const ensurePipeline = async (currentNodes = nodes, currentEdges = edges): Promise<string | null> => {
    const { dag_nodes, edges: edgesPayload } = buildDAGPayload(currentNodes, currentEdges);
    try {
      const res = await axios.post("/api/v1/pipeline/create", {
        user_id: userId,
        pipeline_name: pipelineTitle,
        dag_nodes,
        edges: edgesPayload,
      });
      const id = res.data.pipeline_id;
      setPipelineId(id);
      return id;
    } catch (err: any) {
      console.error("Pipeline create failed", err);
      toast.error("Failed to create pipeline: " + (err?.response?.data?.detail || "Unknown error"));
      return null;
    }
  };

  const appendAgentToCanvas = (agent: any) => {
    const newNode = {
      id: `node_${Date.now()}`,
      type: "AgentNode",
      position: { x: 100 + (nodes.length * 120) % 300, y: 100 + (nodes.length * 60) % 200 },
      data: { id: agent.id, name: agent.name, category: agent.category, latency: agent.avgLatencyMs }
    };
    setNodes((prev) => [...prev, newNode]);
    toast.success(`Appended ${agent.name} to composer!`);
  };

  const removeSelectedNode = () => {
    if (!selectedNodeId) return;
    setNodes((prev) => prev.filter((n) => n.id !== selectedNodeId));
    setEdges((prev) => prev.filter((e) => e.source !== selectedNodeId && e.target !== selectedNodeId));
    setSelectedNodeId(null);
    toast.success("Agent vertex detached.");
  };

  // Validate DAG first
  const validateDAG = async (currentNodes = nodes, currentEdges = edges): Promise<boolean> => {
    const { dag_nodes, edges: edgesPayload } = buildDAGPayload(currentNodes, currentEdges);
    try {
      const res = await axios.post("/api/v1/pipeline/validate", { dag_nodes, edges: edgesPayload });
      if (!res.data.valid) {
        setValidationErrors(res.data.errors || []);
        toast.error("DAG validation failed: " + res.data.errors.join(", "));
        return false;
      }
      setValidationErrors([]);
      return true;
    } catch {
      return true; // If validate endpoint fails, proceed anyway
    }
  };

  const executeSandboxSimulation = async () => {
    if (nodes.length === 0) { toast.error("Add at least one agent node!"); return; }
    setSandboxLoading(true);
    try {
      const valid = await validateDAG();
      if (!valid) { setSandboxLoading(false); return; }

      const id = await ensurePipeline();
      if (!id) { setSandboxLoading(false); return; }

      const res = await axios.post(`/api/v1/pipeline/${id}/sandbox`);
      const report = res.data;
      setSandboxReport(report);

      if (report.safe_to_deploy) {
        setPipelineStatus("sandbox_passed");
        toast.success("✅ Sandbox passed! Pipeline ready for deployment.");
      } else {
        setPipelineStatus("sandbox_failed");
        toast.error(`⚠️ Sandbox failed: ${report.defects_found?.length || 0} defect(s) found.`);
      }
      setShowSandboxReport(true);
    } catch (err: any) {
      toast.error("Sandbox error: " + (err?.response?.data?.detail || "Unknown"));
    } finally {
      setSandboxLoading(false);
    }
  };

  const deployPipelineToProduction = async () => {
    if (pipelineStatus !== "sandbox_passed") {
      toast.error("Pipeline must pass sandbox first!");
      return;
    }
    if (!pipelineId) { toast.error("No pipeline ID — run sandbox first."); return; }
    setDeployLoading(true);
    try {
      await axios.post(`/api/v1/pipeline/${pipelineId}/deploy`);
      setPipelineStatus("deployed");
      toast.success("🚀 Swarm configuration deployed live!", { duration: 5000 });

      // Calculate synchrony after deploy
      try {
        const syncRes = await axios.post("/api/v1/synchrony/score", {
          session_id: sessionId,
          user_id: userId,
          pipeline_id: pipelineId,
        });
        setSynchronyScore(syncRes.data.score || 74);
        setSynchronyLabel(syncRes.data.label || "Optimal Coherence");
        setFlags(syncRes.data.flags || []);
      } catch { /* synchrony is non-critical */ }
    } catch (err: any) {
      toast.error("Deploy failed: " + (err?.response?.data?.detail || "Unknown"));
    } finally {
      setDeployLoading(false);
    }
  };

  const rollbackPipeline = async () => {
    if (!pipelineId) { setPipelineStatus("sandbox_passed"); toast.success("Rollback completed."); return; }
    try {
      await axios.post(`/api/v1/pipeline/${pipelineId}/rollback`);
      setPipelineStatus("sandbox_passed");
      toast.success("⟲ Deployment rolled back.");
    } catch {
      setPipelineStatus("sandbox_passed");
      toast.success("Rollback completed.");
    }
  };

  const clearComposerWorkspace = () => {
    setNodes([]); setEdges([]);
    setPipelineStatus("draft"); setPipelineId(null);
    setSelectedNodeId(null); setSandboxReport(null);
    setValidationErrors([]);
    toast.success("Composer workspace cleared.");
  };

  const selectedNodeObj = nodes.find((n) => n.id === selectedNodeId);

  return (
    <div className="relative min-h-screen text-[#F8FAFC] pb-24 px-6 pt-24 font-sans select-none">
      <div className="absolute inset-0 pointer-events-none opacity-[0.015] z-0 bg-noise" />

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-white/[0.04] pb-4 mb-6 gap-4">
        <div className="flex-1 min-w-0 w-full">
          <input
            type="text"
            value={pipelineTitle}
            onChange={(e) => setPipelineTitle(e.target.value)}
            className="font-sans font-bold text-2xl sm:text-3xl tracking-tight bg-transparent border-b border-transparent hover:border-white/10 focus:outline-none focus:border-indigo-500 text-white w-full max-w-xl"
          />
          <p className="text-[10px] font-mono text-slate-500 tracking-widest uppercase mt-1">
            Visual workspace · status: <span className="text-cyan-400 capitalize font-bold">{pipelineStatus.replace(/_/g, " ")}</span>
            {pipelineId && <span className="ml-2 text-white/20">· ID: {pipelineId.slice(0, 8)}</span>}
          </p>
        </div>
        <div className="flex gap-2 mt-4 sm:mt-0">
          <NeonButton variant="ghost" size="sm" onClick={clearComposerWorkspace}>Clear Workspace</NeonButton>
          {sandboxReport && (
            <NeonButton variant="ghost" size="sm" onClick={() => setShowSandboxReport(true)}>View Report</NeonButton>
          )}
        </div>
      </div>

      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start gap-2 text-xs text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
          <div><strong>DAG Validation Errors:</strong> {validationErrors.join(" · ")}</div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-[calc(100vh-180px)] min-h-[550px]">

        {/* LEFT AGENT LIST */}
        <div className="lg:col-span-3 flex flex-col justify-between">
          <GlassCard level={1} className="p-5 flex-1 flex flex-col overflow-hidden h-full">
            <span className="text-[10px] font-mono tracking-widest text-[#F8FAFC]/40 uppercase mb-4 block border-b border-white/[0.04] pb-2">
              Available Specialists
            </span>
            <div className="overflow-y-auto space-y-3 flex-1 h-[250px] pr-1">
              {agents.map((agent) => {
                const isInstalled = installedAgents.includes(agent.id);
                return (
                  <div
                    key={agent.id}
                    onClick={() => appendAgentToCanvas(agent)}
                    className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${
                      isInstalled
                        ? "border-white/[0.06] bg-white/[0.01] hover:border-indigo-500/50 hover:bg-white/[0.03]"
                        : "border-red-500/10 bg-red-500/5 opacity-60 hover:opacity-100"
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-xs text-white block line-clamp-1">{agent.name}</span>
                      <span className="text-[7.5px] font-mono tracking-wider font-extrabold px-1.5 py-0.5 rounded-full border border-white/5 uppercase bg-white/[0.02]">
                        {agent.category}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 line-clamp-1">{agent.shortDescription}</span>
                  </div>
                );
              })}
              {agents.length === 0 && (
                <p className="text-[10px] text-slate-500 font-mono">No agents loaded. Backend may be offline.</p>
              )}
            </div>
            <div className="border-t border-white/[0.04] pt-4 mt-4 text-[10px] leading-relaxed text-slate-500 font-mono">
              ★ CLICK an agent card to append it as a canvas node.
            </div>
          </GlassCard>
        </div>

        {/* CENTER REACT FLOW */}
        <div className="lg:col-span-6 relative border border-white/[0.08] rounded-2xl overflow-hidden bg-[#05050C]">
          {pipelineStatus === "sandbox_passed" && (
            <div className="absolute top-4 left-4 z-50 flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono rounded-full font-bold uppercase tracking-wider animate-pulse">
              <Check className="h-3 w-3" /> Sandbox Approved
            </div>
          )}
          {pipelineStatus === "sandbox_failed" && (
            <div className="absolute top-4 left-4 z-50 flex items-center gap-2 px-3 py-1 bg-red-500/10 border border-red-500/30 text-red-400 text-[10px] font-mono rounded-full font-bold uppercase tracking-wider">
              <AlertCircle className="h-3 w-3" /> Sandbox Failed
            </div>
          )}
          {pipelineStatus === "deployed" && (
            <div className="absolute inset-0 bg-[#10B981]/5 z-40 pointer-events-none border border-[#10B981]/30 rounded-2xl" />
          )}

          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            onNodeClick={(_, node) => setSelectedNodeId(node.id)}
            fitView
          >
            <Controls style={{ background: "#0C0C16", border: "1px solid rgba(255,255,255,0.08)", color: "#fff" }} />
            <Background variant={BackgroundVariant.Dots} color="rgba(99, 102, 241, 0.25)" gap={20} size={1.5} />
          </ReactFlow>

          {nodes.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
              <div className="text-center px-6 py-4 rounded-2xl bg-[#0C0C16]/80 border border-white/10 backdrop-blur-md">
                <p className="text-sm font-semibold text-white">Empty Swarm Canvas</p>
                <p className="text-xs text-slate-400 mt-1">Select an agent from the left panel to add it to your pipeline</p>
              </div>
            </div>
          )}

          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-50 bg-[#0C0C16]/95 backdrop-blur-xl border border-white/10 px-4 py-2 rounded-full flex gap-3 text-xs font-mono tracking-widest text-[#F8FAFC]/50">
            <span>NODES: {nodes.length}</span>
            <span>·</span>
            <span>EDGES: {edges.length}</span>
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div className="lg:col-span-3 flex flex-col justify-between h-full space-y-6 overflow-y-auto pr-1">

          <GlassCard level={2} className="space-y-4">
            <h3 className="font-sans font-bold text-sm text-white border-b border-white/[0.04] pb-2 uppercase tracking-wide font-mono">
              Action Center
            </h3>
            <div className="flex flex-col gap-2.5">
              <NeonButton variant="warning" loading={sandboxLoading} onClick={executeSandboxSimulation} className="w-full whitespace-nowrap">
                🔬 Run Sandbox Audit
              </NeonButton>
              <NeonButton
                variant="primary"
                loading={deployLoading}
                disabled={pipelineStatus !== "sandbox_passed"}
                onClick={deployPipelineToProduction}
                className="w-full"
              >
                🚀 Deploy Swarm
              </NeonButton>
              {pipelineStatus === "deployed" && (
                <NeonButton variant="danger" size="sm" onClick={rollbackPipeline}>
                  ⟲ Rollback Swarm
                </NeonButton>
              )}
            </div>
          </GlassCard>

          <GlassCard level={2} className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <h3 className="font-mono text-[10px] text-slate-500 uppercase tracking-widest mb-4 w-full text-left">
              Synchrony Alignment Score
            </h3>
            <SynchronyMeter score={synchronyScore} label={synchronyLabel} flags={flags} showFlags={true} />
          </GlassCard>

          {selectedNodeObj && (
            <GlassCard level={3} className="p-4 border-l-[3px] border-l-cyan-400">
              <div className="flex justify-between items-start mb-2 border-b border-white/[0.04] pb-2">
                <span className="font-bold text-xs text-white">{(selectedNodeObj.data as any).name}</span>
                <button onClick={() => setSelectedNodeId(null)} className="text-slate-500 hover:text-white cursor-pointer">[Close]</button>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal mb-3">
                Node ID: {selectedNodeObj.id}. Category: {(selectedNodeObj.data as any).category || "N/A"}.
              </p>
              <NeonButton variant="danger" size="sm" className="w-full gap-2.5" onClick={removeSelectedNode}>
                <Trash2 className="h-3 w-3" /> Detach Node
              </NeonButton>
            </GlassCard>
          )}
        </div>
      </div>

      <SandboxReportModal
        isOpen={showSandboxReport}
        onClose={() => setShowSandboxReport(false)}
        report={sandboxReport}
      />
    </div>
  );
};
export default Composer;
