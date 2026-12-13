export type Department = 'Engineering' | 'Sales' | 'Product' | 'Marketing' | 'Operations';

export interface PlannedHire {
  id: string;
  role: string;
  department: Department;
  startMonth: number; // 1-indexed month in projection
  annualSalary: number;
  burdenRate: number; // Legacy/fallback % benefits & payroll tax overhead
  customBurdenRate?: number | null; // Optional per-role override; null/undefined uses company payrollOverhead
  count: number;
  enabled: boolean;
}

export interface PayrollOverheadBreakdown {
  ficaTaxPct: number; // Employer FICA (Social Security + Medicare), e.g. 7.65%
  healthBenefitsPct: number; // Medical, dental, vision insurance, e.g. 8.5%
  retirement401kPct: number; // 401(k) match & fringe perks, e.g. 3.0%
  unemploymentCompPct: number; // FUTA/SUTA & workers' comp, e.g. 1.35%
}

export const DEFAULT_PAYROLL_OVERHEAD: PayrollOverheadBreakdown = {
  ficaTaxPct: 7.65,
  healthBenefitsPct: 8.5,
  retirement401kPct: 3.0,
  unemploymentCompPct: 1.35,
};

export interface FundraisingRound {
  id: string;
  name: string;
  month: number; // 1-indexed month when cash lands
  amount: number; // Net cash injected ($)
  dilutionPct: number; // Estimated equity dilution (%)
  enabled: boolean;
}

export interface ModelInputs {
  startingCash: number;
  startMonthIso: string; // e.g. "2027-01"
  horizonMonths: 18 | 24 | 36;
  startingMrr: number;
  mrrGrowthRate: number; // Monthly gross MRR growth %
  churnRate: number; // Monthly MRR churn %
  grossMargin: number; // %
  existingHeadcount: number;
  avgExistingMonthlyCost: number; // Avg. base monthly salary per existing team member (before overhead multiplier)
  payrollOverhead: PayrollOverheadBreakdown; // Company-wide payroll tax & benefits multiplier
  monthlyOpex: number; // Non-payroll monthly operating expenses
  arpa: number; // Average revenue per account per month
  cac: number; // Customer acquisition cost
  includeCacInBurn: boolean; // Whether to add implied CAC spend to monthly cash burn
  plannedHires: PlannedHire[];
  fundraisingRounds: FundraisingRound[];
}

export interface MonthlyProjection {
  monthIndex: number; // 1..N
  dateLabel: string; // "Jan 27"
  fullDateLabel: string; // "Jan 2027"
  startingMrr: number;
  newMrr: number;
  churnedMrr: number;
  netNewMrr: number;
  endingMrr: number;
  arr: number;
  cogs: number;
  grossProfit: number;
  existingPayroll: number;
  plannedHiresPayroll: number;
  totalPayroll: number;
  nonPayrollOpex: number;
  variableCacSpend: number;
  totalOpex: number;
  grossBurn: number;
  netCashFlow: number; // Positive = cash generating, Negative = burning cash (operational only)
  netBurn: number; // Positive number representing monthly cash burn (0 when profitable)
  fundraisingInflow: number; // Cash injected from enabled fundraising rounds this month
  fundraisingRoundNames: string[];
  startingCash: number;
  endingCash: number;
  headcount: number;
  newHiresCount: number;
  newHireRoles: string[];
  impliedNewCustomers: number;
  isBreakEvenMonth: boolean;
  isZeroCashMonth: boolean;
}

export interface UnitEconomicsSummary {
  ltv: number;
  ltvCacRatio: number;
  cacPaybackMonths: number;
  quickRatio: number;
  netMonthlyGrowthRate: number;
  annualizedChurnRate: number;
  burnMultiple: number | null;
  ruleOf40: number;
  grossMarginPerAccount: number;
  month1ImpliedNewCustomers: number;
  month1ImpliedCacSpend: number;
}

