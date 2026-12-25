import {
  Nanomaterial,
  PredictResponse,
  PresetScenario,
  RemediationRunRow,
  ScreeningPollutant,
  SensorEventRow,
  SensorFeatures,
} from "../types";

// In local development this stays empty and Vite proxies /api to localhost:3001.
// In production set VITE_API_BASE_URL to the separately deployed API origin.
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${url}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error || "Request failed") as Error & {
      details?: Record<string, string[]>;
    };
    err.details = data?.details;
    throw err;
  }
  return data as T;
}

export function fetchPresets(): Promise<{ presets: PresetScenario[] }> {
  return requestJson("/api/presets");
}

export function fetchNanomaterials(params: {
  pollutant: ScreeningPollutant;
  pH: number;
  temperature: number;
  initial_concentration: number;
  target_removal?: number;
}): Promise<{
  screening_context: {
    pollutant: ScreeningPollutant;
    pH: number;
    ph_factor: number;
    temperature: number;
    initial_concentration: number;
    target_removal: number;
  };
  nanomaterials: Nanomaterial[];
}> {
  const q = new URLSearchParams({
    pollutant: params.pollutant,
    pH: String(params.pH),
    temperature: String(params.temperature),
    initial_concentration: String(params.initial_concentration),
    target_removal: String(params.target_removal ?? 95),
  });
  return requestJson(`/api/nanomaterials?${q.toString()}`);
}

export function fetchEvents(): Promise<{ events: SensorEventRow[] }> {
  return requestJson("/api/events");
}

export function fetchRuns(): Promise<{ runs: RemediationRunRow[] }> {
  return requestJson("/api/runs");
}

export function runPrediction(payload: SensorFeatures & {
  scenario_name: string;
  confidence_threshold: number;
  target_removal: number;
  nanomaterial_id?: number;
}): Promise<PredictResponse> {
  return requestJson("/api/predict", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
