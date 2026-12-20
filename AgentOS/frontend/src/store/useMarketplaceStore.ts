import { create } from "zustand";
import axios from "axios";
import { Agent, Review } from "../types";

const API_BASE = "";
const USER_ID = "hackathon_demo_user";

// Helper: map backend snake_case listing to frontend Agent type
function mapListing(raw: any): Agent {
  return {
    id: raw.listing_id || raw.id || "",
    name: raw.agent_name || raw.name || "",
    developer: raw.developer_name || raw.developer || "Unknown",
    category: (raw.use_case_categories?.[0] || raw.category || "developer").toLowerCase(),
    trustStatus: raw.trust_status || raw.trustStatus || "pending",
    priceMode: raw.pricing_model || raw.priceMode || "free",
    price: String(raw.price_per_call || raw.monthly_price || raw.price || "0"),
    shortDescription: raw.description || raw.shortDescription || "",
    longDescription: raw.long_description || raw.longDescription || raw.description || "",
    avgRating: raw.avg_rating ?? raw.avgRating ?? 0,
    totalInstalls: raw.total_installs ?? raw.totalInstalls ?? 0,
    avgLatencyMs: raw.avg_latency_ms ?? raw.avgLatencyMs ?? 200,
    tags: raw.tags || raw.capability_tags || [],
    examplePayload: raw.example_payload
      ? typeof raw.example_payload === "string"
        ? raw.example_payload
        : JSON.stringify(raw.example_payload, null, 2)
      : raw.examplePayload || "{}",
    exampleResponse: raw.example_response
      ? typeof raw.example_response === "string"
        ? raw.example_response
        : JSON.stringify(raw.example_response, null, 2)
      : raw.exampleResponse || "{}",
    approvedAt: raw.approved_at || raw.approvedAt || raw.submitted_at || "N/A",
  };
}

function mapReview(raw: any): Review {
  return {
    id: raw.review_id || raw.id || "",
    stars: raw.rating || raw.stars || 0,
    title: raw.title || "",
    date: raw.created_at || raw.date || "",
    text: raw.body || raw.text || "",
    helpfulVotes: raw.helpful_votes ?? raw.helpfulVotes ?? 0,
    emotionDuringUse: raw.emotion_during_use || raw.emotionDuringUse || "neutral",
    verifiedPurchase: raw.was_sandboxed || raw.verifiedPurchase || false,
  };
}

interface MarketplaceState {
  listings: Agent[];
  featuredListings: Agent[];
  installedAgents: string[];
  currentListing: Agent | null;
  listingReviews: Review[];
  listingAnalysis: any | null;
  stats: any | null;
  loading: boolean;
  search: (params: { q?: string; category?: string; trust?: string[]; pricing?: string; sort?: string }) => Promise<void>;
  loadFeatured: () => Promise<void>;
  loadInstalledAgents: () => Promise<void>;
  loadStats: () => Promise<void>;
  loadDetails: (id: string) => Promise<void>;
  installAgent: (id: string) => Promise<void>;
  submitReview: (id: string, reviewData: { stars: number; title: string; text: string; emotionDuringUse: string; verifiedPurchase: boolean }) => Promise<void>;
  submitNewAgent: (formData: any) => Promise<any>;
  addSubmittedAgent: (agent: Agent) => void;
}

