# NanoPure AI — NanoSorb & FluxGate

**Closed-Loop AI + Nanomaterial Water Remediation Platform**

**Live Demo:** _[Add Live Demo URL here]_  
**GitHub Repository:** https://github.com/alwaysalearner1234/nanopure_ai

NanoPure AI is a dual-mode, physics-informed water remediation platform uniting **nanomaterial screening & lifecycle safety** (**NanoSorb**) with **real-time sensor-gated adaptive dosing** (**FluxGate**) behind a single simulation engine and relational backend.

---

## Hackathon Submissions & Dual-Track Framing

This single codebase powers two companion Devpost submissions tailored to distinct engineering tracks:

| Submission | Hackathon & Track | App View | Key Focus |
| :--- | :--- | :--- | :--- |
| **NanoSorb** | *Future Materials Innovation Challenge* — Nanotechnology & Smart Materials | **Material Lab** | Physics-informed adsorption screening, Langmuir $q_{\max}$ bounds, pseudo-second-order kinetics, pH What-If sensitivity, SHAP drivers, and nanoparticle leaching & reuse-cycle safety |
| **FluxGate** | *Smart Infrastructure & Urban Innovation* — Water Resource Management | **Smart Plant Control** | 7-feature water quality sensing, tunable $\tau_{\text{conf}}$ confidence gate ("Re-Sensing Required"), adaptive dosage ($D^*$) & contact-time optimization, and savings vs. static baselines |

---

## System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend (React + TypeScript + Tailwind + Recharts)"]
        ML["NanoSorb — Material Lab<br/>pH What-If • Kinetics • Leaching & Reuse"]
        SPC["FluxGate — Smart Plant Control<br/>7-Feature Sensor Input • τ_conf Gate • Savings KPIs"]
    end

    subgraph API["Backend API (Node.js / Express)"]
        Predict["POST /api/predict<br/>Input Validation & Simulation"]
        Read["GET /api/nanomaterials<br/>GET /api/events • GET /api/runs"]
    end

    subgraph Engine["Closed-Loop Physics & Confidence Engine"]
        Gate{"Confidence Gate<br/>confidence ≥ τ_conf?"}
        Block["Block Dosing<br/>Flag: Re-Sensing Required"]
        Opt["Physics-Informed Optimizer<br/>• D* ≥ 0 (Non-negativity)<br/>• q_e ≤ Langmuir q_max<br/>• Pseudo-2nd-Order Kinetics<br/>• SHAP-Style Attribution"]
    end

    subgraph DB["Relational Database (PostgreSQL / SQLite)"]
        T1[("Nanomaterials")]
        T2[("SensorEvents")]
        T3[("RemediationRuns")]
    end

    ML --> Predict
    SPC --> Predict
    ML --> Read
    SPC --> Read

    Predict --> Gate
    Gate -- "No (< τ_conf)" --> Block
    Gate -- "Yes (≥ τ_conf)" --> Opt

    Block --> T2
    Opt --> T2
    Opt --> T3
    Read --> T1
    Read --> T2
    Read --> T3
