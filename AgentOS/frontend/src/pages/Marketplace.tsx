import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { useMarketplaceStore } from "../store/useMarketplaceStore";
import { useSessionStore } from "../store/useSessionStore";
import { GlassCard } from "../components/ui/GlassCard";
import { NeonButton } from "../components/ui/NeonButton";
import { TrustBadge } from "../components/ui/TrustBadge";
import { AgentEmotionOrb } from "../components/ui/AgentEmotionOrb";
import { InstallAgentModal } from "../components/modals/InstallAgentModal";
import { Search, Sparkles, Filter, ShieldCheck, X, RefreshCw, Star, ChevronRight, Check } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";

export const Marketplace: React.FC = () => {
  const navigate = useNavigate();
  const { 
    listings, 
    featuredListings, 
    loading, 
    search, 
    loadFeatured, 
    loadStats, 
    stats 
  } = useMarketplaceStore();
  
  const { currentEmotion } = useSessionStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedTrust, setSelectedTrust] = useState<string[]>(["verified", "trusted", "pending"]);
  const [pricingModel, setPricingModel] = useState("All");
  const [priceRange, setPriceRange] = useState(50);
  const [minRating, setMinRating] = useState(1);
  const [sortBy, setSortBy] = useState("Relevance");

  // Recommendation Modal
  const [recommendModalOpen, setRecommendModalOpen] = useState(false);
  const [recQuery, setRecQuery] = useState("");
  const [recEmotion, setRecEmotion] = useState("Curious");
  const [recBudget, setRecBudget] = useState("Any");
  const [recLoading, setRecLoading] = useState(false);
  const [recResult, setRecResult] = useState<any | null>(null);

  // Install Modal
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [selectedAgentForInstall, setSelectedAgentForInstall] = useState<any | null>(null);

  useEffect(() => {
    // Initial fetch
    search({ q: searchQuery, category: selectedCategory, trust: selectedTrust, pricing: pricingModel, sort: sortBy });
    loadFeatured();
    loadStats();
  }, [selectedCategory, selectedTrust, pricingModel, sortBy]);

  const handleSearchTrigger = (e: React.FormEvent) => {
    e.preventDefault();
    search({ q: searchQuery, category: selectedCategory, trust: selectedTrust, pricing: pricingModel, sort: sortBy });
  };

  const toggleTrustStatus = (status: string) => {
    if (selectedTrust.includes(status)) {
      setSelectedTrust(selectedTrust.filter(s => s !== status));
    } else {
      setSelectedTrust([...selectedTrust, status]);
    }
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("All");
    setSelectedTrust(["verified", "trusted", "pending"]);
    setPricingModel("All");
    setMinRating(1);
    setSortBy("Relevance");
    search({ q: "", category: "All", trust: ["verified", "trusted", "pending"], pricing: "All", sort: "Relevance" });
    toast.success("Filters cleared");
  };

  // Run AI recommendation query
  const getAIRecommendations = async () => {
    setRecLoading(true);
    setRecResult(null);
    try {
      const res = await axios.post("/api/v1/marketplace/recommend", {
        query: recQuery || "Automated code reviewer connected with schema compliance scans",
        emotion: recEmotion,
        budget: recBudget
      });
      setRecResult(res.data);
    } catch (err) {
      console.error("Failed recommendation", err);
      toast.error("AI recommendation core returned loop checks");
    } finally {
      setRecLoading(false);
    }
  };

  const openInstall = (agent: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedAgentForInstall(agent);
    setInstallModalOpen(true);
  };

  const handleBuildPipelineFromRec = () => {
    if (!recResult) return;
    // Pre-populate compositor canvas session
    setRecommendModalOpen(false);
    toast.success("AI Recommendation pipeline routing pre-loaded! Launching workspace.");
    navigate("/composer");
  };

  return (
    <div className="relative min-h-screen text-[#F8FAFC] pb-24 max-w-7xl mx-auto px-6 pt-24">
      {/* Noise overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.015] z-0 bg-noise" />

      {/* TOP SEARCH HERO (680px centered) */}
      <div className="mb-12 text-center flex flex-col items-center">
        <h1 className="font-extrabold text-4xl sm:text-5xl font-sans tracking-tight mb-4 text-white">
          Agent Discovery Hub
        </h1>
        <p className="text-sm text-slate-400 max-w-md mb-8">
          Unlock high-throughput sandboxed pipelines aligned with cognitive support states.
        </p>

        {/* Extended centered search bar */}
        <form onSubmit={handleSearchTrigger} className="relative w-full max-w-[680px] z-10 select-none">
          <input
            type="text"
            placeholder="Search agents by capability, keyword, tag..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-16 pl-14 pr-32 bg-[#0C0C16] border border-white/10 rounded-full text-sm font-sans text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:shadow-[0_0_20px_rgba(99,102,241,0.25)] transition-all"
          />
          <Search className="absolute left-5 top-5 h-5 w-5 text-slate-500" />
          
          {/* Sparkles AI recommender pill */}
          <button
            type="button"
            onClick={() => setRecommendModalOpen(true)}
            className="absolute right-3.5 top-3.5 flex items-center gap-1.5 px-4 h-9 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 hover:border-indigo-500/50 rounded-full text-[11px] font-mono tracking-wider font-extrabold text-indigo-400 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 animate-pulse text-indigo-400" />
            <span>AI COPILOT</span>
          </button>
        </form>

        {/* Clickable tags */}
        <div className="flex items-center gap-2 mt-4 text-[10.5px] font-mono tracking-wide text-slate-500">
          <span>POPULAR ROUTING:</span>
          {["Code Review", "HR Automator", "Database Synchrony", "Sandbox Security"].map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => {
                setSearchQuery(tag);
                search({ q: tag, category: selectedCategory, trust: selectedTrust, pricing: pricingModel, sort: sortBy });
              }}
              className="text-indigo-400 hover:text-white hover:underline cursor-pointer"
            >
              {tag} ·
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT FILTERS SIDEBAR */}
        <div className="lg:col-span-3">
          <GlassCard level={1} className="p-6 sticky top-24">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-4 mb-5">
              <span className="font-extrabold font-mono text-xs tracking-widest text-[#F8FAFC]/40 uppercase flex items-center gap-2">
                <Filter className="h-3.5 w-3.5" /> Filtering criteria
              </span>
              <button 
                onClick={clearFilters}
                className="text-[10px] font-mono text-indigo-400 hover:text-white cursor-pointer"
              >
                Reset
              </button>
            </div>

            {/* Categories filter pills */}
            <div className="mb-6">
              <span className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-3 font-bold">Category</span>
              <div className="flex flex-wrap gap-2">
                {["All", "Enterprise", "Developer", "Customer", "Security", "Data_Processing", "Communication"].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 text-[11px] font-mono font-medium rounded-full cursor-pointer border transition-colors ${
                      selectedCategory === cat
                        ? "bg-indigo-600 text-white border-indigo-500"
                        : "bg-white/[0.02] text-slate-400 border-white/5 hover:border-slate-500 hover:text-white"
                    }`}
                  >
                    {cat.replace("_", " ")}
                  </button>
                ))}
              </div>
            </div>

            {/* Trust checkboxes */}
            <div className="mb-6">
              <span className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-3 font-bold">Trust rating</span>
              <div className="space-y-2 text-xs">
                {["verified", "trusted", "pending"].map((status) => {
                  const checked = selectedTrust.includes(status);
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => toggleTrustStatus(status)}
                      className="flex items-center gap-2 text-left justify-between w-full p-2 bg-white/[0.01] hover:bg-white/[0.03] border border-white/5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                    >
                      <span className="capitalize">{status}</span>
                      <div className={`h-4 w-4 rounded border flex items-center justify-center ${checked ? "bg-indigo-500 border-indigo-400 text-white" : "border-white/20 text-transparent"}`}>
                        <Check className="h-3 w-3" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pricing checkboxes */}
            <div className="mb-6">
              <span className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-3 font-bold">Pricing Model</span>
              <div className="flex flex-wrap gap-2">
                {["All", "Free", "Per_Call", "Monthly"].map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setPricingModel(mode)}
                    className={`px-3 py-1.5 text-[10.5px] font-mono rounded-lg cursor-pointer border transition-colors ${
                      pricingModel === mode
                        ? "bg-indigo-950 text-indigo-400 border-indigo-500/50"
                        : "bg-white/[0.01] text-slate-400 border-white/5 hover:text-white"
                    }`}
                  >
                    {mode.replace("_", " ")}
                  </button>
                ))}
              </div>
            </div>

            {/* Sort Dropdown */}
            <div>
              <span className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-3 font-bold">Sort Listings</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-3 py-2 bg-[#0C0C16] border border-white/10 rounded-lg text-xs font-mono text-slate-300 focus:outline-none focus:border-indigo-400"
              >
                <option value="Relevance">Default Relevance</option>
                <option value="Rating">Top Rated ★</option>
                <option value="Most Installed">Most Installed</option>
                <option value="Newest">Release Date</option>
              </select>
            </div>
          </GlassCard>
        </div>

        {/* MAIN RESULTS GRID */}
        <div className="lg:col-span-9 space-y-8">
          {/* FEATURED CARDS SECTION */}
          {featuredListings.length > 0 && searchQuery === "" && selectedCategory === "All" && (
            <div>
              <h2 className="text-white font-sans font-bold text-lg mb-4 flex items-center gap-2">
                <span>⭐ Selected Weekly Highlights</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {featuredListings.map((agent) => (
                  <GlassCard
                    key={agent.id}
                    level={3}
                    onClick={() => navigate(`/marketplace/${agent.id}`)}
                    className="flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-start mb-3">
                        <span className="text-[10px] font-mono text-indigo-300 leading-none tracking-widest uppercase">
                          {agent.category}
                        </span>
                        <TrustBadge status={agent.trustStatus} />
                      </div>
                      <h3 className="font-sans font-bold text-base text-white mb-2 line-clamp-1">
                        {agent.name}
                      </h3>
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-4">
                        {agent.shortDescription}
                      </p>
                    </div>

                    <div className="border-t border-indigo-500/10 pt-4 flex items-center justify-between">
                      <span className="text-xs font-mono text-cyan-400 font-semibold uppercase">
                        {agent.priceMode === "free" ? "Free" : `$${agent.price} / call`}
                      </span>
                      <NeonButton size="sm" onClick={(e) => openInstall(agent, e)}>Install</NeonButton>
                    </div>
                  </GlassCard>
                ))}
              </div>
            </div>
          )}

          {/* CATALOGUE LIST */}
          <div>
            <div className="flex items-center justify-between pb-3 mb-6 border-b border-white/[0.04]">
              <h2 className="text-white font-sans font-extrabold text-xl">
                Operational Registry listings
              </h2>
              <span className="text-xs font-mono text-slate-500 uppercase">
                {listings.length} nodes resolved
              </span>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((idx) => (
                  <div key={idx} className="h-60 rounded-2xl bg-white/[0.015] border border-white/5 animate-pulse" />
                ))}
              </div>
            ) : listings.length === 0 ? (
              <GlassCard level={1} className="py-12 text-center text-slate-500">
                <ShieldCheck className="h-10 w-10 mx-auto text-slate-600 mb-3" />
                <h3 className="text-white font-bold mb-1">No operational agents matched</h3>
                <p className="text-xs">Try clearing search values to refresh standard models.</p>
              </GlassCard>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {listings.map((agent) => (
                  <GlassCard
                    key={agent.id}
                    level={2}
                    onClick={() => navigate(`/marketplace/${agent.id}`)}
                    className="flex flex-col justify-between hover:scale-[1.01] transition-transform duration-200"
                  >
                    <div>
                      {/* Top thin border indicator */}
                      <div className="flex justify-between items-start mb-4">
                        <span className="text-[10px] font-mono text-[#F8FAFC]/45 uppercase tracking-wider block">
                          by {agent.developer}
                        </span>
                        <TrustBadge status={agent.trustStatus} />
                      </div>

                      <h3 className="font-sans font-extrabold text-base text-white mb-2">
                        {agent.name}
                      </h3>
                      
                      <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed mb-4">
                        {agent.shortDescription}
                      </p>

                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {agent.tags.slice(0, 3).map((tag, i) => (
                          <span key={i} className="px-2 py-0.5 bg-white/[0.02] border border-white/[0.08] text-[9px] font-mono text-slate-400 uppercase tracking-widest rounded-md">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="border-t border-white/[0.05] pt-4 flex flex-col gap-3">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-[#F8FAFC]/45 flex items-center gap-1">
                          ★ <span className="text-white">{agent.avgRating}</span>
                        </span>
                        <span className="text-indigo-400 font-semibold">
                          {agent.priceMode === "free" ? "FREE" : agent.priceMode === "monthly" ? `$${agent.price} / mo` : `$${agent.price} / call`}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <AgentEmotionOrb agentId={agent.id} size={16} showLabel={false} />
                        <NeonButton size="sm" onClick={(e) => openInstall(agent, e)}>
                          Install
                        </NeonButton>
                      </div>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AI RECOMMENDATION MODAL (FULL OVERLAY) */}
      {recommendModalOpen && (
        <div className="fixed inset-0 z-[2200] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 bg-black/90 backdrop-blur-md"
            onClick={() => setRecommendModalOpen(false)}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative w-full max-w-2xl bg-[#080810] border border-white/[0.1] rounded-2xl shadow-[0_32px_80px_rgba(0,0,0,0.8)] z-10 p-8"
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-4 mb-6">
              <h3 className="font-sans font-bold text-lg text-white flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-indigo-400 animate-pulse" /> AI Agent Recommender
              </h3>
              <button onClick={() => setRecommendModalOpen(false)} className="text-slate-500 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[11px] font-mono text-slate-400 uppercase tracking-widest block font-bold">What workflows want you to construct?</label>
                <input
                  type="text"
                  placeholder="e.g., Audit container logs, re-average values, and message Slack"
                  value={recQuery}
                  onChange={(e) => setRecQuery(e.target.value)}
                  className="w-full p-4 bg-[#0C0C16] border border-white/10 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-mono text-slate-400 uppercase tracking-widest block font-bold mb-2">My current state emotion</label>
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    {["Curious", "Frustrated", "Confident", "Confused"].map((e) => (
                      <button
                        key={e}
                        type="button"
                        onClick={() => setRecEmotion(e)}
                        className={`py-2 px-3 rounded-lg border text-left cursor-pointer transition-colors ${
                          recEmotion === e ? "border-indigo-500/50 bg-indigo-500/10 text-indigo-400" : "border-white/5 bg-white/[0.01] text-slate-400"
                        }`}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-mono text-slate-400 uppercase tracking-widest block font-bold mb-2">Budget tier</label>
                  <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                    {["Free", "Low", "Any"].map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setRecBudget(b)}
                        className={`py-2 px-3 rounded-lg border text-center cursor-pointer transition-colors ${
                          recBudget === b ? "border-cyan-500/50 bg-cyan-500/10 text-cyan-400" : "border-white/5 bg-white/[0.01] text-slate-400"
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <NeonButton variant="primary" onClick={getAIRecommendations} loading={recLoading} className="w-full">
                Compose Recommended Swarm configuration
              </NeonButton>

              {/* Recommendation response representation */}
              {recResult && (
                <div className="p-5 border border-[#10B981]/20 bg-[#10B981]/5 rounded-xl space-y-4">
                  <div className="flex items-center justify-between border-b border-emerald-500/10 pb-3">
                    <span className="text-[11px] font-mono text-emerald-400 uppercase tracking-widest font-extrabold flex items-center gap-1.5">
                      Recommended routing pipeline
                    </span>
                    <span className="text-xs font-mono text-white/50">{recResult.totalCost || "Free"}</span>
                  </div>

                  {/* Flow pipeline nodes display */}
                  <div className="flex items-center gap-3 justify-center text-xs tracking-wide">
                    {recResult.pipeline?.map((node: any, idx: number) => (
                      <React.Fragment key={node.id}>
                        <div className="p-3 bg-white/[0.03] border border-white/10 rounded-lg text-center font-mono">
                          <div className="font-bold text-white mb-0.5">{node.name}</div>
                          <span className="text-[9px] text-[#06B6D4] uppercase">{node.category}</span>
                        </div>
                        {idx < recResult.pipeline.length - 1 && (
                          <ChevronRight className="h-5 w-5 text-indigo-400 shrink-0" />
                        )}
                      </React.Fragment>
                    ))}
                  </div>

                  <p className="text-xs text-white/70 leading-relaxed italic bg-black/20 p-3 rounded-lg">
                    🧠 &quot;{recResult.reasoning}&quot;
                  </p>

                  <NeonButton variant="success" className="w-full" onClick={handleBuildPipelineFromRec}>
                    Preload Swarm in Workspace Composer
                  </NeonButton>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* INSTALL CORE AGENT MODAL */}
      <InstallAgentModal
        isOpen={installModalOpen}
        onClose={() => {
          setInstallModalOpen(false);
          setSelectedAgentForInstall(null);
        }}
        agent={selectedAgentForInstall}
      />
    </div>
  );
};
export default Marketplace;
