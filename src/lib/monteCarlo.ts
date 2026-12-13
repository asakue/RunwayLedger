import {
  ModelInputs,
  getHireMonthlyCost,
  getMonthLabels,
  getTotalOverheadPct,
  runFinancialModel,
} from './finance';

export interface MonteCarloConfig {
  iterations: 250 | 500 | 1000;
  growthVolatility: number; // Monthly growth std dev in percentage points (e.g. 3.5 => ±3.5%)
  churnVolatility: number; // Monthly churn std dev in percentage points (e.g. 1.0 => ±1.0%)
  seed: number;
}

export interface MonteCarloFanPoint {
  monthIndex: number;
  dateLabel: string;
  fullDateLabel: string;
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
  deterministic: number;
  // Band helpers for stacked area rendering
  bandOuterBase: number;
  bandOuterHeight: number;
  bandInnerBase: number;
  bandInnerHeight: number;
}

export interface RunwayHistogramBucket {
  id: string;
  label: string;
  count: number;
  probabilityPct: number;
  tone: 'critical' | 'caution' | 'healthy' | 'default-alive';
}

export interface MonteCarloResult {
  iterations: number;
  fanSeries: MonteCarloFanPoint[];
  histogram: RunwayHistogramBucket[];
  defaultAliveProbabilityPct: number;
  survivalAtHorizonPct: number;
  breakEvenWithinHorizonPct: number;
  p10RunwayMonths: number | null; // null => Default Alive / 60+m
  p50RunwayMonths: number | null;
  p90RunwayMonths: number | null;
  p10EndingCash: number;
  p50EndingCash: number;
  p90EndingCash: number;
  p10EndingMrr: number;
  p50EndingMrr: number;
  p90EndingMrr: number;
}

// Fast deterministic Mulberry32 PRNG so slider updates feel steady and reproducible per seed
function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createNormalSampler(rng: () => number): () => number {
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const val = spare;
      spare = null;
      return val;
    }
    let u = 0;
    let v = 0;
    while (u <= 1e-9) u = rng();
    while (v <= 1e-9) v = rng();
    const mag = Math.sqrt(-2.0 * Math.log(u));
    spare = mag * Math.sin(2.0 * Math.PI * v);
    return mag * Math.cos(2.0 * Math.PI * v);
  };
}

function percentile(sortedAsc: number[], p: number): number {
  if (sortedAsc.length === 0) return 0;
  const idx = (p / 100) * (sortedAsc.length - 1);
  const low = Math.floor(idx);
  const high = Math.ceil(idx);
  if (low === high) return sortedAsc[low];
  const weight = idx - low;
  return sortedAsc[low] * (1 - weight) + sortedAsc[high] * weight;
}

