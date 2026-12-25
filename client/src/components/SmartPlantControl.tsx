import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Play,
  SlidersHorizontal,
} from "lucide-react";
import {
  fetchEvents,
  fetchNanomaterials,
  fetchPresets,
  fetchRuns,
  runPrediction,
} from "../api/client";
import {
  Nanomaterial,
  PredictResponse,
  PresetScenario,
  RemediationRunRow,
  SensorEventRow,
  SensorFeatures,
} from "../types";
import { ShapAttribution } from "./ShapAttribution";
import { GateBadge } from "./StatusBadge";

const DEFAULT_SENSORS: SensorFeatures = {
  pH: 3.9,
  conductivity: 2200,
  turbidity: 55,
  tds: 2900,
  orp: 360,
  temperature: 27,
  initial_concentration: 65,
};

const SENSOR_FIELDS: Array<{
  key: keyof SensorFeatures;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
}> = [
  { key: "pH", label: "pH", unit: "0–14", min: 0, max: 14, step: 0.1 },
  { key: "conductivity", label: "Conductivity", unit: "µS/cm", min: 0, max: 50000, step: 10 },
  { key: "turbidity", label: "Turbidity", unit: "NTU", min: 0, max: 2000, step: 0.5 },
  { key: "tds", label: "TDS", unit: "mg/L", min: 0, max: 50000, step: 10 },
  { key: "orp", label: "ORP", unit: "mV", min: -1000, max: 1000, step: 5 },
  { key: "temperature", label: "Temperature", unit: "°C", min: 0, max: 100, step: 0.5 },
  {
    key: "initial_concentration",
    label: "Initial concentration",
    unit: "mg/L",
    min: 0,
    max: 5000,
    step: 0.5,
  },
];

