import React, { useState, useEffect, useRef } from "react";
import { useSessionStore } from "../store/useSessionStore";
import { useAgentStore } from "../store/useAgentStore";
import { GlassCard } from "../components/ui/GlassCard";
import { NeonButton } from "../components/ui/NeonButton";
import { SynchronyMeter } from "../components/ui/SynchronyMeter";
import { MessageSquare, Sparkles, Send, User, ShieldAlert } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";

interface Message {
  role: "user" | "assistant";
  text: string;
  emotion?: string;
  strategy?: string;
  actions?: string[];
  confidence?: string;
}

export const IntelligenceChat: React.FC = () => {
  const {
    sessionId,
    userId,
    currentEmotion,
    setEmotion,
    conversationHistory,
    addToHistory,
    clearSession,
  } = useSessionStore();

  const { agents } = useAgentStore();

  const [inputMessage, setInputMessage] = useState("");
  const [schemaSelector, setSchemaSelector] = useState<
    "emotion_response" | "pipeline_recommendation" | "agent_discovery" | "error_recovery" | "sandbox_report"
  >("emotion_response");
  const [isTypingEmotion, setIsTypingEmotion] = useState<string>("neutral");
  const [typingConfidence, setTypingConfidence] = useState<number>(75);
  const [buttonLoading, setButtonLoading] = useState(false);

  // DNA / memory states
  const [dna, setDna] = useState<any | null>(null);
  const [patterns, setPatterns] = useState<any[]>([]);

  const messageEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchDNAProfile();
    fetchFrictionPatterns();
  }, []);

  useEffect(() => {
    if (messageEndRef.current) {
      messageEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [conversationHistory]);

  const fetchDNAProfile = async () => {
    try {
      const res = await axios.get(`/api/v1/memory/${userId}/dna`);
      setDna(res.data);
    } catch {
      console.warn("Failed loading user behavioral profile");
    }
  };

  const fetchFrictionPatterns = async () => {
    try {
      const res = await axios.get(`/api/v1/memory/${userId}/patterns`);
      setPatterns(Array.isArray(res.data) ? res.data : []);
    } catch {
      console.warn("Failed loading user friction history");
    }
  };

  const handleTypingChange = (val: string) => {
    setInputMessage(val);
    if (!val) { setIsTypingEmotion("neutral"); return; }

    const test = val.toLowerCase();
    if (test.includes("stuck") || test.includes("angry") || test.includes("fail") || test.includes("error") || test.includes("bad")) {
      setIsTypingEmotion("frustrated"); setTypingConfidence(92);
    } else if (test.includes("how") || test.includes("what") || test.includes("why") || test.includes("explore")) {
      setIsTypingEmotion("curious"); setTypingConfidence(85);
    } else if (test.includes("verify") || test.includes("audit") || test.includes("test") || test.includes("secure")) {
      setIsTypingEmotion("confident"); setTypingConfidence(88);
    } else {
      setIsTypingEmotion("neutral"); setTypingConfidence(60);
    }
  };

  const submitQueryMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputMessage.trim()) return;

    const userVal = inputMessage;
    setInputMessage("");
    setEmotion(isTypingEmotion);

    const userTurn: Message = { role: "user", text: userVal, emotion: isTypingEmotion };
    addToHistory(userTurn);
    setButtonLoading(true);

    try {
      // Build the full AgentOSRequest schema the backend expects
      const payload = {
        session_id: sessionId,
        user_profile: {
          user_id: userId,
          user_role: "developer",
          preference_vector: { verbosity: 0.5, technicality: 0.7, empathy_weight: 0.6 },
          interaction_history: [],
          adaptive_mode: true,
        },
        emotion_context: {
          detected_emotion: isTypingEmotion as any,
          emotion_confidence: typingConfidence / 100,
          sentiment_score: isTypingEmotion === "frustrated" ? -0.6 : isTypingEmotion === "curious" ? 0.7 : 0.5,
          classifier_latency_ms: 12,
          raw_text_signals: { tone: isTypingEmotion, typing_rhythm: "steady" },
        },
        user_message: userVal,
        intent: {
          primary: schemaSelector === "pipeline_recommendation" ? "compose_pipeline" : schemaSelector === "agent_discovery" ? "discover_agents" : "query",
          secondary: null,
          confidence: typingConfidence / 100,
        },
        pipeline_context: { active_pipeline_id: null, dag_state: null, last_executed_node: null, error_context: null },
        available_agents: agents.slice(0, 5).map((a) => ({
          agent_id: a.id,
          name: a.name,
          capability_tags: a.tags,
          trust_status: a.trustStatus,
          avg_latency_ms: a.avgLatencyMs,
          description: a.shortDescription,
        })),
        response_schema: schemaSelector,
        max_tokens: 1024,
      };

      const res = await axios.post("/api/v1/intelligence/query", payload);

      // Backend returns AgentOSResponse: { session_id, schema_type, payload, processing_time_ms, emotion_applied, confidence }
      const responsePayload = res.data?.payload ?? res.data ?? {};
      // Helper to deeply extract a message string if Groq wrapped it inside the schema name (e.g. emotion_response: { message: ... })
      const extractText = (obj: any): string | null => {
        if (!obj || typeof obj !== "object") return null;
        if (obj.message) return obj.message;
        if (obj.text) return obj.text;
        if (obj.rationale) return obj.rationale;
        if (obj.suggestion) return obj.suggestion;
        if (obj.summary) return obj.summary;
        if (obj.response) return obj.response;
        // Deep search first level keys if they are objects
        for (const key of Object.keys(obj)) {
          if (typeof obj[key] === "object") {
            const nested = extractText(obj[key]);
            if (nested) return nested;
          }
        }
        return null;
      };

      const extracted = extractText(responsePayload);
      const assistantText =
        extracted ||
        (typeof responsePayload === "string" ? responsePayload : null) ||
        JSON.stringify(responsePayload).slice(0, 300);

      // Normalize suggested_actions — Groq may return strings or {action, description} objects
      const rawActions = responsePayload.suggested_actions || responsePayload.actions || [];
      const normalizedActions: string[] = rawActions.map((a: any) =>
        typeof a === "string" ? a : a?.action || JSON.stringify(a)
      );

      const assistantTurn: Message = {
        role: "assistant",
        text: assistantText,
        strategy: res.data?.emotion_applied || isTypingEmotion,
        confidence: res.data?.confidence || "high",
        actions: normalizedActions,
      };

      addToHistory(assistantTurn);
    } catch (err: any) {
      console.error("Intelligence query failed", err);
      const detail = err?.response?.data?.detail || err?.response?.data?.error || "Neural channel error";
      addToHistory({
        role: "assistant",
        text: `Intelligence layer returned: ${detail}. Try adjusting your query or running a sandbox simulation first.`,
        strategy: "Error Recovery",
      });
      toast.error("Intelligence query failed");
    } finally {
      setButtonLoading(false);
    }
  };

  const handleSuggestedAction = (action: string) => {
    toast.success(`Activating action pipeline: ${action}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 pt-24 pb-24 relative text-[#F8FAFC]">
      <div className="absolute inset-0 pointer-events-none opacity-[0.015] z-0 bg-noise" />

      <div className="mb-6 border-b border-white/[0.04] pb-4">
        <h2 className="font-sans font-bold text-2xl text-white">Intelligence Layer Control</h2>
        <p className="text-[10px] font-mono text-slate-500 uppercase mt-1">
          RE-ORCHESTRATING TONE STRATEGIES ON THE FLY · POWERED BY GROQ
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-[calc(100vh-200px)] min-h-[500px]">

        {/* LEFT CHAT CONTAINER */}
        <div className="lg:col-span-8 flex flex-col justify-between border border-white/[0.08] lg:bg-[#07070F]/50 backdrop-blur-2xl rounded-2xl overflow-hidden p-6 relative">

          {currentEmotion === "frustrated" && (
            <div className="absolute top-4 left-6 right-6 z-50 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center justify-between text-xs text-red-200 animate-[bounce_1s_ease-in-out_1]">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-red-400 shrink-0" />
                <span>ALERT: System detected frustration loop. Safe fallback policies applied.</span>
              </div>
              <button onClick={() => setEmotion("neutral")} className="text-[10px] font-mono text-white/50 hover:text-white">
                [Clear Alert]
              </button>
            </div>
          )}

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 scrollbar-thin h-[300px]">
            {(conversationHistory as Message[]).map((msg, i) => {
              const isUser = msg.role === "user";
              return (
                <div key={i} className={`flex ${isUser ? "justify-end" : "justify-start"} items-start gap-3`}>
                  {!isUser && (
                    <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-lg shrink-0">
                      <Sparkles className="h-4 w-4" />
                    </div>
                  )}

                  <div className="max-w-[80%] flex flex-col">
                    <div className={`p-4 rounded-2xl text-xs leading-relaxed ${
                      isUser
                        ? "bg-white/[0.03] border border-white/[0.08] text-[#F8FAFC]/95"
                        : "bg-indigo-950/20 border border-indigo-500/15 text-indigo-100"
                    }`}>
                      {msg.text}

                      {!isUser && msg.strategy && (
                        <div className="mt-2.5 text-[9px] font-mono text-cyan-400 border-t border-indigo-500/10 pt-2 flex items-center justify-between uppercase">
                          <span>STRATEGY: {msg.strategy}</span>
                          <span className="text-white/40">{msg.confidence?.toUpperCase() || "VETTED"}</span>
                        </div>
                      )}
                    </div>

                    {!isUser && msg.actions && msg.actions.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {msg.actions.map((act) => (
                          <button
                            key={act}
                            onClick={() => handleSuggestedAction(act)}
                            className="px-3 py-1 bg-white/[0.02] hover:bg-indigo-500/10 border border-white/[0.06] hover:border-indigo-500/20 rounded-full text-[10px] font-mono text-slate-400 hover:text-indigo-400 cursor-pointer transition-colors"
                          >
                            + {act}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div className="p-2 bg-white/[0.04] border border-white/[0.08] text-white/50 rounded-lg shrink-0">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={messageEndRef} />
          </div>

          {/* Input panel */}
          <div className="border-t border-white/[0.04] pt-4 mt-4 space-y-3 relative z-10">
            {inputMessage && (
              <div className="flex items-center gap-2 text-[10px] font-mono leading-none">
                <span className="text-slate-500 uppercase">TYPING EMOTION:</span>
                <span className={`px-2 py-0.5 rounded-full font-bold uppercase ${
                  isTypingEmotion === "frustrated"
                    ? "text-red-400 border border-red-500/20 bg-red-500/5"
                    : isTypingEmotion === "curious"
                    ? "text-cyan-400 border border-[#06B6D4]/20 bg-[#06B6D4]/5"
                    : isTypingEmotion === "confident"
                    ? "text-emerald-400 border border-emerald-500/20 bg-emerald-500/5"
                    : "text-slate-400 border border-slate-500/20 bg-slate-500/5"
                }`}>
                  {isTypingEmotion} ({typingConfidence}%)
                </span>
              </div>
            )}

            <form onSubmit={submitQueryMessage} className="flex gap-3">
              <input
                type="text"
                placeholder="Ask intelligence router anything about agentos pipelines..."
                value={inputMessage}
                onChange={(e) => handleTypingChange(e.target.value)}
                className="flex-1 p-4 bg-[#0A0A14] border border-white/10 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
              />
              <NeonButton variant="primary" type="submit" loading={buttonLoading} className="shrink-0 h-10 w-12 !p-0">
                <Send className="h-4 w-4 text-white" />
              </NeonButton>
            </form>

            <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
              <div className="flex items-center gap-2">
                <span>REPLY INTERFACE:</span>
                <select
                  value={schemaSelector}
                  onChange={(e) => setSchemaSelector(e.target.value as any)}
                  className="bg-transparent border-none text-indigo-400 focus:outline-none focus:underline"
                >
                  <option value="emotion_response">Emotion Response</option>
                  <option value="pipeline_recommendation">Pipeline Recommend</option>
                  <option value="agent_discovery">Agent Discovery</option>
                  <option value="error_recovery">Error Recovery</option>
                  <option value="sandbox_report">Sandbox Report</option>
                </select>
              </div>
              <button type="button" onClick={clearSession} className="text-indigo-400 hover:underline cursor-pointer">
                [Clear Conversations]
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT LIVE PROFILE PANEL */}
        <div className="lg:col-span-4 space-y-6 overflow-y-auto pr-1">
          <GlassCard level={2}>
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block mb-4">
              Synchrony Alignment Score
            </span>
            <SynchronyMeter
              score={currentEmotion === "frustrated" ? 54 : 78}
              label={currentEmotion === "frustrated" ? "Mild Tension" : "Optimal Synchrony"}
              showFlags={true}
            />
          </GlassCard>

          {dna && (
            <GlassCard level={2} className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/[0.04] pb-2">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block font-bold">
                  Behavioral DNA Profile
                </span>
                <span className="text-[10px] font-mono text-indigo-400">MEMORY ID: PRO4</span>
              </div>

              <div className="space-y-3.5 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-400">DOMINANT REACTION:</span>
                  <span className="text-white font-bold">{dna.dominant_emotion || dna.dominantEmotion || "Curious"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">RISK ADHERENCE:</span>
                  <span className="text-orange-400 font-bold">{dna.risk_tolerance || dna.riskTolerance || "Medium"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">DECISION SPEED:</span>
                  <span className="text-cyan-400 font-bold">{dna.decision_speed || dna.decisionSpeed || "Fast"}</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-normal italic pt-2 border-t border-white/[0.04] font-sans">
                  &quot;{dna.summary || "Adaptive intelligence profile established."}&quot;
                </p>
              </div>
            </GlassCard>
          )}

          {patterns.length > 0 && (
            <GlassCard level={2} className="border-t-[3px] border-t-red-500/35 space-y-3">
              <span className="text-[10px] font-mono text-red-400 uppercase tracking-widest font-extrabold block">
                ⚠️ Friction Vulnerabilities
              </span>
              {patterns.map((item, idx) => (
                <div key={idx} className="space-y-1.5 text-xs leading-relaxed">
                  <div className="font-sans font-bold text-[#F8FAFC]/90">
                    {item.agent_id || item.agentName} trigger loops
                  </div>
                  <p className="text-slate-400 font-sans text-xs">
                    {item.recommendation}
                  </p>
                </div>
              ))}
            </GlassCard>
          )}

          <GlassCard level={1} className="text-center p-4">
            <MessageSquare className="h-6 w-6 text-indigo-400 mx-auto mb-2" />
            <p className="text-[10px] font-mono text-slate-500 leading-relaxed">
              Intelligence layer uses <span className="text-indigo-400">Groq LLM</span> with full emotion context, session memory, and behavioral DNA to craft adaptive responses.
            </p>
          </GlassCard>
        </div>

      </div>
    </div>
  );
};
export default IntelligenceChat;
