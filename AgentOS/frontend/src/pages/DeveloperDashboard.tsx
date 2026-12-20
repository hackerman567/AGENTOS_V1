import React, { useEffect, useState } from "react";
import { useSessionStore } from "../store/useSessionStore";
import { GlassCard } from "../components/ui/GlassCard";
import { NeonButton } from "../components/ui/NeonButton";
import { Code2, DollarSign, Activity, Package, Settings } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";

export const DeveloperDashboard: React.FC = () => {
  const { userId } = useSessionStore();
  const [developer, setDeveloper] = useState<any>(null);
  const [revenue, setRevenue] = useState<any>(null);
  const [myListings, setMyListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Registration form state
  const [isRegistering, setIsRegistering] = useState(false);
  const [devName, setDevName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [githubUrl, setGithubUrl] = useState("");

  useEffect(() => {
    fetchDeveloperData();
  }, []);

  const fetchDeveloperData = async () => {
    setLoading(true);
    try {
      const devRes = await axios.get(`/api/v1/marketplace/developers/${userId}`);
      setDeveloper(devRes.data);

      const [revRes, listRes] = await Promise.all([
        axios.get(`/api/v1/marketplace/developers/${userId}/revenue`),
        axios.get(`/api/v1/marketplace/listings/developer/${userId}`)
      ]);
      setRevenue(revRes.data);
      setMyListings(listRes.data?.listings || listRes.data || []);
    } catch (err: any) {
      if (err.response?.status === 404) {
        // Developer not registered yet
        setDeveloper(null);
      } else {
        toast.error("Failed to load developer dashboard");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsRegistering(true);
    try {
      await axios.post("/api/v1/marketplace/developers/register", {
        user_id: userId,
        developer_name: devName,
        contact_email: contactEmail,
        github_url: githubUrl || null
      });
      toast.success("Successfully registered as AgentOS Developer!");
      await fetchDeveloperData();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Registration failed");
    } finally {
      setIsRegistering(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-64px)] items-center justify-center text-indigo-400">
        <Activity className="h-8 w-8 animate-pulse" />
      </div>
    );
  }

  // Not Registered View
  if (!developer) {
    return (
      <div className="max-w-2xl mx-auto pt-24 px-6 pb-12">
        <GlassCard level={2} className="p-8 border-t-[3px] border-t-indigo-500">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
              <Code2 className="h-6 w-6 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Join the AgentOS Ecosystem</h2>
              <p className="text-xs text-slate-400 mt-1">Register as a developer to publish and monetize agents.</p>
            </div>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-[10px] font-mono text-slate-500 mb-1">DEVELOPER / ORG NAME *</label>
              <input
                required
                type="text"
                value={devName}
                onChange={e => setDevName(e.target.value)}
                className="w-full bg-[#0A0A14] border border-white/10 rounded-lg p-3 text-white focus:border-indigo-500 outline-none text-sm"
                placeholder="e.g. Nova Corp Labs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-slate-500 mb-1">CONTACT EMAIL *</label>
              <input
                required
                type="email"
                value={contactEmail}
                onChange={e => setContactEmail(e.target.value)}
                className="w-full bg-[#0A0A14] border border-white/10 rounded-lg p-3 text-white focus:border-indigo-500 outline-none text-sm"
                placeholder="developer@example.com"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-slate-500 mb-1">GITHUB URL (OPTIONAL)</label>
              <input
                type="url"
                value={githubUrl}
                onChange={e => setGithubUrl(e.target.value)}
                className="w-full bg-[#0A0A14] border border-white/10 rounded-lg p-3 text-white focus:border-indigo-500 outline-none text-sm"
                placeholder="https://github.com/your-org"
              />
            </div>
            <div className="pt-4">
              <NeonButton variant="primary" type="submit" loading={isRegistering} className="w-full py-3">
                Initialize Developer Profile
              </NeonButton>
            </div>
          </form>
        </GlassCard>
      </div>
    );
  }

  // Dashboard View
  return (
    <div className="max-w-6xl mx-auto px-6 pt-24 pb-12">
      <div className="flex justify-between items-end mb-8 border-b border-white/[0.04] pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Developer Portal</h1>
          <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">
            {developer.developer_name} · STATUS: <span className="text-emerald-400">{developer.verified ? "Verified" : "Unverified"}</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <GlassCard level={1} className="p-6 border-t-[3px] border-t-emerald-400">
          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] font-mono text-slate-400 uppercase">Monthly Revenue</span>
            <DollarSign className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-mono font-bold text-white mb-1">
            ${revenue?.total_revenue?.toFixed(2) || "0.00"}
          </div>
          <div className="text-xs text-slate-500">From {revenue?.total_calls || 0} API calls</div>
        </GlassCard>

        <GlassCard level={1} className="p-6 border-t-[3px] border-t-indigo-400">
          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] font-mono text-slate-400 uppercase">Active Agents</span>
            <Package className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="text-3xl font-mono font-bold text-white mb-1">
            {myListings.length}
          </div>
          <div className="text-xs text-slate-500">Published to marketplace</div>
        </GlassCard>

        <GlassCard level={1} className="p-6 border-t-[3px] border-t-cyan-400">
          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] font-mono text-slate-400 uppercase">Avg Rating</span>
            <Activity className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-mono font-bold text-white mb-1">
            {myListings.length > 0 
              ? (myListings.reduce((acc, l) => acc + (l.avg_rating || 0), 0) / myListings.length).toFixed(1)
              : "0.0"}
          </div>
          <div className="text-xs text-slate-500">Across all deployed agents</div>
        </GlassCard>
      </div>

      <GlassCard level={2} className="p-6">
        <h3 className="text-sm font-bold text-white mb-6 uppercase tracking-wide font-mono">Your Deployed Agents</h3>
        
        {myListings.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-white/10 rounded-xl">
            <Package className="h-8 w-8 text-slate-600 mx-auto mb-3" />
            <p className="text-sm text-slate-400 mb-4">You haven't published any agents yet.</p>
            <NeonButton variant="primary" onClick={() => window.location.href = '/studio'}>
              Open Creator Studio
            </NeonButton>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="text-[10px] font-mono uppercase text-slate-500 border-b border-white/10">
                <tr>
                  <th className="pb-3 px-4">Agent Name</th>
                  <th className="pb-3 px-4">Category</th>
                  <th className="pb-3 px-4">Status</th>
                  <th className="pb-3 px-4 text-right">Installs</th>
                  <th className="pb-3 px-4 text-right">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {myListings.map(listing => (
                  <tr key={listing.listing_id || listing.id} className="hover:bg-white/[0.02]">
                    <td className="py-4 px-4 font-bold text-white">{listing.agent_name || listing.name}</td>
                    <td className="py-4 px-4">
                      <span className="px-2 py-1 bg-white/[0.03] border border-white/10 rounded-md text-[10px] font-mono">
                        {(listing.category || listing.use_case_categories?.[0] || 'Unknown').toUpperCase()}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`text-[10px] font-mono uppercase px-2 py-1 rounded-full ${
                        listing.trust_status === 'verified' ? 'bg-emerald-500/10 text-emerald-400' :
                        listing.trust_status === 'trusted' ? 'bg-cyan-500/10 text-cyan-400' :
                        'bg-slate-500/10 text-slate-400'
                      }`}>
                        {listing.trust_status || 'Pending'}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right font-mono">{listing.total_installs || 0}</td>
                    <td className="py-4 px-4 text-right font-mono text-indigo-300">{(listing.avg_rating || 0).toFixed(1)} ★</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </div>
  );
};
