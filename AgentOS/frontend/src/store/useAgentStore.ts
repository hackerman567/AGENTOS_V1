import { create } from "zustand";
import axios from "axios";
import { Agent, SwarmMood } from "../types";

const API_BASE = "";

// Map backend snake_case AgentInfo to frontend Agent type
function mapAgent(raw: any): Agent {
  return {
    id: raw.agent_id || raw.id || "",
    name: raw.name || "",
    developer: raw.developer || "AgentOS Core",
    category: (raw.capability_tags?.[0] || raw.category || "developer").toLowerCase() as any,
    trustStatus: raw.trust_status || "pending",
    priceMode: "free",
    price: "0",
    shortDescription: raw.description || "",
    longDescription: raw.description || "",
    avgRating: 4.5,
    totalInstalls: 0,
    avgLatencyMs: raw.avg_latency_ms ?? 200,
    tags: raw.capability_tags || [],
    examplePayload: "{}",
    exampleResponse: "{}",
    approvedAt: "N/A",
  };
}

interface AgentState {
  agents: Agent[];
  agentEmotions: Record<string, string>;
  swarmMood: SwarmMood | null;
  loading: boolean;
  loadAgents: () => Promise<void>;
  loadAllEmotions: () => Promise<void>;
  recordAgentEvent: (agentId: string, event: string) => Promise<void>;
  fetchSwarmMood: () => Promise<void>;
  loadSwarmMood: () => Promise<void>;
  broadcastSwarmEmotion: (emotion: string) => Promise<void>;
}

export const useAgentStore = create<AgentState>((set, get) => ({
  agents: [],
  agentEmotions: {},
  swarmMood: null,
  loading: false,

  loadAgents: async () => {
    set({ loading: true });
    try {
      const res = await axios.get(`${API_BASE}/api/v1/agents/all`);
      const raw: any[] = Array.isArray(res.data) ? res.data : [];
      set({ agents: raw.map(mapAgent) });
    } catch (err) {
      console.error("Failed to load agents", err);
    } finally {
      set({ loading: false });
    }
  },

  loadAllEmotions: async () => {
    const { agents } = get();
    const emotionsMap: Record<string, string> = {};
    try {
      await Promise.all(
        agents.map(async (agent) => {
          try {
            const res = await axios.get(`${API_BASE}/api/v1/agents/${agent.id}/emotion`);
            emotionsMap[agent.id] = res.data.emotion || "neutral";
          } catch {
            emotionsMap[agent.id] = "neutral";
          }
        })
      );
      set({ agentEmotions: { ...get().agentEmotions, ...emotionsMap } });
    } catch (err) {
      console.error("Error loading agent emotions", err);
    }
  },

  recordAgentEvent: async (agentId, event) => {
    try {
      const res = await axios.post(`${API_BASE}/api/v1/agents/${agentId}/emotion/record`, { event });
      set((state) => ({
        agentEmotions: { ...state.agentEmotions, [agentId]: res.data.emotion || "neutral" },
      }));
      get().fetchSwarmMood();
    } catch (err) {
      console.error("Error recording agent event", err);
    }
  },

  fetchSwarmMood: async () => {
    const { agents } = get();
    if (!agents.length) return;
    try {
      const ids = agents.map((a) => a.id);
      // Backend expects { agent_ids: [...] }
      const res = await axios.post(`${API_BASE}/api/v1/swarm/mood`, { agent_ids: ids });
      set({ swarmMood: res.data });
    } catch (err) {
      console.error("Error fetching swarm mood", err);
    }
  },

  loadSwarmMood: async () => {
    await get().fetchSwarmMood();
  },

  broadcastSwarmEmotion: async (_emotion: string) => {
    // No broadcast endpoint on backend — just refresh mood
    await get().fetchSwarmMood();
  },
}));
