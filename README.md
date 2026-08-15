# AI-Powered Smart Traffic Optimization and Congestion Management System

An enterprise-grade, real-time traffic optimization and predictive congestion management system. It combines a Next.js 15 dashboard console, an interactive HTML5 Canvas traffic flow simulator, and a Python FastAPI Random Forest ML service.

---

## System Architecture

```mermaid
graph TD
    Client[Next.js 15 SPA] <--> Gateway[Next.js API Routes]
    Gateway <--> SupabaseDB[(Supabase PostgreSQL)]
    Gateway <--> MLService[FastAPI Predict Service]
    MLService --> RandomForest[Random Forest Models]
```

- **Frontend / Client Layer**: Next.js 15 (React 19, TypeScript, Tailwind CSS, Framer Motion, Recharts) containing dashboard widgets, live signal overrides, and reports exports.
- **Machine Learning Layer**: FastAPI service containing scikit-learn models pre-trained on hourly flow capacity factors, weather parameters, and holidays.
- **Database & Auth Layer**: Supabase PostgreSQL featuring Row Level Security (RLS) policies, database triggers, index optimizations, and JWT-authenticated session checks.

---

## Repository Structure

```
├── README.md                 # System documentation, API specs, and setup instructions
├── docker-compose.yml        # Orchestrates the web and ml microservices
├── render.yaml               # Render Blueprint deployment config
├── vercel.json               # Vercel deployment options
├── supabase/
│   ├── migrations/
│   │   └── 20260806000000_initial_schema.sql  # SQL schema, RLS, indexes, and triggers
│   └── seed.sql              # Seeds database with standard roads, weather history, and active hazards
├── ml-service/
│   ├── app/
│   │   ├── main.py           # FastAPI server and heuristic fallback handlers
│   │   ├── schemas.py        # Pydantic input/output validation models
│   │   └── models/           # Storage folder for compiled joblib classifiers
│   ├── scripts/
│   │   └── train_model.py    # Synthetic dataset generator and Scikit-Learn training runner
│   ├── Dockerfile
│   └── requirements.txt      # Python libraries dependencies
└── web/
    ├── src/
    │   ├── app/              # Next.js App Router (dashboard, live-map, admin, alerts)
    │   ├── components/       # Reusable shadcn-like buttons, cards, selects, toasts, navbars
    │   ├── hooks/            # Session validation wrappers
    │   └── lib/              # Supabase clients and Zod schemas
    ├── Dockerfile
    └── package.json          # Node dependencies list
```

---

## 1. Installation Steps

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- Supabase account (optional for quick demo bypass)

### Clone and Environment Configuration
1. Clone the project files to your desktop.
2. Duplicate `.env.example` as `.env` at the root and input your credentials:
   ```bash
   cp .env.example .env
   ```

---

## 2. Supabase Database Setup

### Schema Initialization
If configuring a custom Supabase PostgreSQL instance:
1. Log into your Supabase Dashboard, navigate to the **SQL Editor**, and execute the migration script in:
   `supabase/migrations/20260806000000_initial_schema.sql`
2. Populate the seeded data variables by executing the script in:
   `supabase/seed.sql`

This setup establishes:
- Relational tables (`users`, `roads`, `junctions`, `traffic_data`, `predictions`, `alerts`, `accidents`, `weather`, `admin_logs`, `analytics`).
- Automated profile creation triggers linking `auth.users` to `public.users`.
- Operational triggers setting road statuses to `congested` when vehicle density exceeds threshold capacities.
- RLS Policies restricting modifications to `admin` and `operator` credentials.

---

## 3. Machine Learning Training Steps

To pre-compile the prediction models before launching:
1. Navigate to the `ml-service` directory.
2. Install python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Run the model training script:
   ```bash
   python scripts/train_model.py
   ```
This generates:
- `traffic_classifier.joblib` (Random Forest Classifier for traffic category level)
- `traffic_score_regressor.joblib` (Random Forest Regressor for congestion score)
- `traffic_delay_regressor.joblib` (Random Forest Regressor for delay minutes estimation)

*Note: If no models are found, the FastAPI service operates in a high-fidelity heuristic fallback mode seamlessly.*

---

## 4. Running Locally

### Option A: Using Docker Compose (Recommended)
Launch both services containerized in a single command:
```bash
docker-compose up --build
```
- Web Client Console will bind to: `http://localhost:3000`
- ML Service API will bind to: `http://localhost:8000`

### Option B: Run Services Separately
1. **ML Service**:
   ```bash
   cd ml-service
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```
2. **Next.js Client**:
   ```bash
   cd web
   npm install
   npm run dev
   ```

---

## 5. Production Deployment

### Frontend Deployment (Vercel)
1. Push your code to GitHub.
2. Link your repository in Vercel.
3. Configure the Root Directory to `web`.
4. Define Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `ML_API_URL` (Point to your active FastAPI deployment)

### ML Service Deployment (Railway or Render)
- **Railway**: Link the root directory and select `ml-service` as active. The `railway.json` handles builds and health check path mappings automatically.
- **Render**: Create a Web Service pointing to `ml-service` using the Blueprint configs in `render.yaml`.

---

## 6. Testing

### Run Python API Tests
```bash
cd ml-service
python -m unittest tests/test_model.py
```

### Run Frontend Integration Tests
```bash
cd web
npm run test # If Vitest/Jest is configured in scripts
```

---

## 7. Troubleshooting

- **Supabase JWT Session errors**: If database is unconfigured, select **"Launch Demo Operator Console"** on the login page to initialize a mock session in local state.
- **ML predictions return fallback mode logs**: This occurs when model files are not trained. Execute `python scripts/train_model.py` to serialize scikit-learn models to disk.
- **Next.js SSR Recharts hydration errors**: Chart components are wrapped in React `mounted` client checks to prevent server/client schema differences during rendering.

---

## 8. Security & Performance Checklist

- [x] **Row Level Security (RLS)** active on all tables.
- [x] **Zod Validation** on API endpoints to prevent request injections.
- [x] **JWT User Context validation** for admin controls and override requests.
- [x] **Indexing** on compound keys (`traffic_data(road_id, recorded_at)`) for query optimization.
- [x] **Dynamic Canvas Rendering** on live maps to prevent map widget dependency crashes.
"# AI-Traffic" 
