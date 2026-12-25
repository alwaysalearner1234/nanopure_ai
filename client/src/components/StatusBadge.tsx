import React from "react";
import { LeachingRisk } from "../types";

export const RiskBadge: React.FC<{ risk: LeachingRisk }> = ({ risk }) => {
  const styles: Record<LeachingRisk, string> = {
    Low: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Medium: "bg-amber-50 text-amber-700 border-amber-200",
    High: "bg-rose-50 text-rose-700 border-rose-200",
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${styles[risk]}`}
    >
      {risk.toUpperCase()}
    </span>
  );
};

export const GateBadge: React.FC<{ blocked: boolean }> = ({ blocked }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${
      blocked
        ? "bg-amber-50 text-amber-800 border-amber-200"
        : "bg-emerald-50 text-emerald-700 border-emerald-200"
    }`}
  >
    {blocked ? "Re-Sense" : "Cleared"}
  </span>
);
