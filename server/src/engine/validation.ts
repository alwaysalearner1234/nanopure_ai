import { z } from "zod";

export const predictRequestSchema = z.object({
  scenario_name: z.string().trim().min(1).max(120).default("Custom Sensor Reading"),
  pH: z.number().finite().min(0, "pH must be between 0 and 14").max(14, "pH must be between 0 and 14"),
  conductivity: z.number().finite().min(0, "Conductivity must be >= 0 µS/cm").max(100000),
  turbidity: z.number().finite().min(0, "Turbidity must be >= 0 NTU").max(10000),
  tds: z.number().finite().min(0, "TDS must be >= 0 mg/L").max(100000),
  orp: z.number().finite().min(-1500, "ORP out of range").max(1500, "ORP out of range"),
  temperature: z.number().finite().min(0, "Temperature must be >= 0 °C").max(100, "Temperature must be <= 100 °C"),
  initial_concentration: z
    .number()
    .finite()
    .min(0, "Initial concentration must be >= 0 mg/L")
    .max(10000),
  confidence_threshold: z
    .number()
    .finite()
    .min(0.5, "Confidence threshold must be >= 0.50")
    .max(0.99, "Confidence threshold must be <= 0.99")
    .default(0.75),
  target_removal: z
    .number()
    .finite()
    .min(1, "Target removal must be >= 1%")
    .max(99.9, "Target removal must be <= 99.9%")
    .default(95),
  nanomaterial_id: z.number().int().positive().optional(),
});

export type PredictRequestInput = z.infer<typeof predictRequestSchema>;

export const screeningQuerySchema = z.object({
  pollutant: z.enum(["Pb(II)", "Diclofenac", "Ibuprofen"]).default("Pb(II)"),
  pH: z.coerce.number().finite().min(0).max(14).default(6.2),
  temperature: z.coerce.number().finite().min(0).max(100).default(25),
  initial_concentration: z.coerce.number().finite().min(0).max(10000).default(65),
  target_removal: z.coerce.number().finite().min(1).max(99.9).default(95),
});