export function runMonteCarloSimulation(
  inputs: ModelInputs,
  config: MonteCarloConfig,
  locale: 'en' | 'ru' = 'en'
): MonteCarloResult {
  const { iterations, growthVolatility, churnVolatility, seed } = config;
  const horizon = inputs.horizonMonths;
  const maxSimMonths = Math.max(60, horizon);
  const deterministic = runFinancialModel(inputs, true, locale);

  const rng = createRng(seed * 2654435761 + 17);
  const sampleNormal = createNormalSampler(rng);

  // Precompute deterministic monthly payroll + non-payroll OpEx + fundraising inflows
  const payrollOverheadPct = getTotalOverheadPct(inputs.payrollOverhead);
  const payrollOverheadMultiplier = 1 + payrollOverheadPct / 100;
  const existingPayroll =
    inputs.existingHeadcount * inputs.avgExistingMonthlyCost * payrollOverheadMultiplier;
  const activeHires = inputs.plannedHires.filter((h) => h.enabled);
  const activeRounds = (inputs.fundraisingRounds ?? []).filter((r) => r.enabled && r.amount > 0);

  const fixedMonthlyExpenses = new Float64Array(maxSimMonths);
  const monthlyFundraising = new Float64Array(maxSimMonths);

  for (let m = 1; m <= maxSimMonths; m++) {
    let hiresPayroll = 0;
    for (let i = 0; i < activeHires.length; i++) {
      if (activeHires[i].startMonth <= m) {
        hiresPayroll += getHireMonthlyCost(activeHires[i], payrollOverheadPct);
      }
    }
    fixedMonthlyExpenses[m - 1] = existingPayroll + hiresPayroll + inputs.monthlyOpex;

    let inflow = 0;
    for (let i = 0; i < activeRounds.length; i++) {
      if (activeRounds[i].month === m) {
        inflow += activeRounds[i].amount;
      }
    }
    monthlyFundraising[m - 1] = inflow;
  }

  // Store monthly cash trajectories for percentile fan chart
  const cashByMonth: number[][] = Array.from({ length: horizon }, () => new Array(iterations));
  const endingMrrAtHorizon = new Array<number>(iterations);
  // Runway months per trial (Infinity represents Default Alive / 60+m sustained)
  const runwayValues = new Array<number>(iterations);

  let defaultAliveCount = 0;
  let survivedHorizonCount = 0;
  let brokeEvenWithinHorizonCount = 0;

  const grossMarginRatio = inputs.grossMargin / 100;
  const includeCac = inputs.includeCacInBurn && inputs.arpa > 0;
  const cacPerDollarNewMrr = includeCac ? inputs.cac / inputs.arpa : 0;

  for (let t = 0; t < iterations; t++) {
    let cash = inputs.startingCash;
    let mrr = inputs.startingMrr;
    let zeroCashRunway: number | null = null;
    let reachedBreakEven = false;
    let brokeEvenInHorizon = false;

    for (let m = 1; m <= maxSimMonths; m++) {
      const idx = m - 1;
      const gPct = Math.max(0, inputs.mrrGrowthRate + sampleNormal() * growthVolatility);
      const cPct = Math.max(0.1, Math.min(45, inputs.churnRate + sampleNormal() * churnVolatility));

      const newMrr = mrr * (gPct / 100);
      const churnedMrr = mrr * (cPct / 100);
      const endingMrr = Math.max(0, mrr + newMrr - churnedMrr);
      const grossProfit = endingMrr * grossMarginRatio;
      const variableCac = newMrr * cacPerDollarNewMrr;
      const netCashFlow = grossProfit - (fixedMonthlyExpenses[idx] + variableCac);

      const prevCash = cash;
      cash = prevCash + netCashFlow + monthlyFundraising[idx];

      if (zeroCashRunway === null && cash <= 0) {
        if (prevCash <= 0) {
          zeroCashRunway = 0;
        } else {
          const consumed = prevCash - cash;
          zeroCashRunway = Math.max(0, m - 1 + (consumed > 0 ? prevCash / consumed : 0));
        }
      }

      if (!reachedBreakEven && netCashFlow >= 0) {
        reachedBreakEven = true;
        if (m <= horizon) {
          brokeEvenInHorizon = true;
        }
      }

      if (m <= horizon) {
        cashByMonth[idx][t] = cash;
        if (m === horizon) {
          endingMrrAtHorizon[t] = endingMrr;
        }
      }

      mrr = endingMrr;
    }

    const isDefaultAlive = zeroCashRunway === null && reachedBreakEven;
    if (isDefaultAlive) {
      defaultAliveCount++;
      runwayValues[t] = Number.POSITIVE_INFINITY;
    } else if (zeroCashRunway === null) {
      runwayValues[t] = maxSimMonths + 1;
    } else {
      runwayValues[t] = zeroCashRunway;
    }

    if (zeroCashRunway === null || zeroCashRunway >= horizon) {
      survivedHorizonCount++;
    }
    if (brokeEvenInHorizon) {
      brokeEvenWithinHorizonCount++;
    }
  }

  // Compute monthly fan chart percentiles
  const fanSeries: MonteCarloFanPoint[] = [];
  for (let i = 0; i < horizon; i++) {
    const sorted = cashByMonth[i].sort((a, b) => a - b);
    const p10 = percentile(sorted, 10);
    const p25 = percentile(sorted, 25);
    const p50 = percentile(sorted, 50);
    const p75 = percentile(sorted, 75);
    const p90 = percentile(sorted, 90);
    const labels = getMonthLabels(inputs.startMonthIso, i, locale);

    fanSeries.push({
      monthIndex: i + 1,
      dateLabel: labels.short,
      fullDateLabel: labels.full,
      p10,
      p25,
      p50,
      p75,
      p90,
      deterministic: deterministic.months[i]?.endingCash ?? 0,
      bandOuterBase: p10,
      bandOuterHeight: Math.max(0, p90 - p10),
      bandInnerBase: p25,
      bandInnerHeight: Math.max(0, p75 - p25),
    });
  }

  // Runway percentiles
  const sortedRunways = [...runwayValues].sort((a, b) => a - b);
  const toNullableRunway = (val: number): number | null =>
    !Number.isFinite(val) || val > maxSimMonths ? null : val;

  const p10RunwayMonths = toNullableRunway(percentile(sortedRunways, 10));
  const p50RunwayMonths = toNullableRunway(percentile(sortedRunways, 50));
  const p90RunwayMonths = toNullableRunway(percentile(sortedRunways, 90));

  // Ending MRR percentiles
  const sortedEndingMrr = [...endingMrrAtHorizon].sort((a, b) => a - b);
  const lastFan = fanSeries[fanSeries.length - 1];

  // Runway probability histogram buckets
  const bucketDefs: Array<{
    id: string;
    label: string;
    match: (r: number) => boolean;
    tone: RunwayHistogramBucket['tone'];
  }> = [
    { id: 'lt6', label: '< 6 mo', match: (r) => r < 6, tone: 'critical' },
    { id: '6to9', label: '6–9 mo', match: (r) => r >= 6 && r < 9, tone: 'critical' },
    { id: '9to12', label: '9–12 mo', match: (r) => r >= 9 && r < 12, tone: 'caution' },
    { id: '12to15', label: '12–15 mo', match: (r) => r >= 12 && r < 15, tone: 'caution' },
    { id: '15to18', label: '15–18 mo', match: (r) => r >= 15 && r < 18, tone: 'healthy' },
    { id: '18to24', label: '18–24 mo', match: (r) => r >= 18 && r < 24, tone: 'healthy' },
    { id: '24to36', label: '24–36 mo', match: (r) => r >= 24 && r < 36, tone: 'healthy' },
    {
      id: '36plus',
      label: '36m+ / Alive',
      match: (r) => r >= 36,
      tone: 'default-alive',
    },
  ];

  const histogram: RunwayHistogramBucket[] = bucketDefs.map((def) => {
    let count = 0;
    for (let i = 0; i < runwayValues.length; i++) {
      if (def.match(runwayValues[i])) count++;
    }
    return {
      id: def.id,
      label: def.label,
      count,
      probabilityPct: (count / iterations) * 100,
      tone: def.tone,
    };
  });

  return {
    iterations,
    fanSeries,
    histogram,
    defaultAliveProbabilityPct: (defaultAliveCount / iterations) * 100,
    survivalAtHorizonPct: (survivedHorizonCount / iterations) * 100,
    breakEvenWithinHorizonPct: (brokeEvenWithinHorizonCount / iterations) * 100,
    p10RunwayMonths,
    p50RunwayMonths,
    p90RunwayMonths,
    p10EndingCash: lastFan.p10,
    p50EndingCash: lastFan.p50,
    p90EndingCash: lastFan.p90,
    p10EndingMrr: percentile(sortedEndingMrr, 10),
    p50EndingMrr: percentile(sortedEndingMrr, 50),
    p90EndingMrr: percentile(sortedEndingMrr, 90),
  };
}