export interface RunwaySummary {
  months: MonthlyProjection[];
  extendedHorizonMonths: number;
  runwayMonths: number | null; // null means Default Alive (never runs out within 60 months and reaches cash flow positive)
  runwayStatus: 'default-alive' | 'healthy' | 'caution' | 'critical';
  zeroCashMonthIndex: number | null;
  zeroCashDateLabel: string | null;
  breakEvenMonthIndex: number | null;
  breakEvenDateLabel: string | null;
  breakEvenMrr: number | null;
  currentNetBurn: number;
  peakNetBurn: number;
  peakNetBurnMonthLabel: string;
  endingCashAtHorizon: number;
  endingMrrAtHorizon: number;
  endingHeadcountAtHorizon: number;
  totalPlannedHireCount: number;
  totalAnnualizedNewPayroll: number;
  payrollOverheadPct: number;
  payrollOverheadMultiplier: number;
  month1PayrollOverheadCost: number;
  totalFundraisingRaised: number;
  activeFundraisingCount: number;
  runwayMonthsWithoutFundraising: number | null;
  runwayExtensionMonths: number | null; // Additional runway months added by active fundraising rounds
  fundraisingAchievesDefaultAlive: boolean;
  lowestCashBalance: number;
  lowestCashMonthLabel: string;
  fundingGapToBreakEven: number; // > 0 if cash dips below 0 before reaching break-even
  unitEconomics: UnitEconomicsSummary;
}

const MONTH_NAMES: Record<'en' | 'ru', string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  ru: ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'],
};

export function getMonthLabels(
  startMonthIso: string,
  offsetZeroBased: number,
  locale: 'en' | 'ru' = 'en'
): { short: string; full: string } {
  const parts = startMonthIso.split('-');
  const baseYear = Number(parts[0]) || 2027;
  const baseMonth = (Number(parts[1]) || 1) - 1;
  const totalMonths = baseYear * 12 + baseMonth + offsetZeroBased;
  const year = Math.floor(totalMonths / 12);
  const monthIdx = ((totalMonths % 12) + 12) % 12;
  const shortYear = String(year).slice(-2);
  const names = MONTH_NAMES[locale] ?? MONTH_NAMES.en;
  return {
    short: `${names[monthIdx]} ${shortYear}`,
    full: `${names[monthIdx]} ${year}`,
  };
}

export function getTotalOverheadPct(overhead?: PayrollOverheadBreakdown): number {
  const o = overhead ?? DEFAULT_PAYROLL_OVERHEAD;
  return (
    Math.max(0, o.ficaTaxPct) +
    Math.max(0, o.healthBenefitsPct) +
    Math.max(0, o.retirement401kPct) +
    Math.max(0, o.unemploymentCompPct)
  );
}

export function getOverheadMultiplier(overhead?: PayrollOverheadBreakdown): number {
  return 1 + getTotalOverheadPct(overhead) / 100;
}

export function getHireEffectiveBurdenPct(hire: PlannedHire, globalOverheadPct?: number): number {
  if (hire.customBurdenRate !== undefined && hire.customBurdenRate !== null) {
    return Math.max(0, hire.customBurdenRate);
  }
  if (globalOverheadPct !== undefined) {
    return Math.max(0, globalOverheadPct);
  }
  return Math.max(0, hire.burdenRate);
}

export function getHireMonthlyBreakdown(
  hire: PlannedHire,
  globalOverheadPct?: number
): {
  baseMonthly: number;
  overheadMonthly: number;
  totalMonthly: number;
  effectiveBurdenPct: number;
} {
  const effectiveBurdenPct = getHireEffectiveBurdenPct(hire, globalOverheadPct);
  const baseMonthly = (hire.annualSalary / 12) * hire.count;
  const overheadMonthly = baseMonthly * (effectiveBurdenPct / 100);
  return {
    baseMonthly,
    overheadMonthly,
    totalMonthly: baseMonthly + overheadMonthly,
    effectiveBurdenPct,
  };
}

