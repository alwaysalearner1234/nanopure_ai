import { Router } from "express";
import { Repository } from "../db/repository.js";
import {
  computeAdsorptionAndKinetics,
  computePhFactor,
  computeShapDrivers,
  PRESET_SCENARIOS,
  runClosedLoopSimulation,
} from "../engine/physics.js";
import { predictRequestSchema, screeningQuerySchema } from "../engine/validation.js";

export function createApiRouter(repo: Repository): Router {
  const router = Router();

  router.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "NanoPure AI API" });
  });

  router.get("/presets", (_req, res) => {
    res.json({ presets: PRESET_SCENARIOS });
  });

  router.get("/nanomaterials", async (req, res, next) => {
    try {
      const parsed = screeningQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({
          error: "Invalid screening parameters",
          details: parsed.error.flatten().fieldErrors,
        });
        return;
      }

      const { pollutant, pH, temperature, initial_concentration, target_removal } = parsed.data;
      const materials = await repo.getNanomaterials();
      const phFactor = computePhFactor(pH);

      const syntheticFeatures = {
        pH,
        conductivity: 950,
        turbidity: 18,
        tds: 1100,
        orp: 250,
        temperature,
        initial_concentration,
      };

      const ranked = materials
        .map((mat) => {
          const metrics = computeAdsorptionAndKinetics(
            mat,
            pollutant,
            syntheticFeatures,
            target_removal
          );
          const shap = computeShapDrivers(mat, syntheticFeatures, metrics.optimal_contact_time);
          return {
            ...mat,
            screening: metrics,
            shap_top_drivers: shap,
          };
        })
        .sort((a, b) => b.screening.predicted_qe - a.screening.predicted_qe);

      res.json({
        screening_context: {
          pollutant,
          pH,
          ph_factor: Number(phFactor.toFixed(3)),
          temperature,
          initial_concentration,
          target_removal,
        },
        nanomaterials: ranked,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get("/events", async (_req, res, next) => {
    try {
      const events = await repo.getSensorEvents(50);
      res.json({ events });
    } catch (err) {
      next(err);
    }
  });

  router.get("/runs", async (_req, res, next) => {
    try {
      const runs = await repo.getRemediationRuns(50);
      res.json({ runs });
    } catch (err) {
      next(err);
    }
  });

  router.post("/predict", async (req, res, next) => {
    try {
      const parsed = predictRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: "Invalid sensor or control parameters",
          details: parsed.error.flatten().fieldErrors,
        });
        return;
      }

      const input = parsed.data;
      const materials = await repo.getNanomaterials();
      if (materials.length === 0) {
        res.status(503).json({ error: "Nanomaterial catalog is empty." });
        return;
      }

      if (
        input.nanomaterial_id !== undefined &&
        !materials.some((m) => m.id === input.nanomaterial_id)
      ) {
        res.status(400).json({
          error: "Invalid nanomaterial_id",
          details: { nanomaterial_id: ["Selected nanomaterial does not exist."] },
        });
        return;
      }

      const simulation = runClosedLoopSimulation(input, materials);

      const event = await repo.insertSensorEvent({
        scenario_name: input.scenario_name,
        pH: input.pH,
        conductivity: input.conductivity,
        turbidity: input.turbidity,
        tds: input.tds,
        orp: input.orp,
        temperature: input.temperature,
        initial_concentration: input.initial_concentration,
        predicted_pollutant: simulation.classification.predicted_pollutant,
        confidence_score: simulation.classification.confidence_score,
        confidence_threshold: input.confidence_threshold,
        re_sense_triggered: simulation.re_sense_triggered,
      });

      let runId: number | null = null;
      if (
        !simulation.re_sense_triggered &&
        simulation.status === "OPTIMIZED" &&
        simulation.run &&
        simulation.selected_material
      ) {
        const inserted = await repo.insertRemediationRun({
          event_id: event.id,
          nanomaterial_id: simulation.selected_material.id,
          predicted_qe: simulation.run.predicted_qe,
          optimal_dosage: simulation.run.optimal_dosage,
          optimal_contact_time: simulation.run.optimal_contact_time,
          removal_efficiency: simulation.run.removal_efficiency,
          static_baseline_dosage: simulation.run.static_baseline_dosage,
          dosage_saved_pct: simulation.run.dosage_saved_pct,
          time_saved_pct: simulation.run.time_saved_pct,
          shap_top_drivers: simulation.shap_top_drivers,
        });
        runId = inserted.id;
      }

      res.status(200).json({
        event_id: event.id,
        run_id: runId,
        ...simulation,
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
