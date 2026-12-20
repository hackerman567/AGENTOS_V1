import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useMarketplaceStore } from "../store/useMarketplaceStore";
import { useSessionStore } from "../store/useSessionStore";
import { GlassCard } from "../components/ui/GlassCard";
import { NeonButton } from "../components/ui/NeonButton";
import { TrustBadge } from "../components/ui/TrustBadge";
import { AgentEmotionOrb } from "../components/ui/AgentEmotionOrb";
import { InstallAgentModal } from "../components/modals/InstallAgentModal";
import { ChevronLeft, MessageSquare, Terminal, Eye, ExternalLink, Calendar, Plus, RefreshCw, Star, Info, ThumbsUp } from "lucide-react";
import toast from "react-hot-toast";

export const AgentDetail: React.FC = () => {
  const { listingId } = useParams<{ listingId: string }>();
  const { 
    currentListing, 
    listingReviews, 
    listingAnalysis, 
    loading, 
    loadDetails, 
    submitReview 
  } = useMarketplaceStore();
  
  const { currentEmotion } = useSessionStore();

  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [callsPerDay, setCallsPerDay] = useState(2500);

  // Review Form
  const [writeReviewOpen, setWriteReviewOpen] = useState(false);
  const [ratingInput, setRatingInput] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewTxt, setReviewTxt] = useState("");
  const [reviewEmotion, setReviewEmotion] = useState("confident");
  const [sandboxVerified, setSandboxVerified] = useState(true);

  useEffect(() => {
    if (listingId) {
      loadDetails(listingId);
    }
  }, [listingId]);

  if (loading || !currentListing) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-32 text-center text-slate-500 font-mono">
        <RefreshCw className="h-8 w-8 animate-spin mx-auto text-indigo-400 mb-4" />
        <span>Loading Agent Listing V4 telemetry...</span>
      </div>
    );
  }

  const handleReviewSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTitle || !reviewTxt) {
      toast.error("Please complete title and description review logs");
      return;
    }

    await submitReview(currentListing.id, {
      stars: ratingInput,
      title: reviewTitle,
      text: reviewTxt,
      emotionDuringUse: reviewEmotion,
      verifiedPurchase: true
    });

    toast.success("Review submitted! Model average rating recalculated.");
    setReviewTitle("");
    setReviewTxt("");
    setWriteReviewOpen(false);
  };

  // Pricing calculator math
  const calculatedCost = currentListing.priceMode === "per_call"
    ? ((callsPerDay * Number(currentListing.price)) * 30).toFixed(2)
    : currentListing.priceMode === "monthly" 
    ? Number(currentListing.price).toFixed(2)
    : "0.00";

  return (
    <div className="max-w-7xl mx-auto px-6 pt-24 pb-24 relative text-[#F8FAFC]">
      {/* Noise overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.015] z-0 bg-noise" />

      {/* Back button */}
      <Link to="/marketplace" className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-white mb-8 cursor-pointer">
        <ChevronLeft className="h-4 w-4" /> Back to Discover
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: Deep Vitals */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* Main Title Section */}
          <div className="border-b border-white/[0.04] pb-6">
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <span className="px-2.5 py-0.5 rounded-full border border-indigo-500/20 bg-indigo-500/10 text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-semibold header-pill">
                {currentListing.category}
              </span>
              <TrustBadge status={currentListing.trustStatus} />
            </div>

            <h1 className="font-extrabold text-4xl sm:text-5xl font-sans tracking-tight mb-3 text-white leading-tight">
              {currentListing.name}
            </h1>
            
            <span className="text-xs font-mono text-slate-500 uppercase tracking-wider block">
              DEVELOPED BY <span className="text-white hover:underline cursor-pointer">{currentListing.developer}</span>
            </span>
          </div>

          {/* Vitals Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 bg-white/[0.015] border border-white/[0.05] rounded-2xl font-mono text-xs text-slate-400">
            <div>
              <span className="text-slate-500 block mb-1 font-semibold uppercase text-[9px] tracking-wider">AVERAGE RATING</span>
              <span className="text-white font-bold block text-sm">★ {currentListing.avgRating} / 5.0</span>
            </div>
            <div>
              <span className="text-slate-500 block mb-1 font-semibold uppercase text-[9px] tracking-wider">TOTAL INSTALLS</span>
              <span className="text-white font-bold block text-sm">{currentListing.totalInstalls} Clusters</span>
            </div>
            <div>
              <span className="text-slate-500 block mb-1 font-semibold uppercase text-[9px] tracking-wider">AVERAGE LATENCY</span>
              <span className="text-emerald-400 font-bold block text-sm">{currentListing.avgLatencyMs}ms</span>
            </div>
            <div>
              <span className="text-slate-500 block mb-1 font-semibold uppercase text-[9px] tracking-wider">APPROVED SINCE</span>
              <span className="text-white font-bold block text-sm flex items-center gap-1">
                <Calendar className="h-3 w-3 text-slate-500" /> {currentListing.approvedAt}
              </span>
            </div>
          </div>

          {/* Long Description and Tags card */}
          <div>
            <h3 className="font-sans font-bold text-lg text-white mb-3">Model Architectural summary</h3>
            <p className="text-sm text-slate-400 leading-relaxed font-sans max-w-3xl">
              {currentListing.longDescription}
            </p>

            <div className="flex flex-wrap gap-2 mt-6">
              {currentListing.tags.map((tag, i) => (
                <span key={i} className="px-3 py-1 bg-white/[0.02] border border-white/[0.08] text-[10px] font-mono text-slate-300 uppercase tracking-widest rounded-lg">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Action trigger row */}
          <div className="flex flex-col sm:flex-row gap-4">
            <NeonButton variant="primary" className="flex-1" onClick={() => setInstallModalOpen(true)}>
              Authorize and Install block
            </NeonButton>
            <NeonButton variant="ghost" onClick={() => alert("Loading documentation schemas for " + currentListing.id)}>
              Documentation <ExternalLink className="h-3.5 w-3.5 ml-2 text-slate-500" />
            </NeonButton>
          </div>

          {/* Code block parser try-it widget */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-sans font-bold text-lg text-white">Example payload Schema</h3>
              <span className="text-[10px] font-mono text-[#06B6D4] bg-[#06B6D4]/10 border border-[#06B6D4]/20 px-2 rounded">
                APPLICATION/JSON
              </span>
            </div>
            
            <div className="relative rounded-2xl border border-white/[0.06] bg-[#05050C] p-5 font-mono text-xs overflow-hidden leading-relaxed">
              <div className="flex items-center justify-between border-b border-white/[0.04] pb-2 mb-4 text-[#F8FAFC]/40 text-[9px] tracking-widest">
                <span>INPUT TELEMETRY STRUCTURE</span>
                <span className="text-indigo-400">READONLY</span>
              </div>
              <pre className="text-indigo-300 whitespace-pre-wrap leading-relaxed max-w-full overflow-x-auto">
                {currentListing.examplePayload}
              </pre>
            </div>
          </div>

          {/* Review Listing cards section */}
          <div className="border-t border-white/[0.05] pt-12">
            <div className="flex items-center justify-between mb-8">
              <h3 className="font-sans font-bold text-lg text-white">Developer Reviews Logs</h3>
              <NeonButton variant="ghost" size="sm" onClick={() => setWriteReviewOpen(!writeReviewOpen)}>
                Write Review Logs
              </NeonButton>
            </div>

            {/* Expandable Write Review Form */}
            {writeReviewOpen && (
              <form onSubmit={handleReviewSubmission} className="p-6 border border-white/[0.08] bg-white/[0.015] rounded-2xl space-y-4 mb-8">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block font-bold mb-1">Stars (1-5)</label>
                    <input
                      type="number"
                      min="1"
                      max="5"
                      value={ratingInput}
                      onChange={(e) => setRatingInput(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#0C0C16] border border-white/10 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block font-bold mb-1">State Emotion</label>
                    <select
                      value={reviewEmotion}
                      onChange={(e) => setReviewEmotion(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0C0C16] border border-white/10 rounded-lg text-xs"
                    >
                      <option value="confident">Confident</option>
                      <option value="anxious">Anxious</option>
                      <option value="curious">Curious</option>
                      <option value="confused">Confused</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block font-bold mb-1">Log Summary Title</label>
                  <input
                    type="text"
                    placeholder="e.g., Flawless Schema Coherence"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0C0C16] border border-white/10 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block font-bold mb-1">Review text description</label>
                  <textarea
                    rows={3}
                    placeholder="Write details on pipeline performance or latency anomalies"
                    value={reviewTxt}
                    onChange={(e) => setReviewTxt(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0C0C16] border border-white/10 rounded-lg text-xs"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <NeonButton variant="ghost" size="sm" onClick={() => setWriteReviewOpen(false)}>Cancel</NeonButton>
                  <NeonButton type="submit" size="sm" variant="success">Submit logs</NeonButton>
                </div>
              </form>
            )}

            {/* List Reviews */}
            {listingReviews.length === 0 ? (
              <p className="text-xs text-slate-500 font-mono">No telemetry review files registered for this agent listing.</p>
            ) : (
              <div className="space-y-4">
                {listingReviews.map((rev) => (
                  <GlassCard key={rev.id} level={1}>
                    <div className="flex items-center justify-between mb-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{rev.title}</span>
                        <span className="text-[10px] font-mono text-slate-500">{"★".repeat(rev.stars)}</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">{rev.date}</span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed mb-4">{rev.text}</p>
                    <div className="flex items-center justify-between border-t border-white/[0.04] pt-3 text-[10px] font-mono">
                      <span className="text-[#06B6D4] uppercase">EMOTION STATUS: {rev.emotionDuringUse}</span>
                      <button 
                        onClick={() => toast.success("Helpful diagnostic vote registered")}
                        className="text-slate-500 hover:text-white flex items-center gap-1 cursor-pointer"
                      >
                        <ThumbsUp className="h-3 w-3" /> Helpful ({rev.helpfulVotes || 0})
                      </button>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* RIGHT COLUMN: Interactive Status Card & AI Analysis */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Status metrics card */}
          <GlassCard level={2} className="relative overflow-hidden text-center flex flex-col items-center">
            <span className="text-[10px] font-mono tracking-widest text-[#F8FAFC]/40 uppercase mb-4 block block border-b border-white/[0.04] pb-2 w-full">
              Live Swarm telemetry
            </span>

            <AgentEmotionOrb agentId={currentListing.id} size={80} showLabel={true} className="my-3 flex-col" />

            <div className="w-full text-left font-mono space-y-2.5 text-[11px] mt-6 border-t border-white/[0.04] pt-5">
              <div className="flex justify-between">
                <span className="text-slate-500">CONTAINER SHIELDING:</span>
                <span className="text-emerald-400 font-bold uppercase">gVisor SECURE</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">HUMAN ESCALATION:</span>
                <span className="text-amber-500 font-bold uppercase">APPROVED TRIGGERS</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">COMPLEX LOOPS:</span>
                <span className="text-white">SHIELDED (0)</span>
              </div>
            </div>
          </GlassCard>

          {/* AI Reviews Analysis (Gemini API) */}
          {listingAnalysis && (
            <GlassCard level={2} className="border-t-[3px] border-amber-500/35 relative">
              <div className="flex items-center justify-between mb-3 border-b border-white/[0.05] pb-2">
                <span className="text-[10px] font-mono text-amber-400 uppercase tracking-widest font-extrabold block">
                  🤖 Gemini Analytical synthesis
                </span>
                <span className="text-[9px] font-mono text-slate-500">v1.1</span>
              </div>

              <div className="space-y-4 font-sans text-xs">
                <div>
                  <span className="text-slate-500 font-mono block text-[9px] uppercase tracking-wider mb-1">OVERALL SENTIMENT</span>
                  <span className="px-2.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono text-[10px] font-bold uppercase">
                    {listingAnalysis.overallSentiment || "Positive"}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 font-mono block text-[9px] uppercase tracking-wider mb-1">CORE STRENGTHS</span>
                  <ul className="space-y-1 text-slate-300">
                    {listingAnalysis.strengths?.map((str: string, i: number) => (
                      <li key={i} className="flex items-start gap-1">
                        <span className="text-emerald-400 shrink-0">✓</span> <span>{str}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {listingAnalysis.concerns && listingAnalysis.concerns.length > 0 && (
                  <div>
                    <span className="text-slate-500 font-mono block text-[9px] uppercase tracking-wider mb-1">POTENTIAL LIMITS</span>
                    <ul className="space-y-1 text-slate-400">
                      {listingAnalysis.concerns?.map((con: string, i: number) => (
                        <li key={i} className="flex items-start gap-1">
                          <span className="text-amber-400 shrink-0">⚠️</span> <span>{con}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="border-t border-white/[0.04] pt-3">
                  <span className="text-slate-500 font-mono block text-[9px] uppercase tracking-wider mb-1">HONEST SUMMARY</span>
                  <p className="text-[#F8FAFC]/75 leading-relaxed italic">
                    &quot;{listingAnalysis.honestSummary}&quot;
                  </p>
                </div>

                <div className="mt-2 text-[10px] font-mono text-center text-slate-500 leading-tight">
                  RECOMMENDATION: <span className="text-white font-bold">{listingAnalysis.trustRecommendation || "VETTED FOR INSTALL"}</span>
                </div>
              </div>
            </GlassCard>
          )}

          {/* Calculator Card */}
          <GlassCard level={2}>
            <span className="text-[10px] font-mono text-slate-500 block mb-2 uppercase">Pricing Estimator</span>
            
            <div className="flex justify-between items-center mb-4">
              <span className="text-white text-sm font-sans font-bold uppercase">Estimated Monthly</span>
              <span className="text-2xl font-extrabold font-mono text-cyan-400">${calculatedCost}</span>
            </div>

            {currentListing.priceMode === "per_call" ? (
              <div className="space-y-4">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400">Calls per day:</span>
                  <span className="text-white font-bold">{callsPerDay.toLocaleString()} threads</span>
                </div>
                <input
                  type="range"
                  min="100"
                  max="10000"
                  step="100"
                  value={callsPerDay}
                  onChange={(e) => setCallsPerDay(Number(e.target.value))}
                  className="w-full accent-indigo-500 h-1 bg-white/[0.05] rounded-lg cursor-pointer"
                />
              </div>
            ) : (
              <div className="p-3 bg-white/[0.02] border border-white/[0.04] rounded-lg text-xs text-slate-400">
                This agent uses flat-rate model alignment. Estimations reflect a steady monthly routing schedule.
              </div>
            )}
          </GlassCard>

        </div>

      </div>

      <InstallAgentModal 
        isOpen={installModalOpen} 
        onClose={() => setInstallModalOpen(false)} 
        agent={currentListing} 
      />
    </div>
  );
};
export default AgentDetail;