export function getHireMonthlyCost(hire: PlannedHire, globalOverheadPct?: number): number {
  return getHireMonthlyBreakdown(hire, globalOverheadPct).totalMonthly;
}

export function runFinancialModel(
  inputs: ModelInputs,
  skipBaselineCompare = false,
  locale: 'en' | 'ru' = 'en'
): RunwaySummary {
  const maxSimulationMonths = Math.max(60, inputs.horizonMonths);
  const allMonths: MonthlyProjection[] = [];
  const rounds = inputs.fundraisingRounds ?? [];
  const payrollOverheadPct = getTotalOverheadPct(inputs.payrollOverhead);
  const payrollOverheadMultiplier = 1 + payrollOverheadPct / 100;

  let currentCash = inputs.startingCash;
  let currentMrr = inputs.startingMrr;
  let zeroCashMonthIndex: number | null = null;
  let exactRunwayMonths: number | null = null;
  let breakEvenMonthIndex: number | null = null;
  let breakEvenDateLabel: string | null = null;
  let breakEvenMrr: number | null = null;

  for (let m = 1; m <= maxSimulationMonths; m++) {
    const labels = getMonthLabels(inputs.startMonthIso, m - 1, locale);
    const startingMrr = currentMrr;
    const newMrr = startingMrr * (inputs.mrrGrowthRate / 100);
    const churnedMrr = startingMrr * (inputs.churnRate / 100);
    const netNewMrr = newMrr - churnedMrr;
    const endingMrr = Math.max(0, startingMrr + netNewMrr);
    const arr = endingMrr * 12;

    const grossProfit = endingMrr * (inputs.grossMargin / 100);
    const cogs = endingMrr - grossProfit;

    const existingBasePayroll = inputs.existingHeadcount * inputs.avgExistingMonthlyCost;
    const existingPayroll = existingBasePayroll * payrollOverheadMultiplier;
    let plannedHiresPayroll = 0;
    let cumulativeNewHires = 0;
    let newHiresCount = 0;
    const newHireRoles: string[] = [];

    for (const hire of inputs.plannedHires) {
      if (!hire.enabled) continue;
      if (hire.startMonth <= m) {
        plannedHiresPayroll += getHireMonthlyCost(hire, payrollOverheadPct);
        cumulativeNewHires += hire.count;
      }
      if (hire.startMonth === m) {
        newHiresCount += hire.count;
        newHireRoles.push(hire.count > 1 ? `${hire.count}× ${hire.role}` : hire.role);
      }
    }

    let fundraisingInflow = 0;
    const fundraisingRoundNames: string[] = [];
    for (const round of rounds) {
      if (!round.enabled) continue;
      if (round.month === m && round.amount > 0) {
        fundraisingInflow += round.amount;
        fundraisingRoundNames.push(round.name);
      }
    }

    const totalPayroll = existingPayroll + plannedHiresPayroll;
    const nonPayrollOpex = inputs.monthlyOpex;
    const impliedNewCustomers = inputs.arpa > 0 ? newMrr / inputs.arpa : 0;
    const variableCacSpend = inputs.includeCacInBurn ? impliedNewCustomers * inputs.cac : 0;

    const totalOpex = totalPayroll + nonPayrollOpex + variableCacSpend;
    const grossBurn = totalOpex + cogs;
    const netCashFlow = grossProfit - totalOpex;
    const netBurn = Math.max(0, -netCashFlow);

    const startingCash = currentCash;
    const endingCash = startingCash + netCashFlow + fundraisingInflow;

    let isZeroCashMonth = false;
    if (zeroCashMonthIndex === null && endingCash <= 0) {
      zeroCashMonthIndex = m;
      isZeroCashMonth = true;
      if (startingCash <= 0) {
        exactRunwayMonths = 0;
      } else {
        const cashConsumed = startingCash - endingCash;
        const fraction = cashConsumed > 0 ? startingCash / cashConsumed : 0;
        exactRunwayMonths = Math.max(0, m - 1 + fraction);
      }
    }

    let isBreakEvenMonth = false;
    if (breakEvenMonthIndex === null && netCashFlow >= 0) {
      breakEvenMonthIndex = m;
      breakEvenDateLabel = labels.full;
      breakEvenMrr = endingMrr;
      isBreakEvenMonth = true;
    }

    allMonths.push({
      monthIndex: m,
      dateLabel: labels.short,
      fullDateLabel: labels.full,
      startingMrr,
      newMrr,
      churnedMrr,
      netNewMrr,
      endingMrr,
      arr,
      cogs,
      grossProfit,
      existingPayroll,
      plannedHiresPayroll,
      totalPayroll,
      nonPayrollOpex,
      variableCacSpend,
      totalOpex,
      grossBurn,
      netCashFlow,
      netBurn,
      fundraisingInflow,
      fundraisingRoundNames,
      startingCash,
      endingCash,
      headcount: inputs.existingHeadcount + cumulativeNewHires,
      newHiresCount,
      newHireRoles,
      impliedNewCustomers,
      isBreakEvenMonth,
      isZeroCashMonth,
    });

    currentCash = endingCash;
    currentMrr = endingMrr;
  }

  const visibleMonths = allMonths.slice(0, inputs.horizonMonths);
  const firstMonth = visibleMonths[0];
  const lastVisibleMonth = visibleMonths[visibleMonths.length - 1];

  // Peak burn within visible horizon
  let peakNetBurn = 0;
  let peakNetBurnMonthLabel = firstMonth.fullDateLabel;
  let lowestCashBalance = inputs.startingCash;
  let lowestCashMonthLabel = firstMonth.fullDateLabel;

  for (const row of visibleMonths) {
    if (row.netBurn > peakNetBurn) {
      peakNetBurn = row.netBurn;
      peakNetBurnMonthLabel = row.fullDateLabel;
    }
    if (row.endingCash < lowestCashBalance) {
      lowestCashBalance = row.endingCash;
      lowestCashMonthLabel = row.fullDateLabel;
    }
  }

  // Funding gap if startup reaches break-even after running out of cash
  let fundingGapToBreakEven = 0;
  if (breakEvenMonthIndex !== null) {
    let troughBeforeBreakEven = inputs.startingCash;
    for (let i = 0; i < breakEvenMonthIndex; i++) {
      if (allMonths[i].endingCash < troughBeforeBreakEven) {
        troughBeforeBreakEven = allMonths[i].endingCash;
      }
    }
    if (troughBeforeBreakEven < 0) {
      fundingGapToBreakEven = Math.abs(troughBeforeBreakEven);
    }
  }

  // Runway status classification
  let runwayStatus: RunwaySummary['runwayStatus'] = 'healthy';
  if (zeroCashMonthIndex === null && breakEvenMonthIndex !== null) {
    runwayStatus = 'default-alive';
  } else if (exactRunwayMonths !== null && exactRunwayMonths < 9) {
    runwayStatus = 'critical';
  } else if (exactRunwayMonths !== null && exactRunwayMonths < 15) {
    runwayStatus = 'caution';
  } else {
    runwayStatus = 'healthy';
  }

  const zeroCashDateLabel =
    zeroCashMonthIndex !== null ? allMonths[zeroCashMonthIndex - 1].fullDateLabel : null;

  // Unit economics calculations
  const grossMarginRatio = inputs.grossMargin / 100;
  const grossMarginPerAccount = inputs.arpa * grossMarginRatio;
  const ltv =
    inputs.churnRate > 0 ? grossMarginPerAccount / (inputs.churnRate / 100) : grossMarginPerAccount * 120;
  const ltvCacRatio = inputs.cac > 0 ? ltv / inputs.cac : 0;
  const cacPaybackMonths = grossMarginPerAccount > 0 ? inputs.cac / grossMarginPerAccount : 0;
  const quickRatio = inputs.churnRate > 0 ? inputs.mrrGrowthRate / inputs.churnRate : inputs.mrrGrowthRate > 0 ? 10 : 0;
  const netMonthlyGrowthRate = inputs.mrrGrowthRate - inputs.churnRate;
  const annualizedChurnRate = (1 - Math.pow(1 - inputs.churnRate / 100, 12)) * 100;

  // 12-month Burn Multiple = Total Net Burn (12m) / Net New ARR (12m)
  const first12 = allMonths.slice(0, 12);
  const netBurn12m = first12.reduce((sum, r) => sum + r.netBurn, 0);
  const netNewMrr12m = first12[first12.length - 1].endingMrr - inputs.startingMrr;
  const netNewArr12m = netNewMrr12m * 12;
  const burnMultiple =
    netBurn12m <= 0 ? 0 : netNewArr12m > 0 ? netBurn12m / netNewArr12m : null;

  // Rule of 40 at Month 12
  const month12 = first12[first12.length - 1];
  const yoyGrowthPct =
    inputs.startingMrr > 0 ? ((month12.endingMrr - inputs.startingMrr) / inputs.startingMrr) * 100 : 0;
  const month12CashMarginPct =
    month12.endingMrr > 0 ? (month12.netCashFlow / month12.endingMrr) * 100 : -100;
  const ruleOf40 = yoyGrowthPct + month12CashMarginPct;

  const activeHires = inputs.plannedHires.filter((h) => h.enabled);
  const totalPlannedHireCount = activeHires.reduce((sum, h) => sum + h.count, 0);
  const totalAnnualizedNewPayroll = activeHires.reduce(
    (sum, h) => sum + getHireMonthlyCost(h, payrollOverheadPct) * 12,
    0
  );

  const month1ExistingOverhead =
    inputs.existingHeadcount * inputs.avgExistingMonthlyCost * (payrollOverheadPct / 100);
  const month1HiresOverhead = activeHires
    .filter((h) => h.startMonth <= 1)
    .reduce((sum, h) => sum + getHireMonthlyBreakdown(h, payrollOverheadPct).overheadMonthly, 0);
  const month1PayrollOverheadCost = month1ExistingOverhead + month1HiresOverhead;

  const activeRounds = rounds.filter((r) => r.enabled && r.amount > 0);
  const totalFundraisingRaised = activeRounds.reduce((sum, r) => sum + r.amount, 0);
  const activeFundraisingCount = activeRounds.length;

  let runwayMonthsWithoutFundraising: number | null = exactRunwayMonths;
  let runwayExtensionMonths: number | null = null;
  let fundraisingAchievesDefaultAlive = false;

  if (!skipBaselineCompare && activeFundraisingCount > 0) {
    const withoutRaise = runFinancialModel({ ...inputs, fundraisingRounds: [] }, true, locale);
    runwayMonthsWithoutFundraising = withoutRaise.runwayMonths;
    if (runwayStatus === 'default-alive' && withoutRaise.runwayStatus !== 'default-alive') {
      fundraisingAchievesDefaultAlive = true;
    } else if (exactRunwayMonths !== null && withoutRaise.runwayMonths !== null) {
      runwayExtensionMonths = Math.max(0, exactRunwayMonths - withoutRaise.runwayMonths);
    } else if (exactRunwayMonths === null && withoutRaise.runwayMonths !== null) {
      runwayExtensionMonths = Math.max(0, maxSimulationMonths - withoutRaise.runwayMonths);
    }
  }

  return {
    months: visibleMonths,
    extendedHorizonMonths: maxSimulationMonths,
    runwayMonths: exactRunwayMonths,
    runwayStatus,
    zeroCashMonthIndex,
    zeroCashDateLabel,
    breakEvenMonthIndex,
    breakEvenDateLabel,
    breakEvenMrr,
    currentNetBurn: firstMonth.netBurn,
    peakNetBurn,
    peakNetBurnMonthLabel,
    endingCashAtHorizon: lastVisibleMonth.endingCash,
    endingMrrAtHorizon: lastVisibleMonth.endingMrr,
    endingHeadcountAtHorizon: lastVisibleMonth.headcount,
    totalPlannedHireCount,
    totalAnnualizedNewPayroll,
    payrollOverheadPct,
    payrollOverheadMultiplier,
    month1PayrollOverheadCost,
    totalFundraisingRaised,
    activeFundraisingCount,
    runwayMonthsWithoutFundraising,
    runwayExtensionMonths,
    fundraisingAchievesDefaultAlive,
    lowestCashBalance,
    lowestCashMonthLabel,
    fundingGapToBreakEven,
    unitEconomics: {
      ltv,
      ltvCacRatio,
      cacPaybackMonths,
      quickRatio,
      netMonthlyGrowthRate,
      annualizedChurnRate,
      burnMultiple,
      ruleOf40,
      grossMarginPerAccount,
      month1ImpliedNewCustomers: firstMonth.impliedNewCustomers,
      month1ImpliedCacSpend: firstMonth.impliedNewCustomers * inputs.cac,
    },
  };
}

