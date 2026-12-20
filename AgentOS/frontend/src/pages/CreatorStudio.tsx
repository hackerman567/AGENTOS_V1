import React, { useState } from "react";
import { useMarketplaceStore } from "../store/useMarketplaceStore";
import { useSessionStore } from "../store/useSessionStore";
import { GlassCard } from "../components/ui/GlassCard";
import { NeonButton } from "../components/ui/NeonButton";
import { Wrench, Upload, Send, Code, Zap } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

export const CreatorStudio: React.FC = () => {
  const { userId } = useSessionStore();
  const { submitNewAgent } = useMarketplaceStore();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    agent_name: "",
    developer_name: "",
    description: "",
    long_description: "",
    pricing_model: "free",
    price_per_call: 0,
    monthly_price: 0,
    use_case_categories: ["developer"],
    capability_tags: "",
    avg_latency_ms: 200,
    example_payload: '{\n  "query": "test"\n}',
    example_response: '{\n  "status": "success"\n}'
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, use_case_categories: [e.target.value] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const payload = {
        ...formData,
        developer_id: userId,
        capability_tags: formData.capability_tags.split(',').map(t => t.trim()).filter(Boolean),
        example_payload: JSON.parse(formData.example_payload),
        example_response: JSON.parse(formData.example_response),
        price_per_call: Number(formData.price_per_call),
        monthly_price: Number(formData.monthly_price),
        avg_latency_ms: Number(formData.avg_latency_ms)
      };

      await submitNewAgent(payload);
      toast.success("Agent submitted to marketplace successfully!");
      navigate('/developer');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to submit agent. Check JSON formatting.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 pt-24 pb-24 text-[#F8FAFC]">
      <div className="flex items-center gap-4 mb-8 border-b border-white/[0.04] pb-6">
        <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
          <Wrench className="h-6 w-6 text-indigo-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">Creator Studio</h1>
          <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mt-1">Publish a new agent to the global marketplace</p>
        </div>
      </div>

      <GlassCard level={2} className="p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-2 uppercase">Agent Name</label>
              <input
                required
                name="agent_name"
                value={formData.agent_name}
                onChange={handleChange}
                className="w-full bg-[#0A0A14] border border-white/10 rounded-lg p-3 text-white focus:border-indigo-500 outline-none text-sm"
                placeholder="e.g. DataSynthesizer v2"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-2 uppercase">Developer / Org Name</label>
              <input
                required
                name="developer_name"
                value={formData.developer_name}
                onChange={handleChange}
                className="w-full bg-[#0A0A14] border border-white/10 rounded-lg p-3 text-white focus:border-indigo-500 outline-none text-sm"
                placeholder="Your name or organization"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-2 uppercase">Short Description</label>
            <input
              required
              name="description"
              value={formData.description}
              onChange={handleChange}
              className="w-full bg-[#0A0A14] border border-white/10 rounded-lg p-3 text-white focus:border-indigo-500 outline-none text-sm"
              placeholder="One sentence summary of capabilities"
              maxLength={150}
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-2 uppercase">Comprehensive Description</label>
            <textarea
              required
              name="long_description"
              value={formData.long_description}
              onChange={handleChange}
              className="w-full bg-[#0A0A14] border border-white/10 rounded-lg p-3 text-white focus:border-indigo-500 outline-none text-sm min-h-[120px] font-mono"
              placeholder="Detailed explanation of features, security, and integration..."
            />
          </div>

          {/* Categorization */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-white/[0.04]">
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-2 uppercase">Primary Category</label>
              <select
                name="use_case_categories"
                value={formData.use_case_categories[0]}
                onChange={handleCategoryChange}
                className="w-full bg-[#0A0A14] border border-white/10 rounded-lg p-3 text-white focus:border-indigo-500 outline-none text-sm"
              >
                <option value="enterprise">Enterprise</option>
                <option value="developer">Developer</option>
                <option value="customer">Customer Service</option>
                <option value="security">Security</option>
                <option value="data_processing">Data Processing</option>
                <option value="communication">Communication</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-mono text-slate-400 mb-2 uppercase">Tags (comma separated)</label>
              <input
                required
                name="capability_tags"
                value={formData.capability_tags}
                onChange={handleChange}
                className="w-full bg-[#0A0A14] border border-white/10 rounded-lg p-3 text-white focus:border-indigo-500 outline-none text-sm font-mono"
                placeholder="nlp, code-review, auto-fix..."
              />
            </div>
          </div>

          {/* Pricing & Performance */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 pt-4 border-t border-white/[0.04]">
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-2 uppercase">Pricing Model</label>
              <select
                name="pricing_model"
                value={formData.pricing_model}
                onChange={handleChange}
                className="w-full bg-[#0A0A14] border border-white/10 rounded-lg p-3 text-white focus:border-indigo-500 outline-none text-sm"
              >
                <option value="free">Free</option>
                <option value="per_call">Per Call</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            
            {formData.pricing_model === 'per_call' && (
              <div>
                <label className="block text-[10px] font-mono text-slate-400 mb-2 uppercase">Price per Call ($)</label>
                <input type="number" step="0.001" name="price_per_call" value={formData.price_per_call} onChange={handleChange} className="w-full bg-[#0A0A14] border border-white/10 rounded-lg p-3 text-white focus:border-indigo-500 outline-none text-sm font-mono" />
              </div>
            )}
            {formData.pricing_model === 'monthly' && (
              <div>
                <label className="block text-[10px] font-mono text-slate-400 mb-2 uppercase">Monthly Price ($)</label>
                <input type="number" step="0.01" name="monthly_price" value={formData.monthly_price} onChange={handleChange} className="w-full bg-[#0A0A14] border border-white/10 rounded-lg p-3 text-white focus:border-indigo-500 outline-none text-sm font-mono" />
              </div>
            )}

            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-2 uppercase flex items-center gap-1">
                <Zap className="h-3 w-3" /> Est. Latency (ms)
              </label>
              <input type="number" required name="avg_latency_ms" value={formData.avg_latency_ms} onChange={handleChange} className="w-full bg-[#0A0A14] border border-white/10 rounded-lg p-3 text-white focus:border-indigo-500 outline-none text-sm font-mono" />
            </div>
          </div>

          {/* Schema Definitions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/[0.04]">
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-2 uppercase flex items-center gap-2">
                <Code className="h-3 w-3" /> Example Payload (JSON)
              </label>
              <textarea
                required
                name="example_payload"
                value={formData.example_payload}
                onChange={handleChange}
                className="w-full bg-[#05050A] border border-white/10 rounded-lg p-4 text-emerald-400 focus:border-indigo-500 outline-none text-xs font-mono min-h-[150px]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-2 uppercase flex items-center gap-2">
                <Code className="h-3 w-3" /> Example Response (JSON)
              </label>
              <textarea
                required
                name="example_response"
                value={formData.example_response}
                onChange={handleChange}
                className="w-full bg-[#05050A] border border-white/10 rounded-lg p-4 text-cyan-400 focus:border-indigo-500 outline-none text-xs font-mono min-h-[150px]"
              />
            </div>
          </div>

          <div className="pt-6 border-t border-white/[0.04] flex justify-end">
            <NeonButton variant="primary" type="submit" loading={loading} className="gap-2 px-8">
              <Upload className="h-4 w-4" /> Submit to Review
            </NeonButton>
          </div>
        </form>
      </GlassCard>
    </div>
  );
};
