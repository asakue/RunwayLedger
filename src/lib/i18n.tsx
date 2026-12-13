import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Department } from './finance';

export type Locale = 'en' | 'ru';

const LANG_STORAGE_KEY = 'runwayledger_lang_v1';

export function detectBrowserLocale(): Locale {
  if (typeof navigator === 'undefined') return 'en';
  const candidates: string[] = [];
  if (Array.isArray(navigator.languages)) {
    candidates.push(...navigator.languages);
  }
  if (navigator.language) {
    candidates.push(navigator.language);
  }
  for (const tag of candidates) {
    const lower = tag.toLowerCase();
    if (lower === 'ru' || lower.startsWith('ru-')) {
      return 'ru';
    }
    if (lower === 'en' || lower.startsWith('en-')) {
      return 'en';
    }
  }
  return 'en';
}

function loadInitialLocale(): Locale {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'ru') {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return detectBrowserLocale();
}

export interface Translations {
  metaTitle: string;
  nav: {
    overview: string;
    hiring: string;
    economics: string;
    ledger: string;
    exportCsv: string;
  };
  headings: {
    overview: string;
    hiring: string;
    economics: string;
    ledger: string;
    customModel: string;
    forecastMonths: (m: number) => string;
    endingHeadcount: (n: number) => string;
    plannedRaise: (amount: string) => string;
    comparingBaseline: string;
    compareScenarios: string;
    deterministicForecast: string;
    monteCarloSimulation: string;
    payrollLoad: (mult: string, pct: string) => string;
  };
  presets: Record<string, { label: string; shortLabel: string; description: string }>;
  departments: Record<Department, string>;
  sidebar: {
    scenarioModel: string;
    reset: string;
    compare: string;
    pinOverlay: string;
    clearPin: string;
    treasuryHorizon: string;
    cashSuffix: string;
    startingCash: string;
    startMonth: string;
    horizon: string;
    monthsShort: string;
    fundraisingRounds: string;
    addRound: string;
    cancel: string;
    injected: string;
    reachesDefaultAlive: string;
    moRunwayAdded: (m: string) => string;
    activeInModel: string;
    roundName: string;
    closingMonth: string;
    netCash: string;
    estDilution: string;
    addRaise: string;
    dilutionShort: string;
    fundraisingHint: string;
    revenueRetention: string;
    netMoM: string;
    startingMrr: string;
    grossMrrGrowth: string;
    monthlyMrrChurn: string;
    annualizedChurnHelper: (pct: string) => string;
    grossMargin: string;
    payrollBurnBase: string;
    currentHeadcount: string;
    avgBaseSalaryMo: string;
    payrollBaseHelper: (base: string, overhead: string, total: string) => string;
    payrollOverheadTitle: string;
    payrollOverheadSubtitle: string;
    fica: string;
    healthDental: string;
    retirement401k: string;
    futaSutaWc: string;
    overheadLean: string;
    overheadAvg: string;
    overheadRich: string;
    monthlyOpex: string;
    monthlyOpexHelper: string;
    unitEconomics: string;
    arpa: string;
    cac: string;
    includeCacLabel: string;
    moPrefix: string;
  };
  kpi: {
    cashRunway: string;
    defaultAlive: string;
    selfSustaining: string;
    healthyRunway: string;
    raiseWindow: string;
    criticalRunway: string;
    moUnit: string;
    zeroCashDate: string;
    cashTrough: string;
    includesRaise: (amt: string, detail: string) => string;
    bridgeNeeded: string;
    vsBaseline: (diff: string) => string;
    reachesDefaultAliveVs: (m: string) => string;
    losesDefaultAlive: string;
    breakEvenMonth: string;
    afterZeroCash: string;
    cashFlowPositive: string;
    unprofitable: string;
    beyond60m: string;
    monthNum: (n: number) => string;
    notReached5y: string;
    monthMrr: (h: number) => string;
    currentNetBurn: string;
    plannedHiresCount: (n: number) => string;
    noHiresPlanned: string;
    peakBurn: string;
    burnMultiple12m: string;
    ltvCacRatio: string;
    healthyBenchmark: string;
    tightBenchmark: string;
    belowTarget: string;
    cacPayback: string;
    quickRatio: string;
  };
  charts: {
    cashTitle: string;
    cashSubtitle: string;
    projectedCash: string;
    pinnedBaseline: string;
    fundraiseLegend: (amt: string) => string;
    breakEvenLegend: (date: string) => string;
    zeroCashLegend: (date: string) => string;
    breakEvenTag: string;
    zeroCashTag: string;
    endingCash: string;
    baselineCash: string;
    netCashFlow: string;
    fundraisingInflow: string;
    endingMrr: string;
    totalOpex: string;
    headcount: string;
    raiseClosed: string;
    hiresStarting: string;
    breakEvenReached: string;
    cashCrossesZero: string;
    burnTitle: string;
    burnSubtitle: string;
    mrrTitle: string;
    mrrSubtitle: string;
    burnTab: string;
    mrrTab: string;
    grossProfit: string;
    totalOpexLegend: string;
    netCashFlowLegend: string;
    newMrr: string;
    churnedMrr: string;
    payroll: string;
    nonPayrollOpex: string;
    variableCac: string;
    monthlySurplus: string;
    monthlyNetBurn: string;
    newMrrAdded: string;
    netNewMrr: string;
  };
  overviewSummary: {
    scheduledHires: string;
    activeHiresSummary: (n: number, cost: string) => string;
    manageHiringPlan: string;
    noActiveHires: string;
    startsMo: (m: number, date: string) => string;
    unitEconomicsHealth: string;
    unitEconomicsSubtitle: string;
    sensitivityMatrix: string;
    customerLtv: string;
    cacPayback: string;
    monthsWord: string;
    burnMultiple12m: string;
    monthArr: (h: number) => string;
  };
  monteCarlo: {
    title: string;
    subtitle: (g: string, gv: string, c: string, cv: string, n: string) => string;
    runsLabel: (n: number) => string;
    rerunTrials: string;
    growthVolLabel: string;
    churnVolLabel: string;
    growthVolHelper: (lo: string, hi: string) => string;
    churnVolHelper: (lo: string, hi: string) => string;
    survivalRate: (h: number) => string;
    highConfidence: string;
    moderateRisk: string;
    elevatedRisk: string;
    survivalDesc: (h: number) => string;
    defaultAliveProb: string;
    breakEvenWithin: (h: number, pct: string) => string;
    medianRunway: string;
    p10p90Spread: string;
    medianCash: (h: number) => string;
    p50Outcome: string;
    fanTitle: string;
    fanSubtitle: string;
    p50Median: string;
    p25p75Band: string;
    p10p90Band: string;
    p10Downside: string;
    p90Upside: string;
    deterministicBase: string;
    histTitle: string;
    histSubtitle: string;
    probabilityWord: string;
    trialsOf: (count: string, total: string) => string;
    runwayPrefix: string;
    bucketLabels: Record<string, string>;
  };
  hiring: {
    chartTitle: string;
    chartSubtitle: (existing: number, active: number, cost: string) => string;
    existingPayroll: string;
    plannedHiresPayroll: string;
    totalHeadcount: string;
    peopleUnit: string;
    scheduleTitle: string;
    scheduleSubtitle: (base: string, oh: string, total: string) => string;
    companyMultiplier: string;
    roleTitle: string;
    rolePlaceholder: string;
    department: string;
    startMonth: string;
    baseSalaryYr: string;
    loadPct: string;
    qty: string;
    add: string;
    all: string;
    rolesScheduled: (n: number) => string;
    emptyTitle: string;
    emptyDesc: string;
    addFirstHire: string;
    colActive: string;
    colRoleDept: string;
    colStartMonth: string;
    colQty: string;
    colAnnualBase: string;
    colTaxBenPct: string;
    colOverheadMo: string;
    colLoadedMo: string;
    resetToCompany: string;
  };
  economics: {
    title: string;
    subtitle: (arpa: string, cac: string, gm: number, churn: string) => string;
    mo1Customers: (c: string, spend: string) => string;
    ltvTitle: string;
    ltvAssessment: (gmPerAcct: string) => string;
    ltvCacTitle: string;
    ltvCacGood: string;
    ltvCacWarn: string;
    ltvCacBad: string;
    paybackTitle: string;
    paybackGood: string;
    paybackWarn: string;
    paybackBad: string;
    quickRatioTitle: string;
    quickGood: string;
    quickWarn: string;
    quickBad: string;
    burnMultTitle: string;
    burnMultFormula: string;
    burnMultNull: string;
    burnMultGood: string;
    burnMultWarn: string;
    burnMultBad: string;
    netCompoundingTitle: string;
    netCompoundingGood: string;
    netCompoundingWarn: string;
    netCompoundingBad: string;
    annualChurnTitle: string;
    annualChurnGood: string;
    annualChurnWarn: string;
    annualChurnBad: string;
    rule40Title: string;
    rule40Formula: string;
    rule40Good: string;
    rule40Warn: string;
    rule40Neutral: string;
    matrixTitle: string;
    matrixSubtitle: string;
    matrixHint: string;
    churnVsGrowth: string;
    churnSuffix: string;
    noBe: string;
    beMo: (m: number) => string;
  };
  ledger: {
    title: string;
    subtitle: (n: number) => string;
    searchPlaceholder: string;
    filterAll: string;
    filterBurning: string;
    filterProfitable: string;
    filterHiring: string;
    filterFundraising: string;
    downloadCsv: string;
    emptyTitle: string;
    emptyDesc: string;
    resetFilter: string;
    colMonth: string;
    colTeam: string;
    colEndingMrr: string;
    colGrossProfit: string;
    colPayroll: string;
    colOtherOpex: string;
    colNetCashFlow: string;
    colFundraising: string;
    colEndingCash: string;
  };
  compare: {
    title: string;
    subtitle: string;
    scenarioA: string;
    scenarioB: string;
    currentPrefix: (label: string) => string;
    currentDesc: string;
    trajectoryTitle: (metric: string, h: number) => string;
    directOverlay: (a: string, b: string) => string;
    tabCash: string;
    tabMrr: string;
    tabNetCashFlow: string;
    spreadLabel: string;
    colMetric: string;
    colVariance: string;
    rowRunway: string;
    rowBreakEven: string;
    rowFundraising: string;
    rowEndingCash: (h: number) => string;
    rowEndingMrr: (h: number) => string;
    rowPeakBurn: string;
    rowNetGrowth: string;
    rowLtvCac: string;
    rowBurnMult: string;
    rowEndingHeadcount: (h: number) => string;
    bothDefaultAlive: string;
    aDefaultAlive: string;
    bDefaultAlive: string;
    sameMonth: string;
    monthsEarlier: (n: number) => string;
    monthsLater: (n: number) => string;
    onlyABreaksEven: string;
    onlyBBreaksEven: string;
    neither60m: string;
    bootstrapped: string;
    roundsCount: (n: number) => string;
    footerHint: string;
    loadScenario: (label: string) => string;
    close: string;
    headsUnit: string;
  };
}

