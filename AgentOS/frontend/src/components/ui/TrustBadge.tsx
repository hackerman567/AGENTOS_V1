import React from "react";
import { ShieldCheck, Star, Clock, AlertTriangle, XCircle } from "lucide-react";

interface TrustBadgeProps {
  status: "verified" | "trusted" | "pending" | "rejected" | "unverified";
  className?: string;
}

export const TrustBadge: React.FC<TrustBadgeProps> = ({ status, className = "" }) => {
  const configs = {
    verified: {
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/20",
      text: "text-emerald-400",
      icon: <ShieldCheck className="h-3 w-3 text-emerald-400" />,
      label: "Verified"
    },
    trusted: {
      bg: "bg-cyan-500/10",
      border: "border-cyan-500/20",
      text: "text-cyan-400",
      icon: <Star className="h-3 w-3 text-cyan-400 fill-cyan-400/20" />,
      label: "Trusted"
    },
    pending: {
      bg: "bg-amber-500/10",
      border: "border-amber-500/20",
      text: "text-amber-400",
      icon: <Clock className="h-3 w-3 text-amber-400" />,
      label: "Pending"
    },
    rejected: {
      bg: "bg-red-500/10",
      border: "border-red-500/20",
      text: "text-red-400",
      icon: <XCircle className="h-3 w-3 text-red-400" />,
      label: "Rejected"
    },
    unverified: {
      bg: "bg-slate-500/10",
      border: "border-slate-500/20",
      text: "text-slate-400",
      icon: <AlertTriangle className="h-3 w-3 text-slate-400" />,
      label: "Unverified"
    }
  };

  const config = configs[status] || configs.unverified;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-mono uppercase tracking-wider font-semibold ${config.bg} ${config.border} ${config.text} ${className}`}
    >
      {config.icon}
      <span>{config.label}</span>
    </span>
  );
};
