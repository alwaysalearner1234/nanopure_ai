import React, { useEffect, useState } from "react";
import { Info } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fetchNanomaterials } from "../api/client";
import { Nanomaterial, ScreeningPollutant } from "../types";
import { RiskBadge } from "./StatusBadge";

export const MaterialLab: React.FC = () => {
  const [pollutant, setPollutant] = useState<ScreeningPollutant>("Pb(II)");
  const [pH, setPh] = useState<number>(6.2);
  const [concentration, setConcentration] = useState<number>(65);
  const [temperature, setTemperature] = useState<number>(25);

  const [phFactor, setPhFactor] = useState<number>(1.0);
  const [materials, setMaterials] = useState<Nanomaterial[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchNanomaterials({
          pollutant,
          pH,
          temperature,
          initial_concentration: Math.max(0, concentration),
          target_removal: 95,
        });
        if (!active) return;
        setMaterials(data.nanomaterials);
        setPhFactor(data.screening_context.ph_factor);
        if (
          data.nanomaterials.length > 0 &&
          (selectedId === null || !data.nanomaterials.some((m) => m.id === selectedId))
        ) {
          setSelectedId(data.nanomaterials[0].id);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to screen nanomaterials.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [pollutant, pH, concentration, temperature]);

  const selectedMaterial =
    materials.find((m) => m.id === selectedId) ?? materials[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Compact Intro */}
      <div className="bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Material Lab — Nanomaterial Screening &amp; Safety
          </h2>
          <p className="text-sm text-slate-500">
            Physics-constrained Langmuir capacity ranking, U-shaped pH sensitivity, and cycle-life
            safety.
          </p>
        </div>
        <span className="text-xs font-medium text-brand-700 bg-emerald-50 border border-emerald-200 rounded-full px-3 py-1 self-start sm:self-auto">
          {materials.length} materials catalogued
        </span>
      </div>

      {/* Screening Controls + pH What-If Slider */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Target Pollutant
          </label>
          <select
            value={pollutant}
            onChange={(e) => setPollutant(e.target.value as ScreeningPollutant)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="Pb(II)">Pb(II) — Heavy Metal</option>
            <option value="Diclofenac">Diclofenac — Pharmaceutical</option>
            <option value="Ibuprofen">Ibuprofen — Pharmaceutical</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Initial Concentration C₀ (mg/L)
          </label>
          <input
            type="number"
            min={1}
            max={1000}
            step={1}
            value={concentration}
            onChange={(e) => setConcentration(Math.max(0, Number(e.target.value)))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Temperature (°C)
          </label>
          <input
            type="number"
            min={0}
            max={80}
            step={1}
            value={temperature}
            onChange={(e) => setTemperature(Math.min(80, Math.max(0, Number(e.target.value))))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
            <span>pH What-If Explorer (2.0–11.0)</span>
            <span className="font-mono font-semibold text-brand-700">
              pH {pH.toFixed(1)} · {(phFactor * 100).toFixed(0)}% cap
            </span>
          </div>
          <input
            type="range"
            min={2.0}
            max={11.0}
            step={0.1}
            value={pH}
            onChange={(e) => setPh(Number(e.target.value))}
            className="w-full accent-teal-700 cursor-pointer mt-1"
          />
          <div className="text-[11px] text-slate-400 mt-1">
            Optimum pH 6.2 · factor = clamp(1 − 0.06·|pH − 6.2|, 0.55, 1.0)
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Ranked Comparison Table */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Ranked Nanomaterial Comparison (Click a row to inspect kinetics)
          </h3>
          {loading && <span className="text-xs text-slate-400">Updating...</span>}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-3 font-semibold">Rank</th>
                <th className="py-2.5 pr-4 font-semibold">Nanomaterial</th>
                <th className="py-2.5 pr-4 font-semibold">Category</th>
                <th className="py-2.5 pr-4 font-semibold">Predicted q_e</th>
                <th className="py-2.5 pr-4 font-semibold">q_max Ceiling</th>
                <th className="py-2.5 pr-4 font-semibold">Est. D*</th>
                <th className="py-2.5 pr-4 font-semibold">BET (m²/g)</th>
                <th className="py-2.5 pr-4 font-semibold">Size (nm)</th>
                <th className="py-2.5 pr-4 font-semibold">N (%) / N:C</th>
                <th className="py-2.5 font-semibold">Leaching</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {materials.map((m, idx) => {
                const isSelected = selectedMaterial?.id === m.id;
                return (
                  <tr
                    key={m.id}
                    onClick={() => setSelectedId(m.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? "bg-emerald-50/70" : "hover:bg-slate-50"
                    }`}
                  >
                    <td className="py-3 pr-3 font-semibold text-slate-500">#{idx + 1}</td>
                    <td className="py-3 pr-4 font-semibold text-slate-900">{m.name}</td>
                    <td className="py-3 pr-4 text-slate-600">{m.category}</td>
                    <td className="py-3 pr-4 font-bold text-brand-700 tabular-nums">
                      {m.screening ? `${m.screening.predicted_qe.toFixed(2)} mg/g` : "—"}
                    </td>
                    <td className="py-3 pr-4 text-slate-600 tabular-nums">{m.langmuir_qmax} mg/g</td>
                    <td className="py-3 pr-4 font-medium text-slate-900 tabular-nums">
                      {m.screening ? `${m.screening.optimal_dosage.toFixed(2)} g/L` : "—"}
                    </td>
                    <td className="py-3 pr-4 text-slate-700 tabular-nums">{m.bet_surface_area}</td>
                    <td className="py-3 pr-4 text-slate-700 tabular-nums">{m.particle_size}</td>
                    <td className="py-3 pr-4 text-slate-700 tabular-nums">
                      {m.nitrogen_content}% / {m.nc_ratio}
                    </td>
                    <td className="py-3">
                      <RiskBadge risk={m.leaching_risk_score} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2 Clean Charts */}
      {selectedMaterial?.screening && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-semibold text-slate-900">
                Pseudo-Second-Order Kinetics — {selectedMaterial.name}
              </h3>
              <span className="text-xs font-mono text-slate-500">
                t* = {selectedMaterial.screening.optimal_contact_time} min
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              q(t) = (k₂ · q_e² · t) / (1 + k₂ · q_e · t), k₂ ={" "}
              {selectedMaterial.screening.k2_rate_constant} g/(mg·min)
            </p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={selectedMaterial.screening.kinetic_curve}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="time_min"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    label={{ value: "Contact time (min)", position: "insideBottom", offset: -2, fontSize: 11 }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    label={{ value: "q(t) mg/g", angle: -90, position: "insideLeft", fontSize: 11 }}
                  />
                  <Tooltip
                    formatter={(val: number) => [`${val.toFixed(2)} mg/g`, "Uptake q(t)"]}
                    labelFormatter={(lbl) => `t = ${lbl} min`}
                  />
                  <ReferenceLine
                    y={selectedMaterial.screening.predicted_qe}
                    stroke="#0f766e"
                    strokeDasharray="4 4"
                    label={{ value: "q_e", position: "right", fontSize: 11, fill: "#0f766e" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="qt_mg_g"
                    stroke="#0e6f57"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: "#0e6f57" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-900 mb-1">
              SHAP-Style Material Driver Attribution
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Relative influence of structural and solution descriptors (0–100 scale)
            </p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={selectedMaterial.shap_top_drivers ?? []}
                  layout="vertical"
                  margin={{ top: 4, right: 24, left: 20, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: "#64748b" }} />
                  <YAxis
                    type="category"
                    dataKey="feature"
                    width={140}
                    tick={{ fontSize: 11, fill: "#334155" }}
                  />
                  <Tooltip formatter={(val: number) => [`${val}/100`, "Driver Score"]} />
                  <Bar dataKey="score" fill="#0e6f57" radius={[0, 4, 4, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Decluttered Reuse Cycles & Leaching Risk Grid */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Regeneration &amp; Leaching Risk Over Reuse Cycles
          </h3>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-600 bg-slate-100 border border-slate-200 rounded-lg px-3 py-1.5">
            <Info className="w-3.5 h-3.5 text-brand-700 shrink-0" />
            <span>
              Retention tapers 100% (Cycle 1) → ~88% (Mid-life) → ~74% (Final); retire at rated max
              cycles.
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {materials.map((m) => {
            const eolCapacity = Math.round(m.langmuir_qmax * 0.74);
            return (
              <div
                key={m.id}
                className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{m.name}</h4>
                    <span className="text-xs text-slate-500">{m.category}</span>
                  </div>
                  <RiskBadge risk={m.leaching_risk_score} />
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-slate-50 border border-slate-100 py-2 px-1">
                    <div className="text-[11px] text-slate-500">Max Cycles</div>
                    <div className="text-sm font-bold text-slate-900">{m.max_reuse_cycles}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-100 py-2 px-1">
                    <div className="text-[11px] text-slate-500">q_max</div>
                    <div className="text-sm font-bold text-slate-900">{m.langmuir_qmax}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-100 py-2 px-1">
                    <div className="text-[11px] text-slate-500">End-of-Life</div>
                    <div className="text-sm font-bold text-brand-700">{eolCapacity} mg/g</div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                    <span>Cycle 1: 100%</span>
                    <span>Mid: 88%</span>
                    <span>Final: 74%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden flex">
                    <div className="h-full bg-brand-700 w-[34%]" />
                    <div className="h-full bg-teal-500 w-[33%]" />
                    <div className="h-full bg-teal-300 w-[33%]" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
