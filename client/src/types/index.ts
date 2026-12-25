export type PollutantType = "Pb(II)" | "Diclofenac" | "Ibuprofen" | "Clean";
export type ScreeningPollutant = Exclude<PollutantType, "Clean">;
export type MaterialCategory = "Metal-Oxide" | "Carbon-Based" | "Polymeric";
export type LeachingRisk = "Low" | "Medium" | "High";

export interface ShapDriver {
  feature: string;
  score: number;
}

export interface KineticPoint {
  time_min: number;
  qt_mg_g: number;
}

export interface ScreeningMetrics {
  predicted_qe: number;
  optimal_dosage: number;
  optimal_contact_time: number;
  removal_efficiency: number;
  static_baseline_dosage: number;
  dosage_saved_pct: number;
  time_saved_pct: number;
  ph_factor: number;
  k2_rate_constant: number;
  kinetic_curve: KineticPoint[];
}

export interface Nanomaterial {
  id: number;
  name: string;
  category: MaterialCategory;
  bet_surface_area: number;
  particle_size: number;
  nitrogen_content: number;
  nc_ratio: number;
  langmuir_qmax: number;
  leaching_risk_score: LeachingRisk;
  max_reuse_cycles: number;
  screening?: ScreeningMetrics;
  shap_top_drivers?: ShapDriver[];
}

export interface SensorFeatures {
  pH: number;
  conductivity: number;
  turbidity: number;
  tds: number;
  orp: number;
  temperature: number;
  initial_concentration: number;
}

export interface PresetScenario {
  scenario_name: string;
  description: string;
  sensors: SensorFeatures;
}

export interface PredictResponse {
  event_id: number;
  run_id: number | null;
  scenario_name: string;
  classification: {
    predicted_pollutant: PollutantType;
    confidence_score: number;
  };
  re_sense_triggered: boolean;
  status: "OPTIMIZED" | "CLEAN_BASELINE" | "BLOCKED_UNCERTAIN";
  selected_material: Nanomaterial | null;
  run: ScreeningMetrics | null;
  shap_top_drivers: ShapDriver[];
}

export interface SensorEventRow {
  id: number;
  timestamp: string;
  scenario_name: string;
  pH: number;
  conductivity: number;
  turbidity: number;
  tds: number;
  orp: number;
  temperature: number;
  initial_concentration: number;
  predicted_pollutant: PollutantType;
  confidence_score: number;
  confidence_threshold: number;
  re_sense_triggered: boolean;
}

export interface RemediationRunRow {
  id: number;
  event_id: number;
  nanomaterial_id: number;
  nanomaterial_name: string;
  nanomaterial_category: MaterialCategory;
  leaching_risk_score: LeachingRisk;
  scenario_name: string;
  timestamp: string;
  predicted_pollutant: PollutantType;
  confidence_score: number;
  predicted_qe: number;
  optimal_dosage: number;
  optimal_contact_time: number;
  removal_efficiency: number;
  static_baseline_dosage: number;
  dosage_saved_pct: number;
  time_saved_pct: number;
  shap_top_drivers: ShapDriver[];
}