const EN: Translations = {
  metaTitle: 'RunwayLedger — Startup Runway & SaaS Unit-Economics Calculator',
  nav: {
    overview: 'Overview',
    hiring: 'Hiring Plan',
    economics: 'Unit Economics',
    ledger: 'Cash Ledger',
    exportCsv: 'Export CSV',
  },
  headings: {
    overview: 'Startup Runway & Cash Flow Forecast',
    hiring: 'Monthly Hiring Plan & Payroll Ramp',
    economics: 'SaaS Unit Economics & Sensitivity',
    ledger: 'Monthly Cash & P&L Statement',
    customModel: 'Custom Model',
    forecastMonths: (m) => `${m}-month forecast`,
    endingHeadcount: (n) => `${n} ending headcount`,
    plannedRaise: (amount) => `+${amount} planned raise`,
    comparingBaseline: 'Comparing against pinned baseline',
    compareScenarios: 'Compare Scenarios',
    deterministicForecast: 'Deterministic Forecast',
    monteCarloSimulation: 'Monte Carlo Simulation',
    payrollLoad: (mult, pct) => `Payroll load: ${mult}× (+${pct}%)`,
  },
  presets: {
    base: {
      label: 'Seed Base',
      shortLabel: 'Seed Base',
      description: 'Balanced hiring pace with 12% gross MoM MRR growth and 3.0% churn.',
    },
    conservative: {
      label: 'Conservative',
      shortLabel: 'Conservative',
      description: 'Capital-preserving plan with selective hiring, lower OpEx, and 8.5% MRR growth.',
    },
    aggressive: {
      label: 'Aggressive Growth',
      shortLabel: 'Aggressive',
      description: 'Front-loaded engineering and GTM expansion targeting 17% MoM MRR growth with a Series A raise.',
    },
  },
  departments: {
    Engineering: 'Engineering',
    Sales: 'Sales',
    Product: 'Product',
    Marketing: 'Marketing',
    Operations: 'Operations',
  },
  sidebar: {
    scenarioModel: 'Scenario Model',
    reset: 'Reset',
    compare: 'Compare',
    pinOverlay: 'Pin Overlay',
    clearPin: 'Clear Pin',
    treasuryHorizon: 'Treasury & Horizon',
    cashSuffix: 'cash',
    startingCash: 'Starting Cash',
    startMonth: 'Start Month',
    horizon: 'Horizon',
    monthsShort: 'm',
    fundraisingRounds: 'Fundraising Rounds',
    addRound: 'Add Round',
    cancel: 'Cancel',
    injected: 'injected',
    reachesDefaultAlive: 'Reaches Default Alive',
    moRunwayAdded: (m) => `+${m} mo runway`,
    activeInModel: 'Active in model',
    roundName: 'Round Name',
    closingMonth: 'Closing Month',
    netCash: 'Net Cash ($)',
    estDilution: 'Est. Dilution',
    addRaise: 'Add Raise',
    dilutionShort: 'dil.',
    fundraisingHint: 'Inject future equity or bridge capital at any month to model extended runway.',
    revenueRetention: 'Revenue & Retention',
    netMoM: 'net MoM',
    startingMrr: 'Starting MRR',
    grossMrrGrowth: 'Gross MRR Growth (MoM)',
    monthlyMrrChurn: 'Monthly MRR Churn',
    annualizedChurnHelper: (pct) => `Implies ${pct}% annualized churn`,
    grossMargin: 'Gross Margin',
    payrollBurnBase: 'Payroll & Burn Base',
    currentHeadcount: 'Current Team Headcount',
    avgBaseSalaryMo: 'Avg. Base Salary / Head (Mo)',
    payrollBaseHelper: (base, overhead, total) => `Base: ${base} + Overhead: ${overhead} = ${total}/mo`,
    payrollOverheadTitle: 'Payroll Tax & Benefits Overhead',
    payrollOverheadSubtitle: 'Applied to existing team & planned hires',
    fica: 'Employer FICA',
    healthDental: 'Health & Dental',
    retirement401k: '401(k) & Fringe',
    futaSutaWc: 'FUTA / SUTA / WC',
    overheadLean: 'Lean 15%',
    overheadAvg: 'US Avg 20.5%',
    overheadRich: 'Rich 26%',
    monthlyOpex: 'Monthly Non-Payroll OpEx',
    monthlyOpexHelper: 'Cloud hosting, SaaS stack, rent, legal & accounting',
    unitEconomics: 'Unit Economics',
    arpa: 'ARPA (Monthly / Account)',
    cac: 'CAC (Acquisition Cost)',
    includeCacLabel: 'Add variable CAC spend to monthly cash burn based on implied new customer acquisitions',
    moPrefix: 'Mo',
  },
  kpi: {
    cashRunway: 'Cash Runway',
    defaultAlive: 'Default Alive',
    selfSustaining: 'Self-sustaining',
    healthyRunway: 'Healthy runway',
    raiseWindow: 'Raise window',
    criticalRunway: 'Critical runway',
    moUnit: 'mo',
    zeroCashDate: 'Zero-cash date:',
    cashTrough: 'Cash trough:',
    includesRaise: (amt, detail) => `Includes ${amt} raise${detail ? ` ${detail}` : ''}`,
    bridgeNeeded: 'Bridge needed:',
    vsBaseline: (diff) => `${diff}m vs baseline`,
    reachesDefaultAliveVs: (m) => `Reaches Default Alive vs ${m}m`,
    losesDefaultAlive: 'Loses Default Alive status',
    breakEvenMonth: 'Break-Even Month',
    afterZeroCash: 'After zero-cash',
    cashFlowPositive: 'Cash-flow positive',
    unprofitable: 'Unprofitable',
    beyond60m: 'Beyond 60m',
    monthNum: (n) => `Month ${n}`,
    notReached5y: 'Not reached within 5-year model',
    monthMrr: (h) => `Month ${h} MRR:`,
    currentNetBurn: 'Current Net Burn',
    plannedHiresCount: (n) => `+${n} planned ${n === 1 ? 'hire' : 'hires'}`,
    noHiresPlanned: 'No hires planned',
    peakBurn: 'Peak burn:',
    burnMultiple12m: 'Burn multiple (12m):',
    ltvCacRatio: 'LTV : CAC Ratio',
    healthyBenchmark: 'Healthy (>3x)',
    tightBenchmark: 'Tight (1.5–3x)',
    belowTarget: 'Below target',
    cacPayback: 'CAC payback:',
    quickRatio: 'Quick ratio:',
  },
  charts: {
    cashTitle: 'Cash Balance & Runway Trajectory',
    cashSubtitle: 'Projected ending cash balance with fundraising injections, break-even, and zero-cash milestones',
    projectedCash: 'Projected Cash',
    pinnedBaseline: 'Pinned Baseline',
    fundraiseLegend: (amt) => `Fundraise (+${amt})`,
    breakEvenLegend: (date) => `Break-Even (${date})`,
    zeroCashLegend: (date) => `Zero Cash (${date})`,
    breakEvenTag: 'Break-Even',
    zeroCashTag: 'Zero Cash',
    endingCash: 'Ending Cash',
    baselineCash: 'Baseline Cash',
    netCashFlow: 'Net Cash Flow',
    fundraisingInflow: 'Fundraising Inflow',
    endingMrr: 'Ending MRR',
    totalOpex: 'Total OpEx',
    headcount: 'Headcount',
    raiseClosed: 'Raise closed:',
    hiresStarting: 'Hires starting:',
    breakEvenReached: 'Break-even milestone reached',
    cashCrossesZero: 'Cash balance crosses $0',
    burnTitle: 'Monthly Burn Rate & Cash Flow Drivers',
    burnSubtitle: 'Gross profit compared against total operating expenses and resulting net cash flow',
    mrrTitle: 'MRR Compounding, Additions & Churn',
    mrrSubtitle: 'Ending monthly recurring revenue with gross new additions and churn drag',
    burnTab: 'Burn & Cash Flow',
    mrrTab: 'MRR & Churn',
    grossProfit: 'Gross Profit',
    totalOpexLegend: 'Total OpEx (Payroll + Non-Payroll)',
    netCashFlowLegend: 'Net Cash Flow (Crosses $0 at Break-Even)',
    newMrr: 'New MRR',
    churnedMrr: 'Churned MRR',
    payroll: 'Payroll',
    nonPayrollOpex: 'Non-Payroll OpEx',
    variableCac: 'Variable CAC',
    monthlySurplus: 'Monthly Surplus',
    monthlyNetBurn: 'Monthly Net Burn',
    newMrrAdded: 'New MRR Added',
    netNewMrr: 'Net New MRR',
  },
  overviewSummary: {
    scheduledHires: 'Scheduled Hires',
    activeHiresSummary: (n, cost) =>
      `${n} active ${n === 1 ? 'hire' : 'hires'} · +${cost}/mo full ramp`,
    manageHiringPlan: 'Manage Hiring Plan',
    noActiveHires: 'No active hires scheduled. Open the Hiring Plan to model new roles by month.',
    startsMo: (m, date) => `Starts Mo ${m} (${date})`,
    unitEconomicsHealth: 'Unit Economics Health',
    unitEconomicsSubtitle: 'Acquisition efficiency, retention drag, and capital velocity',
    sensitivityMatrix: 'Sensitivity Matrix',
    customerLtv: 'Customer LTV',
    cacPayback: 'CAC Payback',
    monthsWord: 'months',
    burnMultiple12m: '12m Burn Multiple',
    monthArr: (h) => `Month-${h} ARR`,
  },
  monteCarlo: {
    title: 'Stochastic Volatility Parameters',
    subtitle: (g, gv, c, cv, n) =>
      `Samples monthly MRR growth (${g}% ± ${gv}%) and churn (${c}% ± ${cv}%) across ${n} independent paths`,
    runsLabel: (n) => `${n} runs`,
    rerunTrials: 'Re-run Trials',
    growthVolLabel: 'Revenue Growth Volatility (MoM Std Dev)',
    churnVolLabel: 'Monthly Churn Volatility (MoM Std Dev)',
    growthVolHelper: (lo, hi) => `68% of simulated months fall between ${lo}% and ${hi}% gross MoM growth.`,
    churnVolHelper: (lo, hi) => `68% of simulated months fall between ${lo}% and ${hi}% monthly churn.`,
    survivalRate: (h) => `Month-${h} Survival Rate`,
    highConfidence: 'High confidence',
    moderateRisk: 'Moderate risk',
    elevatedRisk: 'Elevated risk',
    survivalDesc: (h) => `Trials maintaining cash > $0 through Month ${h}`,
    defaultAliveProb: 'Default Alive Probability',
    breakEvenWithin: (h, pct) => `Break-even within ${h}m: ${pct}%`,
    medianRunway: 'Median Runway (P50)',
    p10p90Spread: 'P10–P90 spread',
    medianCash: (h) => `Median Cash (Mo ${h})`,
    p50Outcome: 'P50 outcome',
    fanTitle: 'Cash Balance Confidence Fan (P10 – P90)',
    fanSubtitle: 'Outer shaded band captures 80% of outcomes (P10–P90); inner band captures the interquartile 50% (P25–P75)',
    p50Median: 'P50 Median',
    p25p75Band: 'P25–P75 Band',
    p10p90Band: 'P10–P90 Band',
    p10Downside: 'P10 Downside',
    p90Upside: 'P90 (Upside)',
    deterministicBase: 'Deterministic Base',
    histTitle: 'Runway Probability Distribution',
    histSubtitle: 'Share of simulated paths exhausting cash in each runway band vs. reaching 36m+ or Default Alive',
    probabilityWord: 'probability',
    trialsOf: (c, t) => `${c} of ${t} trials`,
    runwayPrefix: 'Runway:',
    bucketLabels: {
      lt6: '< 6 mo',
      '6to9': '6–9 mo',
      '9to12': '9–12 mo',
      '12to15': '12–15 mo',
      '15to18': '15–18 mo',
      '18to24': '18–24 mo',
      '24to36': '24–36 mo',
      '36plus': '36m+ / Alive',
    },
  },
  hiring: {
    chartTitle: 'Headcount & Payroll Step-Up',
    chartSubtitle: (existing, active, cost) =>
      `Existing team (${existing}) plus ${active} active planned ${active === 1 ? 'hire' : 'hires'} · +${cost}/mo at full ramp`,
    existingPayroll: 'Existing Payroll',
    plannedHiresPayroll: 'Planned Hires Payroll',
    totalHeadcount: 'Total Headcount',
    peopleUnit: 'people',
    scheduleTitle: 'Planned Hires Schedule',
    scheduleSubtitle: (base, oh, total) => `Base ${base}/mo + Tax & Benefits ${oh}/mo = ${total}/mo at full ramp`,
    companyMultiplier: 'Company Overhead Multiplier:',
    roleTitle: 'Role Title',
    rolePlaceholder: 'e.g. Staff Backend Engineer',
    department: 'Department',
    startMonth: 'Start Month',
    baseSalaryYr: 'Base Salary ($/yr)',
    loadPct: 'Load %',
    qty: 'Qty',
    add: 'Add',
    all: 'All',
    rolesScheduled: (n) => `${n} ${n === 1 ? 'role' : 'roles'} scheduled`,
    emptyTitle: 'No planned hires in this view',
    emptyDesc: 'Add planned roles above to model how future engineering, sales, or product headcount changes your burn rate and zero-cash date.',
    addFirstHire: 'Add First Planned Hire',
    colActive: 'Active',
    colRoleDept: 'Role & Dept',
    colStartMonth: 'Start Month',
    colQty: 'Qty',
    colAnnualBase: 'Annual Base',
    colTaxBenPct: 'Tax & Ben. %',
    colOverheadMo: 'Overhead / Mo',
    colLoadedMo: 'Loaded / Mo',
    resetToCompany: 'Co.',
  },
  economics: {
    title: 'SaaS Unit Economics & Efficiency Benchmarks',
    subtitle: (arpa, cac, gm, churn) =>
      `Derived directly from ARPA (${arpa}), CAC (${cac}), ${gm}% gross margin, and ${churn}% monthly churn`,
    mo1Customers: (c, spend) => `Mo 1 Est. New Customers: ${c} · Implied CAC Spend: ${spend}`,
    ltvTitle: 'Customer Lifetime Value (LTV)',
    ltvAssessment: (gmPerAcct) => `${gmPerAcct} gross margin / account / mo`,
    ltvCacTitle: 'LTV : CAC Ratio',
    ltvCacGood: 'Healthy SaaS benchmark (≥ 3.0x)',
    ltvCacWarn: 'Tight unit economics (target ≥ 3.0x)',
    ltvCacBad: 'Below viable acquisition threshold (< 1.5x)',
    paybackTitle: 'CAC Payback Period',
    paybackGood: 'Capital efficient (≤ 12 months)',
    paybackWarn: 'Moderate payback (12–18 months)',
    paybackBad: 'Slow capital recovery (> 18 months)',
    quickRatioTitle: 'SaaS Quick Ratio',
    quickGood: 'Strong compounding efficiency (≥ 4.0x)',
    quickWarn: 'Steady growth velocity (2.0x–4.0x)',
    quickBad: 'High churn drag (< 2.0x)',
    burnMultTitle: '12-Month Burn Multiple',
    burnMultFormula: '12m Net Cash Burn / 12m Net New ARR',
    burnMultNull: 'Net new ARR is flat or negative',
    burnMultGood: 'Highly efficient burn (≤ 1.5x)',
    burnMultWarn: 'Acceptable seed burn (1.5x–2.5x)',
    burnMultBad: 'Elevated cash burn per ARR dollar (> 2.5x)',
    netCompoundingTitle: 'Net Monthly Compounding Rate',
    netCompoundingGood: 'Venture-scale trajectory (≥ 8% net MoM)',
    netCompoundingWarn: 'Positive net expansion',
    netCompoundingBad: 'Contracting revenue base',
    annualChurnTitle: 'Implied Annualized Churn',
    annualChurnGood: 'Resilient retention (≤ 20% / yr)',
    annualChurnWarn: 'Typical SMB churn band (20–35% / yr)',
    annualChurnBad: 'Severe retention leak (> 35% / yr)',
    rule40Title: 'Month-12 Rule of 40',
    rule40Formula: 'YoY MRR Growth % + Month-12 Cash Flow Margin %',
    rule40Good: 'Exceeds Rule of 40 benchmark',
    rule40Warn: 'Building toward efficiency benchmark',
    rule40Neutral: 'Heavy upfront investment phase',
    matrixTitle: 'Runway Sensitivity Matrix (Growth Rate vs. Monthly Churn)',
    matrixSubtitle: 'Click any cell to apply that MRR growth and churn combination directly to your live forecast',
    matrixHint: 'Rows: Monthly Churn · Columns: Gross MoM Growth',
    churnVsGrowth: 'Churn \\ Growth',
    churnSuffix: 'churn',
    noBe: 'No BE',
    beMo: (m) => `BE: Mo ${m}`,
  },
  ledger: {
    title: 'Monthly Cash & P&L Ledger',
    subtitle: (n) => `Complete month-by-month projection across ${n} months with milestone flags`,
    searchPlaceholder: 'Filter month or role...',
    filterAll: 'All',
    filterBurning: 'Burning',
    filterProfitable: 'Profitable',
    filterHiring: 'Hiring',
    filterFundraising: 'Fundraising',
    downloadCsv: 'Download CSV',
    emptyTitle: 'No months match the current filter',
    emptyDesc: 'Try clearing your search term or switching back to all projected months.',
    resetFilter: 'Reset Filter',
    colMonth: 'Month',
    colTeam: 'Team',
    colEndingMrr: 'Ending MRR',
    colGrossProfit: 'Gross Profit',
    colPayroll: 'Payroll',
    colOtherOpex: 'Other OpEx',
    colNetCashFlow: 'Net Cash Flow',
    colFundraising: 'Fundraising',
    colEndingCash: 'Ending Cash',
  },
  compare: {
    title: 'Side-by-Side Scenario Comparison',
    subtitle: 'Evaluate runway, break-even timing, fundraising impact, and unit economics across financial models',
    scenarioA: 'Scenario A',
    scenarioB: 'Scenario B',
    currentPrefix: (label) => `Current (${label})`,
    currentDesc: 'Your live workbench configuration with active hires and fundraising rounds.',
    trajectoryTitle: (metric, h) => `${metric} Trajectory (${h} Months)`,
    directOverlay: (a, b) => `Direct overlay of ${a} vs. ${b}`,
    tabCash: 'Cash Balance',
    tabMrr: 'MRR',
    tabNetCashFlow: 'Net Cash Flow',
    spreadLabel: 'Spread (A − B)',
    colMetric: 'Financial Metric',
    colVariance: 'Variance (A vs B)',
    rowRunway: 'Cash Runway',
    rowBreakEven: 'Break-Even Month',
    rowFundraising: 'Planned Fundraising',
    rowEndingCash: (h) => `Ending Cash (Mo ${h})`,
    rowEndingMrr: (h) => `Ending MRR / ARR (Mo ${h})`,
    rowPeakBurn: 'Peak Monthly Net Burn',
    rowNetGrowth: 'Net Monthly MRR Growth',
    rowLtvCac: 'LTV : CAC & Payback',
    rowBurnMult: '12-Month Burn Multiple',
    rowEndingHeadcount: (h) => `Ending Headcount (Mo ${h})`,
    bothDefaultAlive: 'Both Default Alive',
    aDefaultAlive: 'A reaches Default Alive',
    bDefaultAlive: 'B reaches Default Alive',
    sameMonth: 'Same month',
    monthsEarlier: (n) => `${n} mo earlier`,
    monthsLater: (n) => `${n} mo later`,
    onlyABreaksEven: 'Only A breaks even',
    onlyBBreaksEven: 'Only B breaks even',
    neither60m: 'Neither within 60m',
    bootstrapped: 'Bootstrapped / existing cash',
    roundsCount: (n) => `${n} ${n === 1 ? 'round' : 'rounds'}`,
    footerHint: 'Apply either model directly to your live workbench to customize hires, raises, or growth rates.',
    loadScenario: (label) => `Load ${label}`,
    close: 'Close',
    headsUnit: 'heads',
  },
};

