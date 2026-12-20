import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";

// App layout wrapping elements
import { Navbar } from "./components/layout/Navbar";
import { useSessionStore } from "./store/useSessionStore";

// Application page modules
import { Landing } from "./pages/Landing";
import { Marketplace } from "./pages/Marketplace";
import { AgentDetail } from "./pages/AgentDetail";
import { Composer } from "./pages/Composer";
import { IntelligenceChat } from "./pages/IntelligenceChat";
import { DeveloperDashboard } from "./pages/DeveloperDashboard";
import { Observatory } from "./pages/Observatory";
import { CreatorStudio } from "./pages/CreatorStudio";
import { AwsDeploy } from "./pages/AwsDeploy";
import { DimensionBackground } from "./components/ui/DimensionBackground";

// Wrapper to scroll to top smoothly on route change
const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

export default function App() {
  const { currentEmotion } = useSessionStore();

  useEffect(() => {
    // Sync document-level properties like body classes
    document.body.className = `emotion-${currentEmotion}`;
  }, [currentEmotion]);

  return (
    <BrowserRouter>
      <ScrollToTop />

      {/* Quantum Dimension Background Layer */}
      <DimensionBackground />

      {/* Global Toast notifications configured with glass blur structures */}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "rgba(12, 12, 22, 0.9)",
            color: "#F8FAFC",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            backdropFilter: "blur(12px)",
            borderRadius: "16px",
            fontSize: "12px",
            fontFamily: "var(--font-sans)",
            maxWidth: "380px"
          }
        }}
      />

      {/* Persistent top-navigation header */}
      <Navbar />

      {/* Primary responsive page channel router routes with transparent bleeding container */}
      <main className="min-h-screen bg-transparent pt-16 relative z-10">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/marketplace" element={<Marketplace />} />
          <Route path="/marketplace/:listingId" element={<AgentDetail />} />
          <Route path="/composer" element={<Composer />} />
          <Route path="/intelligence" element={<IntelligenceChat />} />
          <Route path="/developer" element={<DeveloperDashboard />} />
          <Route path="/observatory" element={<Observatory />} />
          <Route path="/studio" element={<CreatorStudio />} />
          <Route path="/aws-deploy" element={<AwsDeploy />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
