import { create } from "zustand";

interface SessionState {
  sessionId: string;
  userId: string;
  currentEmotion: string;
  conversationHistory: Array<{ role: "user" | "assistant"; text: string; emotion?: string; strategy?: string; actions?: string[] }>;
  currentDimension: string;
  customBgUrl: string;
  bgType: "video" | "image" | "none"; // custom or preset type
  setEmotion: (emotion: string) => void;
  addToHistory: (turn: { role: "user" | "assistant"; text: string; emotion?: string; strategy?: string; actions?: string[] }) => void;
  setDimension: (dimension: string, bgType: "video" | "image" | "none", customBgUrl?: string) => void;
  clearSession: () => void;
}

const emotionColors: Record<string, string> = {
  neutral: "#6366F1",
  confident: "#10B981",
  anxious: "#F59E0B",
  frustrated: "#EF4444",
  curious: "#06B6D4",
  confused: "#F59E0B"
};

export const useSessionStore = create<SessionState>((set) => {
  // Read or generate session ID
  let cachedId = localStorage.getItem("agent_os_session_id");
  if (!cachedId) {
    cachedId = `session_${Math.random().toString(36).substring(2, 11)}`;
    localStorage.setItem("agent_os_session_id", cachedId);
  }

  return {
    sessionId: cachedId,
    userId: "hackathon_demo_user",
    currentEmotion: "neutral",
    conversationHistory: [
      { role: "assistant", text: "Welcome developer! AgentOS systems initialized. Ask me any configuration questions or request flow recommendations.", strategy: "Empathetic + Concise" }
    ],
    currentDimension: "custom-image",
    customBgUrl: "/src/assets/images/agent_marketplace_system_bg_1782028652670.jpg",
    bgType: "image",
    setEmotion: (emotion) => {
      const normalized = emotion.toLowerCase();
      const color = emotionColors[normalized] || emotionColors.neutral;
      if (typeof document !== "undefined") {
        document.documentElement.style.setProperty("--emotion-color", color);
      }
      set({ currentEmotion: normalized });
    },
    addToHistory: (turn) => set((state) => ({ conversationHistory: [...state.conversationHistory, turn] })),
    setDimension: (dimension, bgType, customBgUrl = "") => {
      set({ currentDimension: dimension, bgType, customBgUrl });
    },
    clearSession: () => set((state) => ({
      conversationHistory: [
        { role: "assistant", text: "New cognitive session active. State re-synchronized with core operating nodes.", strategy: "System Reset" }
      ],
      currentEmotion: "neutral",
      currentDimension: "quantum-rift",
      customBgUrl: "",
      bgType: "none"
    }))
  };
});