export const SmartPlantControl: React.FC = () => {
  const [presets, setPresets] = useState<PresetScenario[]>([]);
  const [materials, setMaterials] = useState<Nanomaterial[]>([]);
  const [events, setEvents] = useState<SensorEventRow[]>([]);
  const [runs, setRuns] = useState<RemediationRunRow[]>([]);

  const [activeScenario, setActiveScenario] = useState<string>("Industrial Heavy Metal Spike");
  const [sensors, setSensors] = useState<SensorFeatures>(DEFAULT_SENSORS);
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(0.75);
  const [targetRemoval, setTargetRemoval] = useState<number>(95);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>("auto");

  const [showOverrides, setShowOverrides] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [result, setResult] = useState<PredictResponse | null>(null);

  const loadLogs = async () => {
    const [evRes, runRes] = await Promise.all([fetchEvents(), fetchRuns()]);
    setEvents(evRes.events);
    setRuns(runRes.runs);
  };

  useEffect(() => {
    (async () => {
      try {
        const [presetRes, matRes] = await Promise.all([
          fetchPresets(),
          fetchNanomaterials({
            pollutant: "Pb(II)",
            pH: 3.9,
            temperature: 27,
            initial_concentration: 65,
          }),
        ]);
        setPresets(presetRes.presets);
        setMaterials(matRes.nanomaterials);
        await loadLogs();
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Failed to initialize plant console.");
      }
    })();
  }, []);

  const validateInputs = (): boolean => {
    const errs: Record<string, string[]> = {};
    if (Number.isNaN(sensors.pH) || sensors.pH < 0 || sensors.pH > 14) {
      errs.pH = ["pH must be between 0 and 14."];
    }
    if (Number.isNaN(sensors.conductivity) || sensors.conductivity < 0) {
      errs.conductivity = ["Must be >= 0."];
    }
    if (Number.isNaN(sensors.turbidity) || sensors.turbidity < 0) {
      errs.turbidity = ["Must be >= 0."];
    }
    if (Number.isNaN(sensors.tds) || sensors.tds < 0) {
      errs.tds = ["Must be >= 0."];
    }
    if (Number.isNaN(sensors.temperature) || sensors.temperature < 0 || sensors.temperature > 100) {
      errs.temperature = ["Must be 0–100 °C."];
    }
    if (Number.isNaN(sensors.initial_concentration) || sensors.initial_concentration < 0) {
      errs.initial_concentration = ["Must be >= 0."];
    }
    if (targetRemoval < 1 || targetRemoval > 99.9) {
      errs.target_removal = ["Must be 1–99.9%."];
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const executeSimulation = async (
    scenarioName: string,
    sensorPayload: SensorFeatures,
    matIdOverride?: string
  ) => {
    setErrorMsg(null);
    setFieldErrors({});
    setLoading(true);
    try {
      const matId =
        (matIdOverride ?? selectedMaterialId) !== "auto"
          ? Number(matIdOverride ?? selectedMaterialId)
          : undefined;

      const sim = await runPrediction({
        scenario_name: scenarioName,
        ...sensorPayload,
        confidence_threshold: confidenceThreshold,
        target_removal: targetRemoval,
        nanomaterial_id: matId,
      });
      setResult(sim);
      await loadLogs();
    } catch (err) {
      const typedErr = err as Error & { details?: Record<string, string[]> };
      setErrorMsg(typedErr.message || "Simulation failed.");
      if (typedErr.details) setFieldErrors(typedErr.details);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPreset = (preset: PresetScenario) => {
    setActiveScenario(preset.scenario_name);
    setSensors(preset.sensors);
    setFieldErrors({});
    void executeSimulation(preset.scenario_name, preset.sensors);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateInputs()) {
      setShowOverrides(true);
      return;
    }
    void executeSimulation(activeScenario, sensors);
  };

  const runByEventId = new Map(runs.map((r) => [r.event_id, r]));

  return (
    <div className="space-y-6">
      {/* Compact Intro */}
      <div className="bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Smart Plant Control — Closed-Loop Dosing
          </h2>
          <p className="text-sm text-slate-500">
            Real-time 7-feature sensing gates adaptive dosing whenever classifier confidence clears{" "}
            <span className="font-mono font-semibold text-slate-700">τ_conf</span>.
          </p>
        </div>
      </div>

      {/* Preset Scenarios + Controls */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-5"
      >
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
            Preset Simulation Scenarios
          </div>
          <div className="flex flex-wrap gap-2">
            {presets.map((preset) => {
              const isActive = activeScenario === preset.scenario_name;
              return (
                <button
                  key={preset.scenario_name}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
                    isActive
                      ? "bg-brand-700 text-white border-brand-700 shadow-sm"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {preset.scenario_name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Key Control Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
              <span>Confidence threshold (τ_conf)</span>
              <span className="font-mono font-semibold text-brand-700">
                {confidenceThreshold.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={0.95}
              step={0.01}
              value={confidenceThreshold}
              onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
              className="w-full accent-teal-700 cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Target removal η_target (%)
            </label>
            <input
              type="number"
              min={1}
              max={99.9}
              step={0.5}
              value={targetRemoval}
              onChange={(e) => setTargetRemoval(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            {fieldErrors.target_removal && (
              <p className="text-xs text-rose-600 mt-1">{fieldErrors.target_removal[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Nanomaterial selection
            </label>
            <select
              value={selectedMaterialId}
              onChange={(e) => setSelectedMaterialId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="auto">Auto-select optimal material</option>
              {materials.map((m) => (
                <option key={m.id} value={String(m.id)}>
                  {m.name} (qmax {m.langmuir_qmax} mg/g)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Collapsible 7-feature sensor override panel */}
        <div className="border border-slate-200 rounded-lg bg-slate-50/70">
          <button
            type="button"
            onClick={() => setShowOverrides((v) => !v)}
            className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-700 hover:bg-slate-100/70 rounded-lg transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-brand-700" />
              Sensor Inputs — 7 Physicochemical Features (pH {sensors.pH}, Cond{" "}
              {sensors.conductivity} µS/cm, C₀ {sensors.initial_concentration} mg/L)
            </span>
            {showOverrides ? (
              <ChevronUp className="w-4 h-4 text-slate-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-500" />
            )}
          </button>

          {showOverrides && (
            <div className="px-4 pb-4 pt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 border-t border-slate-200">
              {SENSOR_FIELDS.map((f) => (
                <div key={f.key}>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {f.label}{" "}
                    <span className="text-slate-400 font-normal">({f.unit})</span>
                  </label>
                  <input
                    type="number"
                    step={f.step}
                    value={sensors[f.key]}
                    onChange={(e) => {
                      setActiveScenario("Custom Sensor Reading");
                      setSensors((prev) => ({
                        ...prev,
                        [f.key]: e.target.value === "" ? NaN : Number(e.target.value),
                      }));
                    }}
                    className={`w-full rounded-lg border px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 ${
                      fieldErrors[f.key] ? "border-rose-400" : "border-slate-300"
                    }`}
                  />
                  {fieldErrors[f.key] && (
                    <p className="text-xs text-rose-600 mt-1">{fieldErrors[f.key][0]}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-brand-700 hover:bg-brand-800 disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <Play className="w-4 h-4" />
            {loading ? "Running Optimization..." : "Run Sensing & Dose Optimization"}
          </button>

          <span className="text-xs text-slate-500">
            Gate rule: dosing halts automatically if confidence &lt; τ_conf ({confidenceThreshold.toFixed(2)}).
          </span>
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {errorMsg}
          </div>
        )}
      </form>

      {/* Confidence Gate / Simulation Result */}
      {result?.re_sense_triggered && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 p-5 shadow-sm flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-amber-900">
              Uncertain Signal — Re-Sensing Required
            </h3>
            <p className="text-sm text-amber-800 mt-1">
              Classifier confidence ({result.classification.confidence_score.toFixed(2)}) is below{" "}
              <span className="font-mono font-semibold">
                τ_conf ({confidenceThreshold.toFixed(2)})
              </span>
              . Automated dosing is blocked to prevent false-positive release, and no remediation
              run was created.
            </p>
          </div>
        </div>
      )}

      {result && !result.re_sense_triggered && result.status === "CLEAN_BASELINE" && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-emerald-900">
              Clean River Baseline — No Dosing Required
            </h3>
            <p className="text-sm text-emerald-800 mt-1">
              Predicted state: <strong>Clean</strong> (confidence{" "}
              {result.classification.confidence_score.toFixed(2)}). Optimal dosage{" "}
              <strong>D* = 0.00 g/L</strong>.
            </p>
          </div>
        </div>
      )}

      {result && !result.re_sense_triggered && result.status === "OPTIMIZED" && result.run && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 2x3 KPI Grid */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Closed-Loop Simulation Result
              </h3>
              <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Gate Cleared
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="text-xs text-slate-500">Pollutant &amp; Confidence</div>
                <div className="text-lg font-bold text-slate-900 mt-1">
                  {result.classification.predicted_pollutant}
                </div>
                <div className="text-xs font-medium text-brand-700 mt-0.5">
                  Confidence {result.classification.confidence_score.toFixed(2)}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="text-xs text-slate-500">Selected Material</div>
                <div className="text-sm font-bold text-slate-900 mt-1 leading-snug">
                  {result.selected_material?.name}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Leaching: {result.selected_material?.leaching_risk_score}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="text-xs text-slate-500">Predicted Capacity (q_e)</div>
                <div className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
                  {result.run.predicted_qe.toFixed(2)} mg/g
                </div>
                <div className="text-xs text-emerald-700 font-medium mt-0.5">
                  ≤ {result.selected_material?.langmuir_qmax} mg/g q_max
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="text-xs text-slate-500">Optimal Dosage (D*)</div>
                <div className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
                  {result.run.optimal_dosage.toFixed(2)} g/L
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  vs {result.run.static_baseline_dosage.toFixed(2)} g/L static
                </div>
              </div>

              <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3.5">
                <div className="text-xs text-emerald-800">Dosage Saved</div>
                <div className="text-lg font-bold text-emerald-900 mt-1 tabular-nums">
                  {result.run.dosage_saved_pct.toFixed(1)}%
                </div>
                <div className="text-xs text-emerald-700 mt-0.5">
                  Time saved: {result.run.time_saved_pct.toFixed(1)}%
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="text-xs text-slate-500">Contact Time (t)</div>
                <div className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
                  {result.run.optimal_contact_time.toFixed(1)} min
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Target removal: {result.run.removal_efficiency}%
                </div>
              </div>
            </div>
          </div>

          {/* SHAP Drivers */}
          <ShapAttribution drivers={result.shap_top_drivers} />
        </div>
      )}

      {/* Recent Runs Log */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Recent Sensor Events &amp; Remediation Runs
          </h3>
          <span className="text-xs text-slate-500">{events.length} logged events</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">Timestamp</th>
                <th className="py-2.5 pr-4 font-semibold">Scenario</th>
                <th className="py-2.5 pr-4 font-semibold">Pollutant</th>
                <th className="py-2.5 pr-4 font-semibold">Confidence</th>
                <th className="py-2.5 pr-4 font-semibold">Gate</th>
                <th className="py-2.5 pr-4 font-semibold">Material</th>
                <th className="py-2.5 pr-4 font-semibold">D* (g/L)</th>
                <th className="py-2.5 font-semibold">Saved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.slice(0, 10).map((ev) => {
                const linkedRun = runByEventId.get(ev.id);
                return (
                  <tr key={ev.id} className="hover:bg-slate-50/80">
                    <td className="py-2.5 pr-4 text-slate-500 whitespace-nowrap font-mono text-xs">
                      {ev.timestamp.replace("T", " ").slice(0, 19)}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-slate-800">{ev.scenario_name}</td>
                    <td className="py-2.5 pr-4 text-slate-700">{ev.predicted_pollutant}</td>
                    <td className="py-2.5 pr-4 tabular-nums text-slate-700">
                      {ev.confidence_score.toFixed(2)}
                    </td>
                    <td className="py-2.5 pr-4">
                      <GateBadge blocked={ev.re_sense_triggered} />
                    </td>
                    <td className="py-2.5 pr-4 text-slate-700">
                      {linkedRun ? linkedRun.nanomaterial_name : "—"}
                    </td>
                    <td className="py-2.5 pr-4 tabular-nums text-slate-900 font-medium">
                      {linkedRun ? linkedRun.optimal_dosage.toFixed(2) : "—"}
                    </td>
                    <td className="py-2.5 tabular-nums font-semibold text-emerald-700">
                      {linkedRun ? `${linkedRun.dosage_saved_pct.toFixed(1)}%` : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