export const useMarketplaceStore = create<MarketplaceState>((set, get) => ({
  listings: [],
  featuredListings: [],
  installedAgents: [],
  currentListing: null,
  listingReviews: [],
  listingAnalysis: null,
  stats: null,
  loading: false,

  search: async (params) => {
    set({ loading: true });
    try {
      const queryParams = new URLSearchParams();
      if (params.q) queryParams.append("q", params.q);
      if (params.category && params.category !== "All") queryParams.append("category", params.category);
      if (params.trust && params.trust.length) queryParams.append("trust", params.trust.join(","));
      if (params.pricing && params.pricing !== "All") queryParams.append("pricing", params.pricing.toLowerCase());
      if (params.sort && params.sort !== "Relevance") queryParams.append("sort", params.sort.toLowerCase().replace(" ", "_"));

      const res = await axios.get(`${API_BASE}/api/v1/marketplace/search?${queryParams.toString()}`);
      // Backend returns { listings: [], total, page, page_size }
      const rawListings = res.data?.listings ?? res.data ?? [];
      set({ listings: rawListings.map(mapListing) });
    } catch (err) {
      console.error("Marketplace search error", err);
    } finally {
      set({ loading: false });
    }
  },

  loadFeatured: async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/v1/marketplace/featured`);
      // Backend returns { top_rated: [], most_installed: [] }
      const topRated: any[] = res.data?.top_rated ?? [];
      const mostInstalled: any[] = res.data?.most_installed ?? [];
      const seen = new Set<string>();
      const combined: Agent[] = [];
      for (const item of [...topRated, ...mostInstalled]) {
        const mapped = mapListing(item);
        if (!seen.has(mapped.id)) {
          seen.add(mapped.id);
          combined.push(mapped);
        }
      }
      set({ featuredListings: combined.slice(0, 3) });
    } catch (err) {
      console.error("Marketplace featured load error", err);
    }
  },

  loadInstalledAgents: async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/v1/marketplace/users/${USER_ID}/installs`);
      const installs = Array.isArray(res.data) ? res.data : [];
      const ids = installs.map((item: any) => item.install?.listing_id || item.listing_id || item.id);
      set({ installedAgents: [...new Set<string>(ids)] });
    } catch (err) {
      console.error("Error loading installed agents", err);
    }
  },

  loadStats: async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/v1/marketplace/stats`);
      set({ stats: res.data });
    } catch (err) {
      console.error("Marketplace stats load error", err);
    }
  },

  loadDetails: async (id) => {
    set({ loading: true, currentListing: null, listingReviews: [], listingAnalysis: null });
    try {
      const [detailsRes, reviewsRes, analysisRes] = await Promise.allSettled([
        axios.get(`${API_BASE}/api/v1/marketplace/listings/${id}`),
        axios.get(`${API_BASE}/api/v1/marketplace/listings/${id}/reviews`),
        axios.get(`${API_BASE}/api/v1/marketplace/listings/${id}/analysis`),
      ]);

      if (detailsRes.status === "fulfilled") {
        // Backend returns { listing: {...}, review_summary: {...} }
        const rawListing = detailsRes.value.data?.listing ?? detailsRes.value.data;
        set({ currentListing: mapListing(rawListing) });
      }

      if (reviewsRes.status === "fulfilled") {
        // Backend returns { reviews: [], summary: {...} }
        const rawReviews: any[] = reviewsRes.value.data?.reviews ?? reviewsRes.value.data ?? [];
        set({ listingReviews: rawReviews.map(mapReview) });
      }

      if (analysisRes.status === "fulfilled") {
        set({ listingAnalysis: analysisRes.value.data });
      }
    } catch (err) {
      console.error("Error loading agent details", err);
    } finally {
      set({ loading: false });
    }
  },

  installAgent: async (id) => {
    try {
      await axios.post(`${API_BASE}/api/v1/marketplace/listings/${id}/install`, {
        user_id: USER_ID,
        organisation_id: null,
      });
      set((state) => ({
        installedAgents: [...new Set([...state.installedAgents, id])],
      }));
    } catch (err) {
      console.error("Error installing agent", err);
    }
  },

  submitReview: async (id, reviewData) => {
    try {
      const res = await axios.post(`${API_BASE}/api/v1/marketplace/listings/${id}/reviews`, {
        user_id: USER_ID,
        user_role: "developer",
        rating: reviewData.stars,
        title: reviewData.title,
        body: reviewData.text,
        emotion_during_use: reviewData.emotionDuringUse,
        was_sandboxed: reviewData.verifiedPurchase,
      });
      const newReview = mapReview(res.data);
      set((state) => ({
        listingReviews: [...state.listingReviews, newReview],
      }));
      // Refresh listing to get updated avgRating
      const detailsRes = await axios.get(`${API_BASE}/api/v1/marketplace/listings/${id}`);
      const rawListing = detailsRes.data?.listing ?? detailsRes.data;
      set({ currentListing: mapListing(rawListing) });
    } catch (err) {
      console.error("Error submitting review", err);
    }
  },

  submitNewAgent: async (formData) => {
    try {
      const res = await axios.post(`${API_BASE}/api/v1/marketplace/listings/submit`, formData);
      return res.data;
    } catch (err) {
      console.error("Error submitting agent listing", err);
      throw err;
    }
  },

  addSubmittedAgent: (agent) => {
    set((state) => ({
      listings: [agent, ...state.listings],
    }));
  },
}));
