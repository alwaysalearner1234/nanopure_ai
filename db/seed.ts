import { initDatabase } from "../server/src/db/client.js";
import { Repository } from "../server/src/db/repository.js";
import { runClosedLoopSimulation, PRESET_SCENARIOS } from "../server/src/engine/physics.js";

export async function seedDatabase(repo: Repository): Promise<void> {
  const existingMaterials = await repo.getNanomaterials();

  if (existingMaterials.length === 0) {
    const materials = [
      {
        name: "Chitosan-FeOx biocomposite",
        category: "Polymeric" as const,
        bet_surface_area: 140,
        particle_size: 45,
        nitrogen_content: 6.1,
        nc_ratio: 0.09,
        langmuir_qmax: 230,
        leaching_risk_score: "Low" as const,
        max_reuse_cycles: 7,
      },
      {
        name: "Nitrogen-doped graphene",
        category: "Carbon-Based" as const,
        bet_surface_area: 680,
        particle_size: 4,
        nitrogen_content: 8.5,
        nc_ratio: 0.12,
        langmuir_qmax: 410,
        leaching_risk_score: "Medium" as const,
        max_reuse_cycles: 9,
      },
      {
        name: "Carbon nanotube (CNT)",
        category: "Carbon-Based" as const,
        bet_surface_area: 450,
        particle_size: 12,
        nitrogen_content: 1.8,
        nc_ratio: 0.03,
        langmuir_qmax: 260,
        leaching_risk_score: "Low" as const,
        max_reuse_cycles: 10,
      },
      {
        name: "FeOx magnetic nanocomposite",
        category: "Metal-Oxide" as const,
        bet_surface_area: 210,
        particle_size: 18,
        nitrogen_content: 0.2,
        nc_ratio: 0.01,
        langmuir_qmax: 185,
        leaching_risk_score: "Low" as const,
        max_reuse_cycles: 8,
      },
      {
        name: "Graphene oxide",
        category: "Carbon-Based" as const,
        bet_surface_area: 720,
        particle_size: 5,
        nitrogen_content: 3.2,
        nc_ratio: 0.04,
        langmuir_qmax: 320,
        leaching_risk_score: "Medium" as const,
        max_reuse_cycles: 6,
      },
    ];

    for (const m of materials) {
      await repo.insertNanomaterial(m);
    }
  }

  const existingEvents = await repo.getSensorEvents();
  if (existingEvents.length === 0) {
    const allMaterials = await repo.getNanomaterials();

    const seedPresets = [
      { key: "Industrial Heavy Metal Spike", preferredMaterial: "FeOx magnetic nanocomposite" },
      { key: "Pharmaceutical Runoff", preferredMaterial: "Nitrogen-doped graphene" },
      { key: "Ibuprofen Discharge", preferredMaterial: "Graphene oxide" },
      { key: "Clean River Baseline", preferredMaterial: undefined },
      { key: "Uncertain Mixed Signal", preferredMaterial: undefined },
    ];

    for (const item of seedPresets) {
      const preset = PRESET_SCENARIOS.find((p) => p.scenario_name === item.key);
      if (!preset) continue;

      const selected = item.preferredMaterial
        ? allMaterials.find((m) => m.name === item.preferredMaterial)
        : undefined;

      const sim = runClosedLoopSimulation(
        {
          scenario_name: preset.scenario_name,
          ...preset.sensors,
          confidence_threshold: 0.75,
          target_removal: 95,
          nanomaterial_id: selected?.id,
        },
        allMaterials
      );

      const event = await repo.insertSensorEvent({
        scenario_name: preset.scenario_name,
        ...preset.sensors,
        predicted_pollutant: sim.classification.predicted_pollutant,
        confidence_score: sim.classification.confidence_score,
        confidence_threshold: 0.75,
        re_sense_triggered: sim.re_sense_triggered,
      });

      if (!sim.re_sense_triggered && sim.run && sim.selected_material) {
        await repo.insertRemediationRun({
          event_id: event.id,
          nanomaterial_id: sim.selected_material.id,
          predicted_qe: sim.run.predicted_qe,
          optimal_dosage: sim.run.optimal_dosage,
          optimal_contact_time: sim.run.optimal_contact_time,
          removal_efficiency: sim.run.removal_efficiency,
          static_baseline_dosage: sim.run.static_baseline_dosage,
          dosage_saved_pct: sim.run.dosage_saved_pct,
          time_saved_pct: sim.run.time_saved_pct,
          shap_top_drivers: sim.shap_top_drivers,
        });
      }
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  (async () => {
    const db = await initDatabase();
    const repo = new Repository(db);
    await seedDatabase(repo);
    console.log("NanoPure AI database seeded successfully.");
    await db.close();
  })().catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
}