export function formatCurrency(value: number, compact = false): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';

  if (compact) {
    if (abs >= 1_000_000) {
      return `${sign}$${(abs / 1_000_000).toFixed(abs >= 10_000_000 ? 1 : 2)}M`;
    }
    if (abs >= 1_000) {
      return `${sign}$${(abs / 1_000).toFixed(abs >= 100_000 ? 0 : 1)}k`;
    }
    return `${sign}$${Math.round(abs).toLocaleString('en-US')}`;
  }

  return `${sign}$${Math.round(abs).toLocaleString('en-US')}`;
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function exportLedgerCsv(
  summary: RunwaySummary,
  scenarioName: string,
  locale: 'en' | 'ru' = 'en'
): void {
  const headers =
    locale === 'ru'
      ? [
          'Месяц №',
          'Дата',
          'Штат',
          'Новые наймы',
          'Стартовый MRR',
          'Новый MRR',
          'Отток MRR',
          'Итог MRR',
          'ARR',
          'Валовая прибыль',
          'ФОТ (с налогами)',
          'Прочий OpEx',
          'Переменный CAC',
          'Валовый бёрн',
          'Чистый поток',
          'Приток от раунда',
          'Остаток кассы',
        ]
      : [
          'Month #',
          'Date',
          'Headcount',
          'New Hires',
          'Starting MRR',
          'New MRR',
          'Churned MRR',
          'Ending MRR',
          'ARR',
          'Gross Profit',
          'Payroll',
          'Non-Payroll OpEx',
          'Variable CAC Spend',
          'Total Burn (Gross)',
          'Net Cash Flow',
          'Fundraising Inflow',
          'Ending Cash',
        ];

  const rows = summary.months.map((m) => [
    m.monthIndex,
    m.fullDateLabel,
    m.headcount,
    m.newHiresCount,
    Math.round(m.startingMrr),
    Math.round(m.newMrr),
    Math.round(m.churnedMrr),
    Math.round(m.endingMrr),
    Math.round(m.arr),
    Math.round(m.grossProfit),
    Math.round(m.totalPayroll),
    Math.round(m.nonPayrollOpex),
    Math.round(m.variableCacSpend),
    Math.round(m.grossBurn),
    Math.round(m.netCashFlow),
    Math.round(m.fundraisingInflow),
    Math.round(m.endingCash),
  ]);

  const bom = locale === 'ru' ? '\uFEFF' : '';
  const csvContent =
    bom + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = scenarioName.toLowerCase().replace(/[^a-z0-9а-яё]+/gi, '-').replace(/^-|-$/g, '') || 'model';
  link.setAttribute('href', url);
  link.setAttribute('download', `runway-ledger-${slug}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
