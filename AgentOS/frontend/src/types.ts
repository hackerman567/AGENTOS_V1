export interface Agent {
  id: string;
  name: string;
  developer: string;
  category: "enterprise" | "developer" | "customer" | "security" | "data_processing" | "communication";
  trustStatus: "verified" | "trusted" | "pending" | "rejected" | "unverified";
  priceMode: "free" | "per_call" | "monthly";
  price: string;
  shortDescription: string;
  longDescription: string;
  avgRating: number;
  totalInstalls: number;
  avgLatencyMs: number;
  tags: string[];
  examplePayload: string;
  exampleResponse: string;
  approvedAt: string;
}

export interface Review {
  id: string;
  stars: number;
  title: string;
  date: string;
  text: string;
  helpfulVotes: number;
  emotionDuringUse: string;
  verifiedPurchase: boolean;
}

export interface Pipeline {
  id: string;
  name: string;
  nodes: any[];
  edges: any[];
  status: "draft" | "sandbox_pending" | "sandbox_passed" | "deployed";
  installedAgents: string[];
}

export interface SwarmMood {
  overallMood: string;
  anxietyIndex: number;
  confidenceIndex: number;
  confidentCount: number;
  anxiousCount: number;
  burntOutCount: number;
  neutralCount: number;
  primaryState?: string;
  entropyDegree?: number;
}

export interface ListingStats {
  totalListings: number;
  activeAgents: number;
  totalInstalls: number;
  totalDevelopers: number;
  categoryDistribution: Record<string, number>;
}
