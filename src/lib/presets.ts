import { DEFAULT_PAYROLL_OVERHEAD, Department, ModelInputs, PlannedHire } from './finance';

export interface ScenarioPreset {
  id: string;
  label: string;
  description: string;
  inputs: ModelInputs;
}

const DEFAULT_START_MONTH = '2027-01';

const BASE_HIRES: PlannedHire[] = [
  {
    id: 'hire-1',
    role: 'Senior Full-Stack Engineer',
    department: 'Engineering',
    startMonth: 2,
    annualSalary: 165000,
    burdenRate: 20,
    count: 1,
    enabled: true,
  },
  {
    id: 'hire-2',
    role: 'Account Executive',
    department: 'Sales',
    startMonth: 4,
    annualSalary: 130000,
    burdenRate: 20,
    count: 1,
    enabled: true,
  },
  {
    id: 'hire-3',
    role: 'Product Designer',
    department: 'Product',
    startMonth: 6,
    annualSalary: 145000,
    burdenRate: 20,
    count: 1,
    enabled: true,
  },
  {
    id: 'hire-4',
    role: 'Infrastructure Engineer',
    department: 'Engineering',
    startMonth: 9,
    annualSalary: 175000,
    burdenRate: 20,
    count: 1,
    enabled: true,
  },
  {
    id: 'hire-5',
    role: 'Enterprise AE',
    department: 'Sales',
    startMonth: 11,
    annualSalary: 145000,
    burdenRate: 20,
    count: 2,
    enabled: true,
  },
];

export interface FundraisingTemplate {
  name: string;
  amount: number;
  dilutionPct: number;
  defaultMonth: number;
}

export const FUNDRAISING_TEMPLATES: FundraisingTemplate[] = [
  { name: 'Bridge Round', amount: 500000, dilutionPct: 6, defaultMonth: 8 },
  { name: 'Seed Extension', amount: 1500000, dilutionPct: 12, defaultMonth: 10 },
  { name: 'Series A', amount: 5000000, dilutionPct: 20, defaultMonth: 14 },
];

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'base',
    label: 'Seed Base',
    description: 'Balanced hiring pace with 12% gross MoM MRR growth and 3.0% churn.',
    inputs: {
      startingCash: 1350000,
      startMonthIso: DEFAULT_START_MONTH,
      horizonMonths: 24,
      startingMrr: 32000,
      mrrGrowthRate: 12.0,
      churnRate: 3.0,
      grossMargin: 82,
      existingHeadcount: 6,
      avgExistingMonthlyCost: 9200,
      payrollOverhead: { ...DEFAULT_PAYROLL_OVERHEAD },
      monthlyOpex: 16500,
      arpa: 380,
      cac: 2900,
      includeCacInBurn: false,
      plannedHires: BASE_HIRES,
      fundraisingRounds: [
        {
          id: 'round-base-1',
          name: 'Seed Extension',
          month: 12,
          amount: 1500000,
          dilutionPct: 12,
          enabled: false,
        },
      ],
    },
  },
  {
    id: 'conservative',
    label: 'Conservative',
    description: 'Capital-preserving plan with selective hiring, lower OpEx, and 8.5% MRR growth.',
    inputs: {
      startingCash: 1350000,
      startMonthIso: DEFAULT_START_MONTH,
      horizonMonths: 24,
      startingMrr: 32000,
      mrrGrowthRate: 8.5,
      churnRate: 3.4,
      grossMargin: 80,
      existingHeadcount: 6,
      avgExistingMonthlyCost: 8800,
      payrollOverhead: {
        ficaTaxPct: 7.65,
        healthBenefitsPct: 7.5,
        retirement401kPct: 2.0,
        unemploymentCompPct: 1.35,
      },
      monthlyOpex: 12000,
      arpa: 380,
      cac: 3100,
      includeCacInBurn: false,
      plannedHires: [
        {
          id: 'lean-1',
          role: 'Senior Full-Stack Engineer',
          department: 'Engineering',
          startMonth: 3,
          annualSalary: 160000,
          burdenRate: 18.5,
          count: 1,
          enabled: true,
        },
        {
          id: 'lean-2',
          role: 'Account Executive',
          department: 'Sales',
          startMonth: 8,
          annualSalary: 125000,
          burdenRate: 18.5,
          count: 1,
          enabled: true,
        },
      ],
      fundraisingRounds: [],
    },
  },
  {
    id: 'aggressive',
    label: 'Aggressive Growth',
    description: 'Front-loaded engineering and GTM expansion targeting 17% MoM MRR growth with a Series A raise.',
    inputs: {
      startingCash: 1350000,
      startMonthIso: DEFAULT_START_MONTH,
      horizonMonths: 24,
      startingMrr: 32000,
      mrrGrowthRate: 17.0,
      churnRate: 2.5,
      grossMargin: 84,
      existingHeadcount: 6,
      avgExistingMonthlyCost: 9600,
      payrollOverhead: {
        ficaTaxPct: 7.65,
        healthBenefitsPct: 9.5,
        retirement401kPct: 4.0,
        unemploymentCompPct: 1.35,
      },
      monthlyOpex: 24000,
      arpa: 480,
      cac: 3600,
      includeCacInBurn: true,
      plannedHires: [
        {
          id: 'agg-1',
          role: 'Staff Backend Engineer',
          department: 'Engineering',
          startMonth: 2,
          annualSalary: 185000,
          burdenRate: 22,
          count: 2,
          enabled: true,
        },
        {
          id: 'agg-2',
          role: 'Account Executive',
          department: 'Sales',
          startMonth: 3,
          annualSalary: 135000,
          burdenRate: 20,
          count: 2,
          enabled: true,
        },
        {
          id: 'agg-3',
          role: 'Growth Marketing Lead',
          department: 'Marketing',
          startMonth: 4,
          annualSalary: 150000,
          burdenRate: 20,
          count: 1,
          enabled: true,
        },
        {
          id: 'agg-4',
          role: 'Product Manager',
          department: 'Product',
          startMonth: 6,
          annualSalary: 160000,
          burdenRate: 20,
          count: 1,
          enabled: true,
        },
        {
          id: 'agg-5',
          role: 'Enterprise AE',
          department: 'Sales',
          startMonth: 9,
          annualSalary: 145000,
          burdenRate: 20,
          count: 3,
          enabled: true,
        },
      ],
      fundraisingRounds: [
        {
          id: 'round-agg-1',
          name: 'Series A',
          month: 8,
          amount: 4500000,
          dilutionPct: 20,
          enabled: true,
        },
      ],
    },
  },
];

export const ROLE_TEMPLATES: Array<{
  role: string;
  department: Department;
  annualSalary: number;
  burdenRate: number;
}> = [
  { role: 'Senior Engineer', department: 'Engineering', annualSalary: 165000, burdenRate: 20 },
  { role: 'Account Executive', department: 'Sales', annualSalary: 130000, burdenRate: 20 },
  { role: 'Product Designer', department: 'Product', annualSalary: 145000, burdenRate: 20 },
  { role: 'Growth Marketer', department: 'Marketing', annualSalary: 135000, burdenRate: 20 },
  { role: 'Operations Lead', department: 'Operations', annualSalary: 115000, burdenRate: 18 },
];

export const STORAGE_KEY = 'runwayledger_state_v1';
export const BASELINE_STORAGE_KEY = 'runwayledger_baseline_v1';
