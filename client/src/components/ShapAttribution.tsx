import React from "react";
import { ShapDriver } from "../types";

interface ShapAttributionProps {
  drivers: ShapDriver[];
  title?: string;
}

export const ShapAttribution: React.FC<ShapAttributionProps> = ({
  drivers,
  title = "Top drivers — SHAP-style attribution",
}) => {
  if (drivers.length === 0) return null;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-900 mb-4">{title}</h3>
      <div className="space-y-3">
        {drivers.map((d) => (
          <div key={d.feature}>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-medium text-slate-700">{d.feature}</span>
              <span className="font-semibold text-slate-900 tabular-nums">{d.score}/100</span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-brand-700 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, d.score))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
