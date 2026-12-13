# RunwayLedger

RunwayLedger is an interactive financial modeling workbench for startup founders and finance leads to project cash runway, monthly burn rate, hiring ramp, future fundraising rounds, SaaS unit economics, and stochastic runway probability distributions.

The interface automatically detects the user's browser language (`navigator.languages` / `navigator.language`) and switches between English (`EN`) and Russian (`RU`), with a manual language switcher in the sidebar.

---

## Core Features

### 1. Cash Runway, Burn Rate, and Break-Even Modeling
- Real-time monthly simulation across 18, 24, or 36-month visible horizons (with internal 60-month tail projection for accurate zero-cash and break-even dates).
- Models starting cash, starting MRR, gross monthly MRR growth rate, monthly churn, gross margin, existing team base salaries, non-payroll operating expenses, and optional variable CAC spend.
- Identifies exact fractional runway months, **Zero-Cash Date**, **Break-Even Month** (with required MRR), **Default Alive** status, lowest cash trough, and required bridge funding gap.
- Supports pinning any state as a baseline overlay directly on the Cash Balance trajectory chart.

### 2. Future Fundraising Rounds
- Add one or more equity or bridge rounds at any future month with custom net cash amounts and estimated dilution percentages.
- Toggle individual rounds on or off to inspect immediate runway extension (months added or transition to Default Alive).
- Visualized with vertical injection markers on the Cash Balance chart, dedicated inflows in tooltips, a Fundraising column in the Cash Ledger, and inclusion in CSV exports.

### 3. Detailed Payroll Tax & Benefits Overhead Multiplier
- Breaks employer payroll burden into four explicit components:
  - Employer FICA (Social Security & Medicare)
  - Health & Dental Benefits
  - 401(k) Match & Fringe Perks
  - FUTA / SUTA & Workers' Compensation
- Includes quick benchmark presets (`Lean 15%`, `US Avg 20.5%`, `Rich 26%`).
- Automatically applies the combined multiplier (e.g., `1.205x`) to both existing team base salaries and all planned hires, while allowing optional per-role custom load overrides.

### 4. Monthly Hiring Plan
- Schedule future hires by role, department (`Engineering`, `Sales`, `Product`, `Marketing`, `Operations`), start month, headcount quantity, and annual base salary.
- Toggle planned hires on or off inline to evaluate burn and runway sensitivity.
- Displays a stacked step-up chart of existing payroll, planned hires payroll, and total team headcount.

### 5. Monte Carlo Runway Simulation
- Available directly inside the **Overview** tab alongside the deterministic forecast.
- Runs 250, 500, or 1,000 independent stochastic trials using a seeded PRNG and Box-Muller normal sampling over user-configured monthly MRR growth volatility and churn volatility.
- Renders:
  - Horizon survival probability and Default Alive probability
  - P10 / P50 / P90 runway and ending cash spreads
  - P10–P90 and P25–P75 Cash Balance Confidence Fan chart
  - Runway probability distribution histogram

### 6. SaaS Unit Economics & Sensitivity Matrix
- Live calculation of Customer LTV, LTV:CAC ratio, CAC payback period, SaaS Quick Ratio, 12-month Burn Multiple, Net Monthly Compounding Rate, Annualized Churn, and Month-12 Rule of 40.
- Interactive 5x5 **Growth vs. Churn Sensitivity Matrix** computing full runway and break-even outcomes across parameter variations; clicking any cell applies that growth/churn pair to the active model.

### 7. Side-by-Side Scenario Comparison Drawer
- Right-anchored comparison drawer opening directly to **Aggressive Growth vs. Conservative** (with selectors for `Seed Base` and `Current` live workbench state).
- Overlays Cash Balance, Ending MRR, or Monthly Net Cash Flow curves and compares 10 key financial metrics with explicit variance columns.
- Supports one-click loading of either compared scenario into the main workbench.

### 8. Monthly Cash Ledger & CSV Export
- Searchable, filterable month-by-month P&L and cash flow statement (`All`, `Burning`, `Profitable`, `Hiring`, `Fundraising`).
- One-click UTF-8 CSV export containing localized headers and all monthly metrics.

---

## Financial Methodology

| Metric | Formula |
| :--- | :--- |
| Ending MRR | `Starting MRR + New MRR - Churned MRR` |
| Gross Profit | `Ending MRR * (Gross Margin % / 100)` |
| Payroll Overhead Multiplier | `1 + (FICA + Health + 401k + UI/WC) / 100` |
| Net Cash Flow (Operational) | `Gross Profit - (Total Payroll + Non-Payroll OpEx + Variable CAC)` |
| Ending Cash | `Starting Cash + Net Cash Flow + Fundraising Inflow` |
| Break-Even Month | First month where operational `Net Cash Flow >= 0` |
| Zero-Cash Runway | Linearly interpolated month where `Ending Cash <= 0` |
| Customer LTV | `(ARPA * Gross Margin) / Monthly Churn Rate` |
| CAC Payback | `CAC / (ARPA * Gross Margin)` |
| SaaS Quick Ratio | `Gross Monthly MRR Growth % / Monthly Churn %` |
| 12-Month Burn Multiple | `Total 12m Net Burn / Net New ARR (12m)` |
| Month-12 Rule of 40 | `YoY MRR Growth % + Month-12 Cash Flow Margin %` |

---

## Tech Stack

- **Framework:** React 19, TypeScript, Vite
- **Styling:** Tailwind CSS v4 (`Plus Jakarta Sans`, `DM Sans`, `IBM Plex Mono` with tabular numerals)
- **Charts:** Recharts
- **Icons:** Lucide React
- **State Persistence:** Browser `localStorage` (no backend or external database required)

---

## Project Structure

```text
.
├── index.html
├── metadata.json
├── package.json
├── README.md
└── src
    ├── App.tsx
    ├── index.css
    ├── main.tsx
    ├── components
    │   ├── AssumptionsSidebar.tsx
    │   ├── CashLedgerTable.tsx
    │   ├── HiringPlanPanel.tsx
    │   ├── KpiStrip.tsx
    │   ├── MonteCarloPanel.tsx
    │   ├── RunwayCharts.tsx
    │   ├── ScenarioComparisonDrawer.tsx
    │   └── UnitEconomicsPanel.tsx
    └── lib
        ├── finance.ts
        ├── i18n.tsx
        ├── monteCarlo.ts
        └── presets.ts
```

---

## Getting Started

### Prerequisites
- Node.js 20+
- npm 10+

### Installation & Development

```bash
npm install
npm run dev
```

The development server runs on `http://localhost:3000`.

### Type Checking & Production Build

```bash
npm run lint
npm run build
npm run preview
```

---

## Local Persistence & Language Detection

All calculations execute client-side in the browser. The following `localStorage` keys are used:

- `runwayledger_state_v1` — Active financial assumptions, planned hires, and fundraising rounds
- `runwayledger_baseline_v1` — Pinned baseline scenario for chart overlays
- `runwayledger_lang_v1` — Optional manual override (`en` or `ru`); when unset, language is automatically resolved from `navigator.languages` / `navigator.language`
