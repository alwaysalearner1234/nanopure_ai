# NanoPure AI

Independent, full-stack simulation and screening platform for closed-loop AI + nanomaterial water remediation (recreated and decluttered from the NanoPure AI prototype).

## Architecture Overview

- **Frontend (`client/`)**: React 18, TypeScript, Tailwind CSS, Recharts, Lucide Icons.
  - **Smart Plant Control (FluxGate)**: 5 preset scenarios, collapsible 7-feature physicochemical sensor override panel, backend Zod validation, confidence gate (`τ_conf`), 2×3 simulation KPI grid, SHAP-style attribution meters, and live event/run logs.
  - **Material Lab (NanoSorb)**: Interactive pH What-If explorer (`2.0–11.0`), ranked 5-nanomaterial screening table, Recharts pseudo-second-order kinetic trajectory & SHAP driver charts, and decluttered reuse-cycle/leaching cards.
- **Backend (`server/`)**: Node.js, Express, TypeScript, Zod validation.
  - Enforces non-negativity (`D* >= 0`), Langmuir isotherm ceiling (`predicted_qe <= langmuir_qmax`), and pseudo-second-order kinetics ($q(t) = \frac{k_2 q_e^2 t}{1 + k_2 q_e t}$).
  - API Endpoints: `GET /api/health`, `GET /api/presets`, `GET /api/nanomaterials`, `GET /api/events`, `GET /api/runs`, `POST /api/predict`.
- **Database (`db/`)**: Dual-dialect repository supporting zero-config **SQLite** (`./data/nanopure.db`) by default, or **PostgreSQL / Supabase** when `DATABASE_URL` is configured.

## Local Setup

### 1. Zero-Config SQLite Startup (Recommended for Local Dev)

```bash
cp .env.example .env
npm install
npm run dev
```

- Web UI: `http://localhost:5173`
- API Server: `http://localhost:3001`

### 2. PostgreSQL / Docker Compose Startup

```bash
docker compose up -d postgres
# Set DATABASE_URL=postgresql://postgres:nanopure_dev@localhost:5432/nanopure in .env
npm install
npm run dev
```

### 3. Build & Run Tests

```bash
npm test
npm run build
```

## Scientific Disclaimers & Credits

- **Disclaimer**: Simulation & screening prototype (batch-data basis) — **not validated for physical plant deployment or drinking-water certification**. All kinetic, Langmuir capacity, and classification outputs are deterministic model estimates for screening and control prototyping.
- **Credits**:
  - Yasir Abdullah R & Barakkath Nisha U (2026), *"Closed-loop AI-integrated smart nanomaterial sensor-separation platform for real-time detection and adaptive capture of emerging pollutants in water systems,"* Frontiers in Environmental Chemistry (7:1892651).
  - `wraseman/treatment-datasets` (GitHub).