const RU: Translations = {
  metaTitle: 'RunwayLedger — Калькулятор Runway и SaaS юнит-экономики',
  nav: {
    overview: 'Обзор',
    hiring: 'План найма',
    economics: 'Юнит-экономика',
    ledger: 'Денежный поток',
    exportCsv: 'Экспорт CSV',
  },
  headings: {
    overview: 'Прогноз Runway и денежного потока',
    hiring: 'План найма и динамика ФОТ',
    economics: 'SaaS юнит-экономика и чувствительность',
    ledger: 'Помесячный отчет ДДС и P&L',
    customModel: 'Пользовательская модель',
    forecastMonths: (m) => `горизонт ${m} мес.`,
    endingHeadcount: (n) => `команда к концу: ${n} чел.`,
    plannedRaise: (amount) => `+${amount} плановый раунд`,
    comparingBaseline: 'Сравнение с закрепленным базовым сценарием',
    compareScenarios: 'Сравнить сценарии',
    deterministicForecast: 'Базовый прогноз',
    monteCarloSimulation: 'Симуляция Монте-Карло',
    payrollLoad: (mult, pct) => `Нагрузка ФОТ: ${mult}× (+${pct}%)`,
  },
  presets: {
    base: {
      label: 'Базовый Seed',
      shortLabel: 'Базовый',
      description: 'Сбалансированный темп найма при росте MRR 12% в мес. и оттоке 3.0%.',
    },
    conservative: {
      label: 'Консервативный',
      shortLabel: 'Консерв.',
      description: 'Бережный расход капитала, точечный найм, низкий OpEx и рост MRR 8.5%.',
    },
    aggressive: {
      label: 'Агрессивный рост',
      shortLabel: 'Агрессив.',
      description: 'Ускоренное расширение разработки и продаж с ростом MRR 17% и раундом Series A.',
    },
  },
  departments: {
    Engineering: 'Разработка',
    Sales: 'Продажи',
    Product: 'Продукт',
    Marketing: 'Маркетинг',
    Operations: 'Операции',
  },
  sidebar: {
    scenarioModel: 'Сценарий модели',
    reset: 'Сброс',
    compare: 'Сравнить',
    pinOverlay: 'Закрепить',
    clearPin: 'Снять линию',
    treasuryHorizon: 'Касса и горизонт',
    cashSuffix: 'на счетах',
    startingCash: 'Стартовый капитал',
    startMonth: 'Месяц старта',
    horizon: 'Горизонт',
    monthsShort: 'м',
    fundraisingRounds: 'Раунды финансирования',
    addRound: 'Добавить',
    cancel: 'Отмена',
    injected: 'привлечено',
    reachesDefaultAlive: 'Выход в Default Alive',
    moRunwayAdded: (m) => `+${m} мес. запаса`,
    activeInModel: 'Активно в модели',
    roundName: 'Название раунда',
    closingMonth: 'Месяц закрытия',
    netCash: 'Сумма ($)',
    estDilution: 'Размытие',
    addRaise: 'Добавить раунд',
    dilutionShort: 'разм.',
    fundraisingHint: 'Добавьте будущие инвестиции в любой месяц, чтобы оценить продление Runway.',
    revenueRetention: 'Выручка и удержание',
    netMoM: 'чист. MoM',
    startingMrr: 'Стартовый MRR',
    grossMrrGrowth: 'Валовый рост MRR (MoM)',
    monthlyMrrChurn: 'Месячный отток (Churn)',
    annualizedChurnHelper: (pct) => `Годовой отток: ${pct}%`,
    grossMargin: 'Валовая маржа',
    payrollBurnBase: 'ФОТ и базовые расходы',
    currentHeadcount: 'Текущая команда (чел.)',
    avgBaseSalaryMo: 'Ср. оклад / чел. (в мес.)',
    payrollBaseHelper: (base, overhead, total) => `Оклады: ${base} + Налоги/бенефиты: ${overhead} = ${total}/мес`,
    payrollOverheadTitle: 'Налоги на ФОТ и бенефиты',
    payrollOverheadSubtitle: 'Применяется к текущей команде и новым наймам',
    fica: 'Соцвзносы / FICA',
    healthDental: 'ДМС / медицина',
    retirement401k: '401(k) и льготы',
    futaSutaWc: 'Страхование / UI',
    overheadLean: 'Мин. 15%',
    overheadAvg: 'Станд. 20.5%',
    overheadRich: 'Расш. 26%',
    monthlyOpex: 'Прочий OpEx (в мес.)',
    monthlyOpexHelper: 'Облако, сервисы, аренда, юристы и бухгалтерия',
    unitEconomics: 'Юнит-экономика',
    arpa: 'ARPA (выручка / клиент)',
    cac: 'CAC (стоимость привлечения)',
    includeCacLabel: 'Включать переменный бюджет CAC в ежемесячный бёрн пропорционально новым клиентам',
    moPrefix: 'Мес.',
  },
  kpi: {
    cashRunway: 'Запас хода (Runway)',
    defaultAlive: 'Default Alive',
    selfSustaining: 'Самоокупаемость',
    healthyRunway: 'Комфортный запас',
    raiseWindow: 'Пора готовить раунд',
    criticalRunway: 'Критический запас',
    moUnit: 'мес.',
    zeroCashDate: 'Кассовый разрыв:',
    cashTrough: 'Минимум кассы:',
    includesRaise: (amt, detail) => `С учетом раунда ${amt}${detail ? ` ${detail}` : ''}`,
    bridgeNeeded: 'Нужен бридж:',
    vsBaseline: (diff) => `${diff} мес. к базовому`,
    reachesDefaultAliveVs: (m) => `Выход в Default Alive vs ${m} мес.`,
    losesDefaultAlive: 'Потеря статуса Default Alive',
    breakEvenMonth: 'Точка безубыточности',
    afterZeroCash: 'После кассового разрыва',
    cashFlowPositive: 'Положительный поток',
    unprofitable: 'Убыточно',
    beyond60m: 'Более 60 мес.',
    monthNum: (n) => `${n}-й месяц`,
    notReached5y: 'Не достигается за 5 лет',
    monthMrr: (h) => `MRR в ${h}-й мес.:`,
    currentNetBurn: 'Текущий Net Burn',
    plannedHiresCount: (n) => `+${n} плановых наймов`,
    noHiresPlanned: 'Найм не запланирован',
    peakBurn: 'Пик бёрна:',
    burnMultiple12m: 'Burn Multiple (12м):',
    ltvCacRatio: 'Отношение LTV : CAC',
    healthyBenchmark: 'Норма (>3x)',
    tightBenchmark: 'На грани (1.5–3x)',
    belowTarget: 'Ниже нормы',
    cacPayback: 'Окупаемость CAC:',
    quickRatio: 'Quick Ratio:',
  },
  charts: {
    cashTitle: 'Траектория остатка денежных средств',
    cashSubtitle: 'Прогноз кассы с учетом раундов финансирования, точки безубыточности и даты обнуления',
    projectedCash: 'Прогноз кассы',
    pinnedBaseline: 'Закрепленная база',
    fundraiseLegend: (amt) => `Раунд (+${amt})`,
    breakEvenLegend: (date) => `Безубыточность (${date})`,
    zeroCashLegend: (date) => `Ноль в кассе (${date})`,
    breakEvenTag: 'Безубыточность',
    zeroCashTag: 'Ноль в кассе',
    endingCash: 'Остаток кассы',
    baselineCash: 'Базовый сценарий',
    netCashFlow: 'Чистый поток (OCF)',
    fundraisingInflow: 'Приток от раунда',
    endingMrr: 'MRR на конец мес.',
    totalOpex: 'Всего OpEx',
    headcount: 'Команда',
    raiseClosed: 'Закрыт раунд:',
    hiresStarting: 'Выходят сотрудники:',
    breakEvenReached: 'Достигнута точка безубыточности',
    cashCrossesZero: 'Остаток кассы опускается ниже $0',
    burnTitle: 'Помесячный бёрн и структура денежного потока',
    burnSubtitle: 'Валовая прибыль против операционных расходов и итоговый чистый денежный поток',
    mrrTitle: 'Динамика MRR: приток и отток',
    mrrSubtitle: 'Итоговый MRR с разбивкой на новую выручку и потери от оттока (Churn)',
    burnTab: 'Бёрн и поток',
    mrrTab: 'MRR и отток',
    grossProfit: 'Валовая прибыль',
    totalOpexLegend: 'Всего OpEx (ФОТ + прочие)',
    netCashFlowLegend: 'Чистый денежный поток (пересекает $0 в точке безубыточности)',
    newMrr: 'Новый MRR',
    churnedMrr: 'Отток MRR',
    payroll: 'ФОТ (с налогами)',
    nonPayrollOpex: 'Прочий OpEx',
    variableCac: 'Переменный CAC',
    monthlySurplus: 'Месячный профицит',
    monthlyNetBurn: 'Месячный Net Burn',
    newMrrAdded: 'Добавлено MRR',
    netNewMrr: 'Чистый прирост MRR',
  },
  overviewSummary: {
    scheduledHires: 'Запланированный найм',
    activeHiresSummary: (n, cost) => `${n} активных позиций · +${cost}/мес при полном штате`,
    manageHiringPlan: 'Управлять наймом',
    noActiveHires: 'Нет активных плановых наймов. Откройте «План найма», чтобы добавить роли по месяцам.',
    startsMo: (m, date) => `Старт: мес. ${m} (${date})`,
    unitEconomicsHealth: 'Показатели юнит-экономики',
    unitEconomicsSubtitle: 'Эффективность привлечения, отток и отдача на капитал',
    sensitivityMatrix: 'Матрица чувствительности',
    customerLtv: 'LTV клиента',
    cacPayback: 'Окупаемость CAC',
    monthsWord: 'мес.',
    burnMultiple12m: 'Burn Multiple (12м)',
    monthArr: (h) => `ARR на ${h}-й мес.`,
  },
  monteCarlo: {
    title: 'Параметры волатильности Монте-Карло',
    subtitle: (g, gv, c, cv, n) =>
      `Случайное моделирование роста MRR (${g}% ± ${gv}%) и оттока (${c}% ± ${cv}%) по ${n} независимым траекториям`,
    runsLabel: (n) => `${n} прог.`,
    rerunTrials: 'Пересчитать',
    growthVolLabel: 'Волатильность роста выручки (ст. откл. MoM)',
    churnVolLabel: 'Волатильность оттока (ст. откл. MoM)',
    growthVolHelper: (lo, hi) => `68% смоделированных месяцев лежат в диапазоне от ${lo}% до ${hi}% роста MRR.`,
    churnVolHelper: (lo, hi) => `68% смоделированных месяцев лежат в диапазоне от ${lo}% до ${hi}% оттока.`,
    survivalRate: (h) => `Выживаемость к ${h}-му мес.`,
    highConfidence: 'Высокая надежность',
    moderateRisk: 'Умеренный риск',
    elevatedRisk: 'Высокий риск',
    survivalDesc: (h) => `Доля сценариев с кассой > $0 на протяжении ${h} мес.`,
    defaultAliveProb: 'Вероятность Default Alive',
    breakEvenWithin: (h, pct) => `Безубыточность за ${h}м: ${pct}%`,
    medianRunway: 'Медианный Runway (P50)',
    p10p90Spread: 'Разброс P10–P90',
    medianCash: (h) => `Медиана кассы (мес. ${h})`,
    p50Outcome: 'Исход P50',
    fanTitle: 'Доверительный коридор кассы (P10 – P90)',
    fanSubtitle: 'Внешняя область охватывает 80% сценариев (P10–P90); внутренняя — центральные 50% (P25–P75)',
    p50Median: 'P50 Медиана',
    p25p75Band: 'Коридор P25–P75',
    p10p90Band: 'Коридор P10–P90',
    p10Downside: 'P10 Пессимистичный',
    p90Upside: 'P90 (Оптимистичный)',
    deterministicBase: 'Базовый расчет',
    histTitle: 'Распределение вероятностей Runway',
    histSubtitle: 'Доля сценариев по длительности запаса хода до кассового разрыва или выхода в Default Alive',
    probabilityWord: 'вероятность',
    trialsOf: (c, t) => `${c} из ${t} сценариев`,
    runwayPrefix: 'Runway:',
    bucketLabels: {
      lt6: '< 6 мес.',
      '6to9': '6–9 мес.',
      '9to12': '9–12 мес.',
      '12to15': '12–15 мес.',
      '15to18': '15–18 мес.',
      '18to24': '18–24 мес.',
      '24to36': '24–36 мес.',
      '36plus': '36м+ / Alive',
    },
  },
  hiring: {
    chartTitle: 'Динамика штата и роста ФОТ',
    chartSubtitle: (existing, active, cost) =>
      `Текущая команда (${existing}) и ${active} плановых наймов · +${cost}/мес на полном штате`,
    existingPayroll: 'Текущий ФОТ',
    plannedHiresPayroll: 'ФОТ новых наймов',
    totalHeadcount: 'Численность',
    peopleUnit: 'чел.',
    scheduleTitle: 'График планового найма',
    scheduleSubtitle: (base, oh, total) => `Оклады ${base}/мес + налоги/бенефиты ${oh}/мес = ${total}/мес`,
    companyMultiplier: 'Коэффициент нагрузки ФОТ:',
    roleTitle: 'Должность',
    rolePlaceholder: 'напр. Senior Backend Engineer',
    department: 'Отдел',
    startMonth: 'Месяц старта',
    baseSalaryYr: 'Оклад ($/год)',
    loadPct: 'Нагрузка %',
    qty: 'Кол-во',
    add: 'Добавить',
    all: 'Все',
    rolesScheduled: (n) => `запланировано ролей: ${n}`,
    emptyTitle: 'Нет плановых наймов в этом фильтре',
    emptyDesc: 'Добавьте планируемые роли выше, чтобы увидеть влияние расширения команды на бёрн и дату обнуления кассы.',
    addFirstHire: 'Добавить первый найм',
    colActive: 'Вкл.',
    colRoleDept: 'Роль и отдел',
    colStartMonth: 'Месяц старта',
    colQty: 'Кол.',
    colAnnualBase: 'Оклад / год',
    colTaxBenPct: 'Нагрузка %',
    colOverheadMo: 'Налоги / мес',
    colLoadedMo: 'Итого / мес',
    resetToCompany: 'Общ.',
  },
  economics: {
    title: 'Метрики и бенчмарки SaaS юнит-экономики',
    subtitle: (arpa, cac, gm, churn) =>
      `Рассчитано из ARPA (${arpa}), CAC (${cac}), маржинальности ${gm}% и оттока ${churn}% в мес.`,
    mo1Customers: (c, spend) => `Мес. 1 — новых клиентов: ${c} · расчетный бюджет CAC: ${spend}`,
    ltvTitle: 'Пожизненная ценность клиента (LTV)',
    ltvAssessment: (gmPerAcct) => `${gmPerAcct} валовой прибыли / клиент / мес`,
    ltvCacTitle: 'Отношение LTV : CAC',
    ltvCacGood: 'Здоровый SaaS-бенчмарк (≥ 3.0x)',
    ltvCacWarn: 'Напряженная экономика (цель ≥ 3.0x)',
    ltvCacBad: 'Ниже порога окупаемости (< 1.5x)',
    paybackTitle: 'Срок окупаемости CAC',
    paybackGood: 'Высокая эффективность (≤ 12 мес.)',
    paybackWarn: 'Умеренная окупаемость (12–18 мес.)',
    paybackBad: 'Медленный возврат капитала (> 18 мес.)',
    quickRatioTitle: 'SaaS Quick Ratio',
    quickGood: 'Сильный чистый рост (≥ 4.0x)',
    quickWarn: 'Стабильный темп роста (2.0x–4.0x)',
    quickBad: 'Высокое давление оттока (< 2.0x)',
    burnMultTitle: 'Burn Multiple за 12 мес.',
    burnMultFormula: 'Чистый бёрн (12м) / Чистый новый ARR (12м)',
    burnMultNull: 'Чистый прирост ARR нулевой или отрицательный',
    burnMultGood: 'Высокоэффективный расход (≤ 1.5x)',
    burnMultWarn: 'Приемлемо для Seed-стадии (1.5x–2.5x)',
    burnMultBad: 'Повышенный бёрн на доллар ARR (> 2.5x)',
    netCompoundingTitle: 'Чистый месячный темп роста',
    netCompoundingGood: 'Венчурная траектория (≥ 8% чист. MoM)',
    netCompoundingWarn: 'Положительный чистый рост',
    netCompoundingBad: 'Сокращение выручки',
    annualChurnTitle: 'Годовой отток (Annualized Churn)',
    annualChurnGood: 'Сильное удержание (≤ 20% / год)',
    annualChurnWarn: 'Типичный диапазон SMB (20–35% / год)',
    annualChurnBad: 'Критическая потеря базы (> 35% / год)',
    rule40Title: 'Правило 40 (на 12-й месяц)',
    rule40Formula: 'Годовой рост MRR % + Маржа денежного потока (12м) %',
    rule40Good: 'Превышает бенчмарк Правила 40',
    rule40Warn: 'Приближение к целевой эффективности',
    rule40Neutral: 'Фаза активных инвестиций в рост',
    matrixTitle: 'Матрица чувствительности Runway (Рост vs. Отток)',
    matrixSubtitle: 'Нажмите на любую ячейку, чтобы применить эту пару роста и оттока к текущей модели',
    matrixHint: 'Строки: месячный отток · Столбцы: валовый рост MoM',
    churnVsGrowth: 'Отток \\ Рост',
    churnSuffix: 'отток',
    noBe: 'Без БУ',
    beMo: (m) => `БУ: м.${m}`,
  },
  ledger: {
    title: 'Помесячный денежный поток и P&L',
    subtitle: (n) => `Подробный прогноз на ${n} месяцев с отметками ключевых событий`,
    searchPlaceholder: 'Месяц или роль...',
    filterAll: 'Все',
    filterBurning: 'Бёрн',
    filterProfitable: 'Профицит',
    filterHiring: 'Найм',
    filterFundraising: 'Раунды',
    downloadCsv: 'Скачать CSV',
    emptyTitle: 'Нет месяцев по выбранному фильтру',
    emptyDesc: 'Очистите строку поиска или переключитесь на отображение всех месяцев.',
    resetFilter: 'Сбросить фильтр',
    colMonth: 'Месяц',
    colTeam: 'Штат',
    colEndingMrr: 'Итог MRR',
    colGrossProfit: 'Вал. прибыль',
    colPayroll: 'ФОТ',
    colOtherOpex: 'Проч. OpEx',
    colNetCashFlow: 'Чистый поток',
    colFundraising: 'Раунды',
    colEndingCash: 'Остаток кассы',
  },
  compare: {
    title: 'Сравнение сценариев',
    subtitle: 'Сопоставьте запас хода, точку безубыточности, влияние раундов и юнит-экономику двух моделей',
    scenarioA: 'Сценарий A',
    scenarioB: 'Сценарий B',
    currentPrefix: (label) => `Текущий (${label})`,
    currentDesc: 'Ваша текущая модель в калькуляторе с учетом всех наймов и раундов.',
    trajectoryTitle: (metric, h) => `Динамика: ${metric} (${h} мес.)`,
    directOverlay: (a, b) => `Прямое сравнение: ${a} vs. ${b}`,
    tabCash: 'Остаток кассы',
    tabMrr: 'MRR',
    tabNetCashFlow: 'Чистый поток',
    spreadLabel: 'Разница (A − B)',
    colMetric: 'Финансовый показатель',
    colVariance: 'Разница (A vs B)',
    rowRunway: 'Запас хода (Runway)',
    rowBreakEven: 'Точка безубыточности',
    rowFundraising: 'Плановые инвестиции',
    rowEndingCash: (h) => `Остаток кассы (мес. ${h})`,
    rowEndingMrr: (h) => `MRR / ARR (мес. ${h})`,
    rowPeakBurn: 'Пиковый месячный бёрн',
    rowNetGrowth: 'Чистый рост MRR (MoM)',
    rowLtvCac: 'LTV : CAC и окупаемость',
    rowBurnMult: 'Burn Multiple (12 мес.)',
    rowEndingHeadcount: (h) => `Команда к ${h}-му мес.`,
    bothDefaultAlive: 'Оба Default Alive',
    aDefaultAlive: 'A выходит в Default Alive',
    bDefaultAlive: 'B выходит в Default Alive',
    sameMonth: 'В один месяц',
    monthsEarlier: (n) => `на ${n} м. раньше`,
    monthsLater: (n) => `на ${n} м. позже`,
    onlyABreaksEven: 'Только A выходит в плюс',
    onlyBBreaksEven: 'Только B выходит в плюс',
    neither60m: 'Ни один за 60 мес.',
    bootstrapped: 'Без внешних раундов',
    roundsCount: (n) => `раундов: ${n}`,
    footerHint: 'Загрузите любой из сценариев в основную модель для дальнейшей настройки.',
    loadScenario: (label) => `Загрузить «${label}»`,
    close: 'Закрыть',
    headsUnit: 'чел.',
  },
};

const DICTIONARIES: Record<Locale, Translations> = {
  en: EN,
  ru: RU,
};

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: Translations;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => loadInitialLocale());

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  };

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = DICTIONARIES[locale].metaTitle;
  }, [locale]);

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      t: DICTIONARIES[locale],
    }),
    [locale]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