```

---

## Screenshots

> *Tip: Add 2–3 screenshots of the **Smart Plant Control (FluxGate)** and **Material Lab (NanoSorb)** views into a `docs/` folder and update the paths below so judges can preview the UI directly on GitHub.*

* `docs/smart-plant-control.png` — Closed-loop sensing, $\tau_{\text{conf}}$ confidence gate, and SHAP drivers
* `docs/material-lab.png` — Nanomaterial comparison, pH What-If slider, and reuse-cycle leaching risk

---

## Core Features

### 1. NanoSorb — Material Lab (Future Materials View)

**Try This — NanoSorb:** [Open the NanoPure AI GitHub repository](https://github.com/alwaysalearner1234/nanopure_ai) and launch the **Material Lab** view.
* **Nanomaterial Screening:** Compares candidate nanocomposites (e.g., *Chitosan-FeOx biocomposite*, *Nitrogen-doped graphene*, *Carbon nanotube (CNT)*, *FeOx magnetic nanocomposite*, *Graphene oxide*) using BET surface area, particle size, nitrogen content, and N/C ratio.
* **Hard Physics Constraints:**
  * Non-negative dosage ($D^* \ge 0$).
  * Theoretical **Langmuir isotherm ceiling ($q_{\max}$)** capping predicted equilibrium capacity ($q_e$).
  * **Pseudo-second-order kinetics** modeling uptake $q(t)$ and contact time $t$.
* **pH What-If Sensitivity Explorer:** Interactive slider (`pH 2.0 – 11.0`) demonstrating non-monotonic U-shaped pH effects on adsorption capacity and optimal dosage.
* **Lifecycle Safety & Leaching Risk:** Tracks maximum rated regeneration cycles, leaching risk (`LOW` / `MEDIUM` / `HIGH`), and capacity retention decay across cycles (`~100% → ~88% → ~74%`).

### 2. FluxGate — Smart Plant Control (Smart Infrastructure View)

**Try This — FluxGate:** [Open the NanoPure AI GitHub repository](https://github.com/alwaysalearner1234/nanopure_ai) and launch the **Smart Plant Control** view.
* **7-Feature Sensor Ingestion:** Evaluates `pH`, `conductivity (µS/cm)`, `turbidity (NTU)`, `tds (mg/L)`, `orp (mV)`, `temperature (°C)`, and `initial_concentration (mg/L)` across 5 preset shock-load scenarios (*Industrial Heavy Metal Spike*, *Pharmaceutical Runoff*, *Ibuprofen Discharge*, *Clean River Baseline*, *Uncertain Mixed Signal*) or custom inputs.
* **Confidence Gate ($\tau_{\text{conf}}$):** Adjustable threshold (`0.50 – 0.95`, default `0.75`). When classifier confidence falls below $\tau_{\text{conf}}$, automated dosing is blocked and a **"Uncertain Signal — Re-Sensing Required"** alert is raised to prevent false-positive waste.
* **Adaptive Dosing & Resource Savings:** Computes optimal dosage ($D^*$) and contact time ($t$) for a target removal efficiency (default `95%`) and reports **dosage saved (%)** and **contact-time reduction** against a static historical-average baseline.
* **SHAP-Style Explainability:** Surfaces top physicochemical drivers (Conductivity, pH U-shaped sensitivity, Nitrogen content, Particle size, Contact-time saturation, Initial concentration) for operator auditability.

---

## Tech Stack & Project Structure

* **Frontend (`client/`):** React, TypeScript, Tailwind CSS, Recharts
* **Backend (`server/`):** Node.js, TypeScript, Express, physics-informed simulation engine
* **Database (`db/`):** PostgreSQL (via Docker Compose) or zero-config SQLite fallback for local development
  * Core Tables: `Nanomaterials`, `SensorEvents`, `RemediationRuns`

### Key API Endpoints
* `GET /api/nanomaterials` — List seeded nanomaterials and lifecycle safety parameters
* `GET /api/events` — Retrieve logged `SensorEvents`
* `GET /api/runs` — Retrieve `RemediationRuns` audit history
* `POST /api/predict` — Validate 7-feature sensor input, evaluate $\tau_{\text{conf}}$ confidence gate, and compute physics-constrained $q_e$, $D^*$, $t$, savings, and SHAP drivers

---

## Quick Start (Local Development)

### Option 1: Zero-Config Local Setup (SQLite)
1. Clone the repository and enter the project directory.
2. Install dependencies with `npm install`.
3. Copy the example environment file to `.env`.
4. Start the development server with `npm run dev`.

### Option 2: Docker Compose (PostgreSQL)
1. Copy the example environment file to `.env`.
2. Run `docker compose up --build`.

---

## Testing & Verification

Run the automated test suite and production build:
* `npm test`
* `npm run build`

Verified behaviors include:
* Confidence gate blocking automated dosing when `confidence_score < τ_conf`
* Equilibrium capacity $q_e$ strictly capped at each material's `langmuir_qmax`
* Non-negative dosage constraint ($D^* \ge 0$)
* Input range validation for sensor telemetry

---

## Scientific Disclaimer, Limitations & Future Scope

> **Disclaimer:** NanoPure AI (**NanoSorb** & **FluxGate**) is a **simulation and screening prototype** trained on batch adsorption and public water-quality concepts. It is **not** validated for physical plant deployment, clinical/regulatory compliance, or drinking-water safety certification.

### Current Limitations
* **Batch vs. Continuous-Flow Hydrodynamics:** Underlying adsorption relationships reflect single-solute batch experiments rather than full-scale continuous-flow hydraulic mixing.
* **Multi-Pollutant Competition:** Real industrial and municipal streams contain Natural Organic Matter (NOM) and competing contaminants (e.g., PFAS, dyes) that cause pore blocking and competitive adsorption.
* **Simulation Telemetry:** Preset scenarios and sensor streams are simulated rather than live hardware telemetry.

### Future Scope
* Coupling urban stormwater runoff modeling (**EPA SWMM / PySWMM**) with real-time plant control.
* Adding **Virtual Sensor** imputation for failed or drifting physical probes.
* Expanding material screening to multi-solute competitive adsorption and synthesis cost modeling.

---

## Credits & References

* **Closed-Loop Sensing & Remediation Framework:** Inspired by *Yasir Abdullah R & Barakkath Nisha U (2026), "Closed-loop AI-integrated smart nanomaterial sensor-separation platform for real-time detection and adaptive capture of emerging pollutants in water systems," Frontiers in Environmental Chemistry (7:1892651).*
* **Water Treatment Benchmark Datasets:** Informed by [`wraseman/treatment-datasets`](https://github.com/wraseman/treatment-datasets) (GitHub).
* **Original UI Prototype:** Initial interactive prototype built in **Momen** and reconstructed into this standalone full-stack repository.

---

## License

This project is licensed under the **MIT License** — see the `LICENSE` file for details.
