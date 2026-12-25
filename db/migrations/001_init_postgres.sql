CREATE TABLE IF NOT EXISTS nanomaterials (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL CHECK (category IN ('Metal-Oxide', 'Carbon-Based', 'Polymeric')),
  bet_surface_area DOUBLE PRECISION NOT NULL CHECK (bet_surface_area > 0),
  particle_size DOUBLE PRECISION NOT NULL CHECK (particle_size > 0),
  nitrogen_content DOUBLE PRECISION NOT NULL CHECK (nitrogen_content >= 0),
  nc_ratio DOUBLE PRECISION NOT NULL CHECK (nc_ratio >= 0),
  langmuir_qmax DOUBLE PRECISION NOT NULL CHECK (langmuir_qmax > 0),
  leaching_risk_score TEXT NOT NULL CHECK (leaching_risk_score IN ('Low', 'Medium', 'High')),
  max_reuse_cycles INTEGER NOT NULL CHECK (max_reuse_cycles > 0)
);

CREATE TABLE IF NOT EXISTS sensor_events (
  id SERIAL PRIMARY KEY,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  scenario_name TEXT NOT NULL,
  pH DOUBLE PRECISION NOT NULL CHECK (pH >= 0 AND pH <= 14),
  conductivity DOUBLE PRECISION NOT NULL CHECK (conductivity >= 0),
  turbidity DOUBLE PRECISION NOT NULL CHECK (turbidity >= 0),
  tds DOUBLE PRECISION NOT NULL CHECK (tds >= 0),
  orp DOUBLE PRECISION NOT NULL,
  temperature DOUBLE PRECISION NOT NULL CHECK (temperature >= 0),
  initial_concentration DOUBLE PRECISION NOT NULL CHECK (initial_concentration >= 0),
  predicted_pollutant TEXT NOT NULL CHECK (predicted_pollutant IN ('Pb(II)', 'Diclofenac', 'Ibuprofen', 'Clean')),
  confidence_score DOUBLE PRECISION NOT NULL CHECK (confidence_score >= 0 AND confidence_score <= 1),
  confidence_threshold DOUBLE PRECISION NOT NULL DEFAULT 0.75 CHECK (confidence_threshold >= 0 AND confidence_threshold <= 1),
  re_sense_triggered BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS remediation_runs (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES sensor_events(id) ON DELETE CASCADE,
  nanomaterial_id INTEGER NOT NULL REFERENCES nanomaterials(id) ON DELETE RESTRICT,
  predicted_qe DOUBLE PRECISION NOT NULL CHECK (predicted_qe >= 0),
  optimal_dosage DOUBLE PRECISION NOT NULL CHECK (optimal_dosage >= 0),
  optimal_contact_time DOUBLE PRECISION NOT NULL CHECK (optimal_contact_time >= 0),
  removal_efficiency DOUBLE PRECISION NOT NULL CHECK (removal_efficiency >= 0 AND removal_efficiency <= 100),
  static_baseline_dosage DOUBLE PRECISION NOT NULL CHECK (static_baseline_dosage >= 0),
  dosage_saved_pct DOUBLE PRECISION NOT NULL CHECK (dosage_saved_pct >= 0 AND dosage_saved_pct <= 100),
  time_saved_pct DOUBLE PRECISION NOT NULL CHECK (time_saved_pct >= 0 AND time_saved_pct <= 100),
  shap_top_drivers JSONB NOT NULL
);
