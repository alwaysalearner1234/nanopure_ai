import React from "react";
import { FlaskConical, Activity } from "lucide-react";

export type AppMode = "material-lab" | "smart-plant";

interface HeaderProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

export const Header: React.FC<HeaderProps> = ({ mode, onModeChange }) => {
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">NanoPure AI</h1>
            <span className="text-[11px] font-medium uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
              Simulation Prototype
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-0.5">
            Closed-loop AI + nanomaterial water remediation
          </p>
        </div>

        <nav className="flex items-center gap-2.5" aria-label="Primary mode switcher">
          <button
            type="button"
            onClick={() => onModeChange("material-lab")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              mode === "material-lab"
                ? "bg-brand-700 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <FlaskConical className="w-4 h-4" />
            Material Lab
          </button>

          <button
            type="button"
            onClick={() => onModeChange("smart-plant")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              mode === "smart-plant"
                ? "bg-brand-700 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Activity className="w-4 h-4" />
            Smart Plant Control
          </button>
        </nav>
      </div>
    </header>
  );
};
