import { DbClient } from "./client.js";
import {
  LeachingRisk,
  MaterialCategory,
  Nanomaterial,
  PollutantType,
  ShapDriver,
} from "../engine/physics.js";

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

export interface RemediationRunJoined {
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

export class Repository {
  constructor(private db: DbClient) {}

  async getNanomaterials(): Promise<Nanomaterial[]> {
    return this.db.query<Nanomaterial>(
      `SELECT id, name, category, bet_surface_area, particle_size, nitrogen_content,
              nc_ratio, langmuir_qmax, leaching_risk_score, max_reuse_cycles
       FROM nanomaterials
       ORDER BY langmuir_qmax DESC`
    );
  }

  async insertNanomaterial(input: Omit<Nanomaterial, "id">): Promise<Nanomaterial> {
    const res = await this.db.execute(
      `INSERT INTO nanomaterials (
        name, category, bet_surface_area, particle_size, nitrogen_content,
        nc_ratio, langmuir_qmax, leaching_risk_score, max_reuse_cycles
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.name,
        input.category,
        input.bet_surface_area,
        input.particle_size,
        input.nitrogen_content,
        input.nc_ratio,
        input.langmuir_qmax,
        input.leaching_risk_score,
        input.max_reuse_cycles,
      ]
    );
    const id = res.lastInsertId!;
    const rows = await this.db.query<Nanomaterial>(`SELECT * FROM nanomaterials WHERE id = ?`, [id]);
    return rows[0];
  }

  async getSensorEvents(limit = 50): Promise<SensorEventRow[]> {
    const rows = await this.db.query<Record<string, unknown>>(
      `SELECT id, timestamp, scenario_name, pH, conductivity, turbidity, tds, orp,
              temperature, initial_concentration, predicted_pollutant,
              confidence_score, confidence_threshold, re_sense_triggered
       FROM sensor_events
       ORDER BY id DESC
       LIMIT ?`,
      [limit]
    );
    return rows.map((r) => ({
      id: Number(r.id),
      timestamp: String(r.timestamp),
      scenario_name: String(r.scenario_name),
      pH: Number(r.pH ?? r.ph),
      conductivity: Number(r.conductivity),
      turbidity: Number(r.turbidity),
      tds: Number(r.tds),
      orp: Number(r.orp),
      temperature: Number(r.temperature),
      initial_concentration: Number(r.initial_concentration),
      predicted_pollutant: r.predicted_pollutant as PollutantType,
      confidence_score: Number(r.confidence_score),
      confidence_threshold: Number(r.confidence_threshold),
      re_sense_triggered: Boolean(r.re_sense_triggered),
    }));
  }

  async insertSensorEvent(input: {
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
  }): Promise<SensorEventRow> {
    const gateVal = this.db.dialect === "sqlite" ? (input.re_sense_triggered ? 1 : 0) : input.re_sense_triggered;
    const res = await this.db.execute(
      `INSERT INTO sensor_events (
        scenario_name, pH, conductivity, turbidity, tds, orp, temperature,
        initial_concentration, predicted_pollutant, confidence_score,
        confidence_threshold, re_sense_triggered
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.scenario_name,
        input.pH,
        input.conductivity,
        input.turbidity,
        input.tds,
        input.orp,
        input.temperature,
        input.initial_concentration,
        input.predicted_pollutant,
        input.confidence_score,
        input.confidence_threshold,
        gateVal,
      ]
    );
    const id = res.lastInsertId!;
    const rows = await this.getSensorEvents(100);
    return rows.find((r) => r.id === id)!;
  }

  async getRemediationRuns(limit = 50): Promise<RemediationRunJoined[]> {
    const rows = await this.db.query<Record<string, unknown>>(
      `SELECT r.id, r.event_id, r.nanomaterial_id,
              n.name AS nanomaterial_name, n.category AS nanomaterial_category,
              n.leaching_risk_score,
              e.scenario_name, e.timestamp, e.predicted_pollutant, e.confidence_score,
              r.predicted_qe, r.optimal_dosage, r.optimal_contact_time,
              r.removal_efficiency, r.static_baseline_dosage, r.dosage_saved_pct,
              r.time_saved_pct, r.shap_top_drivers
       FROM remediation_runs r
       JOIN sensor_events e ON r.event_id = e.id
       JOIN nanomaterials n ON r.nanomaterial_id = n.id
       ORDER BY r.id DESC
       LIMIT ?`,
      [limit]
    );

    return rows.map((r) => ({
      id: Number(r.id),
      event_id: Number(r.event_id),
      nanomaterial_id: Number(r.nanomaterial_id),
      nanomaterial_name: String(r.nanomaterial_name),
      nanomaterial_category: r.nanomaterial_category as MaterialCategory,
      leaching_risk_score: r.leaching_risk_score as LeachingRisk,
      scenario_name: String(r.scenario_name),
      timestamp: String(r.timestamp),
      predicted_pollutant: r.predicted_pollutant as PollutantType,
      confidence_score: Number(r.confidence_score),
      predicted_qe: Number(r.predicted_qe),
      optimal_dosage: Number(r.optimal_dosage),
      optimal_contact_time: Number(r.optimal_contact_time),
      removal_efficiency: Number(r.removal_efficiency),
      static_baseline_dosage: Number(r.static_baseline_dosage),
      dosage_saved_pct: Number(r.dosage_saved_pct),
      time_saved_pct: Number(r.time_saved_pct),
      shap_top_drivers:
        typeof r.shap_top_drivers === "string"
          ? (JSON.parse(r.shap_top_drivers) as ShapDriver[])
          : (r.shap_top_drivers as ShapDriver[]),
    }));
  }

  async insertRemediationRun(input: {
    event_id: number;
    nanomaterial_id: number;
    predicted_qe: number;
    optimal_dosage: number;
    optimal_contact_time: number;
    removal_efficiency: number;
    static_baseline_dosage: number;
    dosage_saved_pct: number;
    time_saved_pct: number;
    shap_top_drivers: ShapDriver[];
  }): Promise<{ id: number }> {
    const serializedShap = JSON.stringify(input.shap_top_drivers);
    const res = await this.db.execute(
      `INSERT INTO remediation_runs (
        event_id, nanomaterial_id, predicted_qe, optimal_dosage,
        optimal_contact_time, removal_efficiency, static_baseline_dosage,
        dosage_saved_pct, time_saved_pct, shap_top_drivers
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.event_id,
        input.nanomaterial_id,
        input.predicted_qe,
        input.optimal_dosage,
        input.optimal_contact_time,
        input.removal_efficiency,
        input.static_baseline_dosage,
        input.dosage_saved_pct,
        input.time_saved_pct,
        serializedShap,
      ]
    );
    return { id: res.lastInsertId! };
  }
}
