import React, { useState, useEffect } from "react";
import {
  Cloud,
  Server,
  Cpu,
  ShieldCheck,
  Terminal,
  Copy,
  Check,
  Activity,
  Layers,
  Zap,
  ArrowRight,
  ExternalLink
} from "lucide-react";
import { GlassCard } from "../components/ui/GlassCard";
import { NeonButton } from "../components/ui/NeonButton";
import toast from "react-hot-toast";

interface ServiceHealth {
  status: string;
  backend: string;
  latencyMs: number | null;
}

const AWS_SERVICES = [
  {
    name: "AWS App Runner / ECS Fargate",
    role: "Serverless Container Compute",
    description:
      "Hosts the FastAPI cognitive orchestrator and React/Express frontend with auto-scaling and zero-downtime deployments.",
    icon: Server,
    color: "text-amber-400",
    bg: "bg-amber-500/10 border-amber-500/20"
  },
  {
    name: "Amazon Bedrock",
    role: "Foundation Model Routing",
    description:
      "Enterprise-grade LLM inference layer for emotionally-aware agent reasoning, complementing Groq low-latency routing.",
    icon: Cpu,
    color: "text-indigo-400",
    bg: "bg-indigo-500/10 border-indigo-500/20"
  },
  {
    name: "Amazon CloudWatch",
    role: "Swarm Telemetry & Logs",
    description:
      "Streams real-time Swarm Synchrony coherence metrics, agent latencies, and emotional state transitions.",
    icon: Activity,
    color: "text-cyan-400",
    bg: "bg-cyan-500/10 border-cyan-500/20"
  },
  {
    name: "AWS IAM & Secrets Manager",
    role: "Zero-Trust Security",
    description:
      "Secures API keys (Groq, Gemini, Bedrock) and enforces least-privilege execution across agent pipelines.",
    icon: ShieldCheck,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10 border-emerald-500/20"
  }
];

const DEPLOY_COMMANDS = [
  {
    id: "compose",
    title: "1. Local & Container Verification",
    cmd: "docker-compose up --build -d"
  },
  {
    id: "ecr",
    title: "2. Push Images to Amazon ECR",
    cmd: "aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com\ndocker build -t agentos-backend ./backend\ndocker tag agentos-backend:latest <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/agentos-backend:latest\ndocker push <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/agentos-backend:latest"
  },
  {
    id: "apprunner",
    title: "3. Deploy on AWS App Runner",
    cmd: "aws apprunner create-service --service-name agentos-prod --source-configuration '{\"ImageRepository\":{\"ImageIdentifier\":\"<ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/agentos-backend:latest\",\"ImageRepositoryType\":\"ECR\",\"ImageConfiguration\":{\"Port\":\"8000\"}}}'"
  }
];

