import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { initDatabase, DbClient } from "../db/client.js";
import { Repository } from "../db/repository.js";
import { createApp } from "../app.js";
import { seedDatabase } from "../../../db/seed.js";
import {
  computeAdsorptionAndKinetics,
  Nanomaterial,
  runClosedLoopSimulation,
} from "../engine/physics.js";

describe("NanoPure AI — Physics Engine & API Verification", () => {
  let db: DbClient;
  let repo: Repository;
  let app: ReturnType<typeof createApp>;
  let materials: Nanomaterial[];

  beforeAll(async () => {
    db = await initDatabase(":memory:");
    repo = new Repository(db);
    await seedDatabase(repo);
    materials = await repo.getNanomaterials();
    app = createApp(repo);
  });

  afterAll(async () => {
    await db.close();
  });

  it("1. Confidence gate blocks dosing when confidence_score < τ_conf", async () => {
    const res = await request(app)
      .post("/api/predict")
      .send({
        scenario_name: "Uncertain Mixed Signal",
        pH: 5.4,
        conductivity: 1480,
        turbidity: 42,
        tds: 1750,
        orp: 295,
        temperature: 25,
        initial_concentration: 30,
        confidence_threshold: 0.75,
        target_removal: 95,
      });

    expect(res.status).toBe(200);
    expect(res.body.re_sense_triggered).toBe(true);
    expect(res.body.status).toBe("BLOCKED_UNCERTAIN");
    expect(res.body.classification.confidence_score).toBeLessThan(0.75);
    expect(res.body.run).toBeNull();
    expect(res.body.run_id).toBeNull();
  });

  it("2. Predicted q_e never exceeds langmuir_qmax across extreme pH & material combinations", () => {
    const testPhValues = [0.5, 2.0, 4.0, 6.2, 8.5, 11.5, 14.0];
    const pollutants = ["Pb(II)", "Diclofenac", "Ibuprofen"] as const;

    for (const mat of materials) {
      for (const pollutant of pollutants) {
        for (const pH of testPhValues) {
          const metrics = computeAdsorptionAndKinetics(
            mat,
            pollutant,
            {
              pH,
              conductivity: 100,
              turbidity: 5,
              tds: 200,
              orp: 200,
              temperature: 25,
              initial_concentration: 120,
            },
            95
          );
          expect(metrics.predicted_qe).toBeGreaterThanOrEqual(0);
          expect(metrics.predicted_qe).toBeLessThanOrEqual(mat.langmuir_qmax);
        }
      }
    }
  });

  it("3. Optimal dosage D* is always >= 0, including clean baseline and zero-concentration inputs", () => {
    const cleanSim = runClosedLoopSimulation(
      {
        scenario_name: "Clean River Baseline",
        pH: 7.1,
        conductivity: 240,
        turbidity: 3.5,
        tds: 180,
        orp: 185,
        temperature: 19,
        initial_concentration: 0.5,
        confidence_threshold: 0.75,
        target_removal: 95,
      },
      materials
    );

    expect(cleanSim.classification.predicted_pollutant).toBe("Clean");
    expect(cleanSim.run?.optimal_dosage).toBeGreaterThanOrEqual(0);
    expect(cleanSim.run?.optimal_dosage).toBe(0);

    const activeSim = runClosedLoopSimulation(
      {
        scenario_name: "Industrial Heavy Metal Spike",
        pH: 3.9,
        conductivity: 2200,
        turbidity: 55,
        tds: 2900,
        orp: 360,
        temperature: 27,
        initial_concentration: 65,
        confidence_threshold: 0.75,
        target_removal: 95,
      },
      materials
    );

    expect(activeSim.status).toBe("OPTIMIZED");
    expect(activeSim.run?.optimal_dosage).toBeGreaterThan(0);
    expect(activeSim.run?.optimal_contact_time).toBeGreaterThan(0);
  });

  it("4. API input validation rejects invalid sensor inputs (pH > 14, negative values)", async () => {
    const badPh = await request(app).post("/api/predict").send({
      scenario_name: "Invalid pH",
      pH: 15.2,
      conductivity: 500,
      turbidity: 10,
      tds: 400,
      orp: 200,
      temperature: 25,
      initial_concentration: 20,
    });
    expect(badPh.status).toBe(400);
    expect(badPh.body.details.pH).toBeDefined();

    const negativeConductivity = await request(app).post("/api/predict").send({
      scenario_name: "Negative Conductivity",
      pH: 6.5,
      conductivity: -50,
      turbidity: -1,
      tds: 400,
      orp: 200,
      temperature: 25,
      initial_concentration: -10,
    });
    expect(negativeConductivity.status).toBe(400);
    expect(negativeConductivity.body.details.conductivity).toBeDefined();
    expect(negativeConductivity.body.details.turbidity).toBeDefined();
    expect(negativeConductivity.body.details.initial_concentration).toBeDefined();
  });
});
