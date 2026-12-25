import React from "react";

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-200 bg-white mt-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <p>
          Simulation &amp; screening prototype (batch-data basis) — not validated for physical plant
          deployment or drinking-water certification.
        </p>
        <p className="text-slate-400 shrink-0">
          Basis: Yasir Abdullah R &amp; Barakkath Nisha U (2026) · wraseman/treatment-datasets
        </p>
      </div>
    </footer>
  );
};
