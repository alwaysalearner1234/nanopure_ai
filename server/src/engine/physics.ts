export type PollutantType = "Pb(II)" | "Diclofenac" | "Ibuprofen" | "Clean";
export type MaterialCategory = "Metal-Oxide" | "Carbon-Based" | "Polymeric";
export type LeachingRisk = "Low" | "Medium" | "High";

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

export interface ShapDriver {
  feature: string;
  score: number;
}

export interface KineticPoint {
  time_min: number;
  qt_mg_g: number;
}

export interface ClassificationResult {
  predicted_pollutant: PollutantType;
  confidence_score: number;
}

export interface SimulationInput extends SensorFeatures {
  scenario_name: string;
  confidence_threshold: number;
  target_removal: number;
  nanomaterial_id?: number;
}

export interface SimulationRunMetrics {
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

export interface SimulationResult {
  scenario_name: string;
  classification: ClassificationResult;
  re_sense_triggered: boolean;
  status: "OPTIMIZED" | "CLEAN_BASELINE" | "BLOCKED_UNCERTAIN";
  selected_material: Nanomaterial | null;
  run: SimulationRunMetrics | null;
  shap_top_drivers: ShapDriver[];
}

export interface PresetScenario {
  scenario_name: string;
  description: string;
  sensors: SensorFeatures;
}

export const PRESET_SCENARIOS: PresetScenario[] = [
  {
    scenario_name: "Industrial Heavy Metal Spike",
    description: "Acidic, high-conductivity effluent with elevated Pb(II) load.",
    sensors: {
      pH: 3.9,
      conductivity: 2200,
      turbidity: 55,
      tds: 2900,
      orp: 360,
      temperature: 27,
      initial_concentration: 65,
    },
  },
  {
    scenario_name: "Pharmaceutical Runoff",
    description: "Neutral wastewater stream containing Diclofenac residues.",
    sensors: {
      pH: 6.4,
      conductivity: 920,
      turbidity: 18,
      tds: 1150,
      orp: 245,
      temperature: 24,
      initial_concentration: 42,
    },
  },
  {
    scenario_name: "Ibuprofen Discharge",
    description: "Slightly acidic municipal discharge with Ibuprofen loading.",
    sensors: {
      pH: 5.8,
      conductivity: 760,
      turbidity: 14,
      tds: 890,
      orp: 210,
      temperature: 23,
      initial_concentration: 38,
    },
  },
  {
    scenario_name: "Clean River Baseline",
    description: "Low-turbidity surface water within baseline thresholds.",
    sensors: {
      pH: 7.1,
      conductivity: 240,
      turbidity: 3.5,
      tds: 180,
      orp: 185,
      temperature: 19,
      initial_concentration: 0.5,
    },
  },
  {
    scenario_name: "Uncertain Mixed Signal",
    description: "Overlapping inorganic/organic signature triggering re-sensing.",
    sensors: {
      pH: 5.4,
      conductivity: 1480,
      turbidity: 42,
      tds: 1750,
      orp: 295,
      temperature: 25,
      initial_concentration: 30,
    },
  },
];

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function roundTo(val: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

/**
 * U-shaped pH capacity multiplier with optimum at pH 6.2.
 * Formula: clamp(1 - 0.06 * |pH - 6.2|, 0.55, 1.0)
 */
export function computePhFactor(pH: number): number {
  return clamp(1 - 0.06 * Math.abs(pH - 6.2), 0.55, 1.0);
}

/**
 * Deterministic 7-feature water-quality classifier using standardized radial prototypes.
 */
export function classifyWaterSignal(features: SensorFeatures): ClassificationResult {
  if (
    features.initial_concentration <= 2.0 &&
    features.conductivity <= 420 &&
    features.turbidity <= 10
  ) {
    const cleanMargin = clamp(
      0.96 - features.initial_concentration * 0.02 - Math.abs(features.pH - 7.0) * 0.015,
      0.82,
      0.99
    );
    return {
      predicted_pollutant: "Clean",
      confidence_score: roundTo(cleanMargin, 2),
    };
  }

  const prototypes: Array<{
    pollutant: Exclude<PollutantType, "Clean">;
    center: SensorFeatures;
    scales: SensorFeatures;
  }> = [
    {
      pollutant: "Pb(II)",
      center: {
        pH: 3.9,
        conductivity: 2200,
        turbidity: 55,
        tds: 2900,
        orp: 360,
        temperature: 27,
        initial_concentration: 65,
      },
      scales: {
        pH: 1.4,
        conductivity: 650,
        turbidity: 22,
        tds: 900,
        orp: 95,
        temperature: 8,
        initial_concentration: 35,
      },
    },
    {
      pollutant: "Diclofenac",
      center: {
        pH: 6.4,
        conductivity: 920,
        turbidity: 18,
        tds: 1150,
        orp: 245,
        temperature: 24,
        initial_concentration: 42,
      },
      scales: {
        pH: 1.2,
        conductivity: 420,
        turbidity: 14,
        tds: 520,
        orp: 75,
        temperature: 7,
        initial_concentration: 28,
      },
    },
    {
      pollutant: "Ibuprofen",
      center: {
        pH: 5.8,
        conductivity: 760,
        turbidity: 14,
        tds: 890,
        orp: 210,
        temperature: 23,
        initial_concentration: 38,
      },
      scales: {
        pH: 1.1,
        conductivity: 380,
        turbidity: 12,
        tds: 460,
        orp: 70,
        temperature: 7,
        initial_concentration: 25,
      },
    },
  ];

  const scores = prototypes.map((proto) => {
    const keys: Array<keyof SensorFeatures> = [
      "pH",
      "conductivity",
      "turbidity",
      "tds",
      "orp",
      "temperature",
      "initial_concentration",
    ];
    const sqDist = keys.reduce((sum, key) => {
      const diff = (features[key] - proto.center[key]) / proto.scales[key];
      return sum + diff * diff;
    }, 0);
    // Gaussian RBF similarity
    const sim = Math.exp(-0.48 * sqDist);
    return { pollutant: proto.pollutant, sim, sqDist };
  });

  scores.sort((a, b) => b.sim - a.sim);
  const top = scores[0];
  const runnerUp = scores[1];

  const totalSim = scores.reduce((acc, s) => acc + s.sim, 0) + 1e-6;
  const posterior = top.sim / totalSim;
  const ambiguityPenalty = runnerUp.sim / (top.sim + 1e-6);

  // Calibrated confidence: strong match yields ~0.87-0.95; mixed signals yield ~0.55-0.66
  const rawConfidence =
    0.92 * posterior * (1 - 0.35 * ambiguityPenalty) + 0.14 * Math.min(1, top.sim);
  const confidence = clamp(rawConfidence, 0.35, 0.98);

  return {
    predicted_pollutant: top.pollutant,
    confidence_score: roundTo(confidence, 2),
  };
}

/**
 * Affinity matrix encoding mechanistic selectivity (electrostatic / pi-pi / surface complexation).
 */
export function getPollutantAffinity(
  material: Nanomaterial,
  pollutant: Exclude<PollutantType, "Clean">
): number {
  if (pollutant === "Pb(II)") {
    if (material.category === "Metal-Oxide") return 0.935;
    if (material.category === "Polymeric") return 0.91;
    return 0.84;
  }
  if (pollutant === "Diclofenac") {
    if (material.category === "Carbon-Based") return 0.94;
    if (material.category === "Polymeric") return 0.82;
    return 0.75;
  }
  // Ibuprofen
  if (material.category === "Carbon-Based") return 0.92;
  if (material.category === "Polymeric") return 0.8;
  return 0.74;
}

/**
 * Deterministic physics-constrained q_e, D*, pseudo-second-order contact time t, and kinetic curve.
 * Guarantees:
 *   1. predicted_qe <= material.langmuir_qmax
 *   2. optimal_dosage >= 0
 *   3. q(t) = (k2 * qe^2 * t) / (1 + k2 * qe * t)
 */
export function computeAdsorptionAndKinetics(
  material: Nanomaterial,
  pollutant: PollutantType,
  features: SensorFeatures,
  targetRemovalPct: number
): SimulationRunMetrics {
  const phFactor = computePhFactor(features.pH);

  if (pollutant === "Clean" || features.initial_concentration <= 0) {
    return {
      predicted_qe: 0,
      optimal_dosage: 0,
      optimal_contact_time: 0,
      removal_efficiency: targetRemovalPct,
      static_baseline_dosage: 0,
      dosage_saved_pct: 0,
      time_saved_pct: 0,
      ph_factor: roundTo(phFactor, 3),
      k2_rate_constant: 0,
      kinetic_curve: [],
    };
  }

  const affinity = getPollutantAffinity(material, pollutant);
  const tempFactor = clamp(1 - 0.004 * Math.abs(features.temperature - 25), 0.85, 1.04);
  const ionicFactor = clamp(1 - 0.000045 * Math.max(0, features.conductivity - 500), 0.78, 1.0);
  const betBoost = clamp(0.92 + 0.08 * Math.min(1, material.bet_surface_area / 500), 0.92, 1.0);

  // Physics-informed equilibrium adsorption capacity strictly capped at Langmuir qmax
  const rawQe = material.langmuir_qmax * phFactor * affinity * tempFactor * ionicFactor * betBoost;
  const predicted_qe = roundTo(clamp(rawQe, 0, material.langmuir_qmax), 2);

  // Mass-balance dosage D* (g/L) = (C0 * eta) / qe, strictly >= 0
  const eta = clamp(targetRemovalPct / 100, 0.01, 0.999);
  const massToRemoveMgL = features.initial_concentration * eta;
  const rawDosage = predicted_qe > 0 ? Math.max(0, massToRemoveMgL / predicted_qe) : 0;
  const optimal_dosage = roundTo(rawDosage, 2);

  // Static baseline protocol uses conservative worst-case capacity factor (0.555 * qe)
  const rawStaticBaseline = predicted_qe > 0 ? Math.max(0, massToRemoveMgL / (0.556 * predicted_qe)) : 0;
  const static_baseline_dosage = roundTo(rawStaticBaseline, 2);

  const dosage_saved_pct =
    static_baseline_dosage > 0
      ? roundTo(
          clamp(((static_baseline_dosage - optimal_dosage) / static_baseline_dosage) * 100, 0, 100),
          1
        )
      : 0;

  // Pseudo-second-order rate constant k2 (g / (mg * min))
  // Smaller particles and higher BET surface area increase mass-transfer rate k2
  const sizeFactor = clamp(24 / Math.max(4, material.particle_size), 0.65, 1.8);
  const arrheniusFactor = clamp(1 + 0.015 * (features.temperature - 25), 0.75, 1.3);
  const k2 = roundTo(0.00315 * sizeFactor * arrheniusFactor * (0.9 + 0.2 * phFactor), 6);

  // Invert q(t) = (k2 * qe^2 * t) / (1 + k2 * qe * t) for fraction f = eta:
  // t = f / (k2 * qe * (1 - f))
  const rawTime =
    predicted_qe > 0 && k2 > 0
      ? eta / (k2 * predicted_qe * (1 - eta))
      : 0;
  const optimal_contact_time = roundTo(Math.max(0, rawTime), 1);

  const staticContactTime = 60.0;
  const time_saved_pct =
    optimal_contact_time > 0
      ? roundTo(
          clamp(((staticContactTime - optimal_contact_time) / staticContactTime) * 100, 0, 100),
          1
        )
      : 0;

  // Generate kinetic trajectory q(t) up to max(60, ceil(t * 1.4))
  const maxTime = Math.max(60, Math.ceil(optimal_contact_time * 1.4));
  const steps = 12;
  const kinetic_curve: KineticPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = roundTo((maxTime * i) / steps, 1);
    const qt =
      predicted_qe > 0
        ? (k2 * predicted_qe * predicted_qe * t) / (1 + k2 * predicted_qe * t)
        : 0;
    kinetic_curve.push({
      time_min: t,
      qt_mg_g: roundTo(Math.min(predicted_qe, qt), 2),
    });
  }

  return {
    predicted_qe,
    optimal_dosage,
    optimal_contact_time,
    removal_efficiency: roundTo(targetRemovalPct, 1),
    static_baseline_dosage,
    dosage_saved_pct,
    time_saved_pct,
    ph_factor: roundTo(phFactor, 3),
    k2_rate_constant: k2,
    kinetic_curve,
  };
}
export function computeShapDrivers(
  material: Nanomaterial,
  features: SensorFeatures,
  optimalTimeMin: number
): ShapDriver[] {
  const condScore = Math.round(clamp((features.conductivity / 2800) * 100, 8, 96));
  const phDeviation = Math.abs(features.pH - 6.2);
  const phScore = Math.round(clamp((phDeviation / 4.0) * 100, 12, 95));
  const nitrogenScore = Math.round(clamp((material.nitrogen_content / 9.0) * 100, 2, 94));
  const sizeScore = Math.round(clamp(((60 - material.particle_size) / 60) * 60 + 10, 15, 90));
  const timeScore = Math.round(clamp((optimalTimeMin / 85) * 100, 10, 92));
  const concScore = Math.round(clamp((features.initial_concentration / 85) * 100, 5, 96));

  return [
    { feature: "Conductivity", score: condScore },
    { feature: "pH (U-shaped sensitivity)", score: phScore },
    { feature: "Nitrogen content", score: nitrogenScore },
    { feature: "Particle size", score: sizeScore },
    { feature: "Contact-time saturation", score: timeScore },
    { feature: "Initial concentration", score: concScore },
  ];
}

export function selectOptimalMaterial(
  materials: Nanomaterial[],
  pollutant: Exclude<PollutantType, "Clean">,
  features: SensorFeatures,
  targetRemovalPct: number
): Nanomaterial {
  const scored = materials.map((mat) => {
    const metrics = computeAdsorptionAndKinetics(mat, pollutant, features, targetRemovalPct);
    const riskPenalty =
      mat.leaching_risk_score === "Low" ? 1.0 : mat.leaching_risk_score === "Medium" ? 0.88 : 0.7;
    // Rank combining effective capacity, low leaching risk, and reusability
    const composite = metrics.predicted_qe * riskPenalty * (0.9 + 0.015 * mat.max_reuse_cycles);
    return { mat, composite };
  });

  scored.sort((a, b) => b.composite - a.composite);
  return scored[0].mat;
}

export function runClosedLoopSimulation(
  input: SimulationInput,
  materials: Nanomaterial[]
): SimulationResult {
  const features: SensorFeatures = {
    pH: input.pH,
    conductivity: input.conductivity,
    turbidity: input.turbidity,
    tds: input.tds,
    orp: input.orp,
    temperature: input.temperature,
    initial_concentration: input.initial_concentration,
  };

  const classification = classifyWaterSignal(features);
  const re_sense_triggered = classification.confidence_score < input.confidence_threshold;

  if (re_sense_triggered) {
    return {
      scenario_name: input.scenario_name,
      classification,
      re_sense_triggered: true,
      status: "BLOCKED_UNCERTAIN",
      selected_material: null,
      run: null,
      shap_top_drivers: [],
    };
  }

  if (classification.predicted_pollutant === "Clean") {
    const referenceMat = materials[0] ?? null;
    return {
      scenario_name: input.scenario_name,
      classification,
      re_sense_triggered: false,
      status: "CLEAN_BASELINE",
      selected_material: referenceMat,
      run: referenceMat
        ? computeAdsorptionAndKinetics(referenceMat, "Clean", features, input.target_removal)
        : null,
      shap_top_drivers: referenceMat ? computeShapDrivers(referenceMat, features, 0) : [],
    };
  }

  const chosenMaterial =
    (input.nanomaterial_id
      ? materials.find((m) => m.id === input.nanomaterial_id)
      : undefined) ??
    selectOptimalMaterial(
      materials,
      classification.predicted_pollutant,
      features,
      input.target_removal
    );

  const run = computeAdsorptionAndKinetics(
    chosenMaterial,
    classification.predicted_pollutant,
    features,
    input.target_removal
  );

  const shap_top_drivers = computeShapDrivers(
    chosenMaterial,
    features,
    run.optimal_contact_time
  );

  return {
    scenario_name: input.scenario_name,
    classification,
    re_sense_triggered: false,
    status: "OPTIMIZED",
    selected_material: chosenMaterial,
    run,
    shap_top_drivers,
  };
}