export const AwsDeploy: React.FC = () => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [health, setHealth] = useState<ServiceHealth>({
    status: "checking",
    backend: "Probing /api/health...",
    latencyMs: null
  });

  const checkHealth = async () => {
    const start = performance.now();
    try {
      const res = await fetch("/api/health");
      const elapsed = Math.round(performance.now() - start);
      if (res.ok) {
        setHealth({
          status: "healthy",
          backend: "FastAPI Orchestrator Online",
          latencyMs: elapsed
        });
      } else {
        setHealth({
          status: "degraded",
          backend: `HTTP ${res.status}`,
          latencyMs: elapsed
        });
      }
    } catch {
      setHealth({
        status: "offline",
        backend: "Backend not running locally (ready for container deploy)",
        latencyMs: null
      });
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Copied command to clipboard");
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs font-mono uppercase tracking-wider">
            <Cloud className="w-3.5 h-3.5" />
            AWS Cloud Architecture
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
            Ship <span className="text-indigo-400">AgentOS</span> on AWS
          </h1>
          <p className="text-slate-400 max-w-2xl text-sm md:text-base leading-relaxed">
            Production-ready cloud architecture for emotionally-aware AI agent swarms.
            Containerized for AWS App Runner &amp; ECS Fargate, with Amazon Bedrock model
            routing and CloudWatch telemetry.
          </p>
        </div>

        {/* Live Health Pill */}
        <GlassCard className="px-4 py-3 flex items-center gap-3 shrink-0">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              health.status === "healthy"
                ? "bg-emerald-400 shadow-[0_0_10px_#34d399]"
                : health.status === "checking"
                ? "bg-amber-400 animate-pulse"
                : "bg-slate-400"
            }`}
          />
          <div className="text-xs">
            <div className="font-semibold text-white">{health.backend}</div>
            <div className="text-slate-400 font-mono">
              {health.latencyMs !== null ? `Latency: ${health.latencyMs}ms` : "Container-ready"}
            </div>
          </div>
          <button
            onClick={checkHealth}
            className="ml-2 text-xs font-mono text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            Re-check
          </button>
        </GlassCard>
      </div>

      {/* AWS Service Architecture Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {AWS_SERVICES.map((svc) => {
          const Icon = svc.icon;
          return (
            <GlassCard key={svc.name} className="p-6 space-y-3 hover:border-white/15 transition-all">
              <div className="flex items-center justify-between">
                <div className={`p-2.5 rounded-xl border ${svc.bg}`}>
                  <Icon className={`w-5 h-5 ${svc.color}`} />
                </div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  {svc.role}
                </span>
              </div>
              <h3 className="text-lg font-bold text-white">{svc.name}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{svc.description}</p>
            </GlassCard>
          );
        })}
      </div>

      {/* Pipeline Flow */}
      <GlassCard className="p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Layers className="w-4 h-4 text-indigo-400" />
          End-to-End AWS Request Flow
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
          <span className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-200">
            React + Vite UI (CloudFront / App Runner)
          </span>
          <ArrowRight className="w-4 h-4 text-slate-500" />
          <span className="px-3 py-1.5 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
            FastAPI Swarm Orchestrator (ECS Fargate)
          </span>
          <ArrowRight className="w-4 h-4 text-slate-500" />
          <span className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300">
            Amazon Bedrock / Groq Inference
          </span>
          <ArrowRight className="w-4 h-4 text-slate-500" />
          <span className="px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
            CloudWatch Synchrony Telemetry
          </span>
        </div>
      </GlassCard>

      {/* Deployment Commands */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Terminal className="w-5 h-5 text-indigo-400" />
            One-Click AWS Deployment Commands
          </h2>
          <span className="text-xs font-mono text-slate-400">
            Dockerfiles &amp; docker-compose.yml included in repo
          </span>
        </div>

        <div className="space-y-4">
          {DEPLOY_COMMANDS.map((item) => (
            <GlassCard key={item.id} className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white">{item.title}</span>
                <button
                  onClick={() => handleCopy(item.id, item.cmd)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-slate-300 transition-colors"
                >
                  {copiedId === item.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3.5 rounded-xl bg-black/50 border border-white/5 text-xs font-mono text-indigo-200 overflow-x-auto whitespace-pre-wrap">
                {item.cmd}
              </pre>
            </GlassCard>
          ))}
        </div>
      </div>

      {/* CTA Footer */}
      <GlassCard className="p-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-indigo-500/20">
        <div className="flex items-center gap-3">
          <Zap className="w-5 h-5 text-amber-400 shrink-0" />
          <p className="text-sm text-slate-300">
            Ready to test your agent swarm before deploying? Open the{" "}
            <span className="text-white font-semibold">Swarm Composer</span> or{" "}
            <span className="text-white font-semibold">Observatory</span>.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <NeonButton onClick={() => (window.location.href = "/composer")}>
            Open Composer
            <ExternalLink className="w-4 h-4 ml-1.5 inline" />
          </NeonButton>
        </div>
      </GlassCard>
    </div>
  );
};
