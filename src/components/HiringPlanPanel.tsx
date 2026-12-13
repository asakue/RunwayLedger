import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  DEFAULT_PAYROLL_OVERHEAD,
  Department,
  ModelInputs,
  PlannedHire,
  RunwaySummary,
  formatCurrency,
  getHireMonthlyBreakdown,
  getHireMonthlyCost,
  getMonthLabels,
  getTotalOverheadPct,
} from '../lib/finance';
import { ROLE_TEMPLATES } from '../lib/presets';
import { useI18n } from '../lib/i18n';

interface HiringPlanPanelProps {
  inputs: ModelInputs;
  summary: RunwaySummary;
  onChangeHires: (nextHires: PlannedHire[]) => void;
}

const DEPARTMENTS: Department[] = ['Engineering', 'Sales', 'Product', 'Marketing', 'Operations'];

export function HiringPlanPanel({ inputs, summary, onChangeHires }: HiringPlanPanelProps) {
  const { locale, t } = useI18n();
  const [role, setRole] = useState('');
  const [department, setDepartment] = useState<Department>('Engineering');
  const [startMonth, setStartMonth] = useState<number>(3);
  const [annualSalary, setAnnualSalary] = useState<number>(155000);
  const [customLoadInput, setCustomLoadInput] = useState<string>('');
  const [count, setCount] = useState<number>(1);
  const [deptFilter, setDeptFilter] = useState<'All' | Department>('All');

  const overhead = inputs.payrollOverhead ?? DEFAULT_PAYROLL_OVERHEAD;
  const globalOverheadPct = getTotalOverheadPct(overhead);
  const globalMultiplier = 1 + globalOverheadPct / 100;

  const monthOptions = Array.from({ length: inputs.horizonMonths }, (_, i) => {
    const num = i + 1;
    const label = getMonthLabels(inputs.startMonthIso, i, locale).full;
    return { num, label };
  });

  const handleAddHire = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = role.trim() || `${t.departments[department]} Hire`;
    const parsedCustom = customLoadInput.trim() === '' ? null : Math.max(0, Number(customLoadInput) || 0);
    const newHire: PlannedHire = {
      id: `hire-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: trimmed,
      department,
      startMonth: Math.min(inputs.horizonMonths, Math.max(1, startMonth)),
      annualSalary: Math.max(12000, annualSalary),
      burdenRate: globalOverheadPct,
      customBurdenRate: parsedCustom,
      count: Math.max(1, Math.round(count)),
      enabled: true,
    };
    onChangeHires([...inputs.plannedHires, newHire].sort((a, b) => a.startMonth - b.startMonth));
    setRole('');
    setCustomLoadInput('');
  };

  const handleQuickAdd = (template: (typeof ROLE_TEMPLATES)[number]) => {
    const nextMonth = Math.min(
      inputs.horizonMonths,
      Math.max(2, (inputs.plannedHires[inputs.plannedHires.length - 1]?.startMonth ?? 1) + 2)
    );
    const newHire: PlannedHire = {
      id: `hire-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: template.role,
      department: template.department,
      startMonth: nextMonth,
      annualSalary: template.annualSalary,
      burdenRate: globalOverheadPct,
      customBurdenRate: null,
      count: 1,
      enabled: true,
    };
    onChangeHires([...inputs.plannedHires, newHire].sort((a, b) => a.startMonth - b.startMonth));
  };

  const updateHire = (id: string, patch: Partial<PlannedHire>) => {
    const updated = inputs.plannedHires.map((h) => (h.id === id ? { ...h, ...patch } : h));
    onChangeHires(updated.sort((a, b) => a.startMonth - b.startMonth));
  };

  const removeHire = (id: string) => {
    onChangeHires(inputs.plannedHires.filter((h) => h.id !== id));
  };

  const visibleHires =
    deptFilter === 'All'
      ? inputs.plannedHires
      : inputs.plannedHires.filter((h) => h.department === deptFilter);

  const activeCount = inputs.plannedHires.filter((h) => h.enabled).reduce((s, h) => s + h.count, 0);
  const monthlyAddedBase = inputs.plannedHires
    .filter((h) => h.enabled)
    .reduce((s, h) => s + getHireMonthlyBreakdown(h, globalOverheadPct).baseMonthly, 0);
  const monthlyAddedOverhead = inputs.plannedHires
    .filter((h) => h.enabled)
    .reduce((s, h) => s + getHireMonthlyBreakdown(h, globalOverheadPct).overheadMonthly, 0);
  const monthlyAddedPayroll = inputs.plannedHires
    .filter((h) => h.enabled)
    .reduce((s, h) => s + getHireMonthlyCost(h, globalOverheadPct), 0);

  return (
    <div className="space-y-6">
      {/* Headcount & Monthly Payroll Ramp Chart */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 tracking-tight">
              {t.hiring.chartTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t.hiring.chartSubtitle(
                inputs.existingHeadcount,
                activeCount,
                formatCurrency(monthlyAddedPayroll, true)
              )}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-slate-300 inline-block" />
              <span>{t.hiring.existingPayroll}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-700 inline-block" />
              <span>{t.hiring.plannedHiresPayroll}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-slate-900 inline-block" />
              <span>{t.hiring.totalHeadcount}</span>
            </span>
          </div>
        </div>

        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={summary.months} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis
                dataKey="dateLabel"
                tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                tickLine={false}
                axisLine={{ stroke: '#CBD5E1' }}
                minTickGap={20}
              />
              <YAxis
                yAxisId="payroll"
                tickFormatter={(v) => formatCurrency(v, true)}
                tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                tickLine={false}
                axisLine={false}
                width={62}
              />
              <YAxis
                yAxisId="headcount"
                orientation="right"
                tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                tickLine={false}
                axisLine={false}
                width={34}
              />
              <Tooltip
                formatter={(value: unknown, name: unknown) => {
                  const num = Number(value);
                  if (name === 'headcount') return [`${num} ${t.hiring.peopleUnit}`, t.hiring.totalHeadcount];
                  if (name === 'existingPayroll') return [formatCurrency(num), t.hiring.existingPayroll];
                  return [formatCurrency(num), t.hiring.plannedHiresPayroll];
                }}
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#e2e8f0',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontFamily: 'IBM Plex Mono, monospace',
                }}
              />
              <Bar
                yAxisId="payroll"
                dataKey="existingPayroll"
                stackId="a"
                fill="#CBD5E1"
                maxBarSize={24}
                isAnimationActive={false}
              />
              <Bar
                yAxisId="payroll"
                dataKey="plannedHiresPayroll"
                stackId="a"
                fill="#1D4ED8"
                radius={[2, 2, 0, 0]}
                maxBarSize={24}
                isAnimationActive={false}
              />
              <Line
                yAxisId="headcount"
                type="stepAfter"
                dataKey="headcount"
                stroke="#0F172A"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Add Planned Hire Form & Quick Templates */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 tracking-tight">
              {t.hiring.scheduleTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t.hiring.scheduleSubtitle(
                formatCurrency(monthlyAddedBase, true),
                formatCurrency(monthlyAddedOverhead, true),
                formatCurrency(monthlyAddedPayroll, true)
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {ROLE_TEMPLATES.map((tpl) => (
              <button
                key={tpl.role}
                type="button"
                onClick={() => handleQuickAdd(tpl)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>{tpl.role}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Active Company Payroll Tax & Benefits Multiplier Strip */}
        <div className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs">
          <div className="text-slate-700">
            <span className="font-semibold text-slate-900">{t.hiring.companyMultiplier}</span>{' '}
            <span className="font-mono font-semibold text-blue-700 tabular-nums">
              {globalMultiplier.toFixed(3)}× (+{globalOverheadPct.toFixed(2)}%)
            </span>
          </div>
          <div className="text-[11px] font-mono text-slate-500 tabular-nums">
            {t.sidebar.fica} {overhead.ficaTaxPct.toFixed(2)}% · {t.sidebar.healthDental}{' '}
            {overhead.healthBenefitsPct.toFixed(1)}% · {t.sidebar.retirement401k}{' '}
            {overhead.retirement401kPct.toFixed(1)}% · {t.sidebar.futaSutaWc}{' '}
            {overhead.unemploymentCompPct.toFixed(2)}%
          </div>
        </div>

        {/* Inline Add Role Form */}
        <form
          onSubmit={handleAddHire}
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-lg items-end"
        >
          <div className="xl:col-span-3 space-y-1">
            <label htmlFor="new-role-title" className="block text-xs font-medium text-slate-600">
              {t.hiring.roleTitle}
            </label>
            <input
              id="new-role-title"
              type="text"
              placeholder={t.hiring.rolePlaceholder}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full h-9 px-3 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="xl:col-span-2 space-y-1">
            <label htmlFor="new-role-dept" className="block text-xs font-medium text-slate-600">
              {t.hiring.department}
            </label>
            <select
              id="new-role-dept"
              value={department}
              onChange={(e) => setDepartment(e.target.value as Department)}
              className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {t.departments[d]}
                </option>
              ))}
            </select>
          </div>

          <div className="xl:col-span-2 space-y-1">
            <label htmlFor="new-role-month" className="block text-xs font-medium text-slate-600">
              {t.hiring.startMonth}
            </label>
            <select
              id="new-role-month"
              value={startMonth}
              onChange={(e) => setStartMonth(Number(e.target.value))}
              className="w-full h-9 px-2.5 text-xs font-mono bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
            >
              {monthOptions.map((opt) => (
                <option key={opt.num} value={opt.num}>
                  {t.sidebar.moPrefix} {opt.num} ({opt.label})
                </option>
              ))}
            </select>
          </div>

          <div className="xl:col-span-2 space-y-1">
            <label htmlFor="new-role-salary" className="block text-xs font-medium text-slate-600">
              {t.hiring.baseSalaryYr}
            </label>
            <input
              id="new-role-salary"
              type="number"
              min={12000}
              step={5000}
              value={annualSalary}
              onChange={(e) => setAnnualSalary(Number(e.target.value) || 0)}
              className="w-full h-9 px-2.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="xl:col-span-1 space-y-1">
            <label htmlFor="new-role-burden" className="block text-xs font-medium text-slate-600">
              {t.hiring.loadPct}
            </label>
            <input
              id="new-role-burden"
              type="number"
              min={0}
              max={60}
              step={0.5}
              placeholder={globalOverheadPct.toFixed(1)}
              value={customLoadInput}
              onChange={(e) => setCustomLoadInput(e.target.value)}
              className="w-full h-9 px-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="xl:col-span-1 space-y-1">
            <label htmlFor="new-role-count" className="block text-xs font-medium text-slate-600">
              {t.hiring.qty}
            </label>
            <input
              id="new-role-count"
              type="number"
              min={1}
              max={20}
              value={count}
              onChange={(e) => setCount(Math.max(1, Number(e.target.value) || 1))}
              className="w-full h-9 px-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="xl:col-span-1">
            <button
              type="submit"
              className="w-full h-9 px-3 bg-slate-900 text-white text-xs font-medium rounded-md hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.hiring.add}</span>
            </button>
          </div>
        </form>

        {/* Department Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(['All', ...DEPARTMENTS] as const).map((dept) => (
              <button
                key={dept}
                type="button"
                onClick={() => setDeptFilter(dept)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  deptFilter === dept
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {dept === 'All' ? t.hiring.all : t.departments[dept]}
              </button>
            ))}
          </div>

          <p className="text-xs text-slate-500 font-mono tabular-nums">
            {t.hiring.rolesScheduled(inputs.plannedHires.length)}
          </p>
        </div>

        {/* Hiring Table or Empty State */}
        {visibleHires.length === 0 ? (
          <div className="py-12 px-4 text-center border border-dashed border-slate-200 rounded-lg">
            <p className="text-sm font-medium text-slate-900">{t.hiring.emptyTitle}</p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">{t.hiring.emptyDesc}</p>
            <button
              type="button"
              onClick={() => {
                setDeptFilter('All');
                handleQuickAdd(ROLE_TEMPLATES[0]);
              }}
              className="mt-4 px-4 py-2 bg-slate-900 text-white text-xs font-medium rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {t.hiring.addFirstHire}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                  <th className="py-2.5 px-3 w-10">{t.hiring.colActive}</th>
                  <th className="py-2.5 px-3">{t.hiring.colRoleDept}</th>
                  <th className="py-2.5 px-3">{t.hiring.colStartMonth}</th>
                  <th className="py-2.5 px-3 text-right">{t.hiring.colQty}</th>
                  <th className="py-2.5 px-3 text-right">{t.hiring.colAnnualBase}</th>
                  <th className="py-2.5 px-3 text-right">{t.hiring.colTaxBenPct}</th>
                  <th className="py-2.5 px-3 text-right">{t.hiring.colOverheadMo}</th>
                  <th className="py-2.5 px-3 text-right">{t.hiring.colLoadedMo}</th>
                  <th className="py-2.5 px-3 w-10 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {visibleHires.map((hire) => {
                  const breakdown = getHireMonthlyBreakdown(hire, globalOverheadPct);
                  const hasCustomLoad =
                    hire.customBurdenRate !== undefined && hire.customBurdenRate !== null;

                  return (
                    <tr
                      key={hire.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        hire.enabled ? 'text-slate-900' : 'text-slate-400 bg-slate-50/40'
                      }`}
                    >
                      <td className="py-2.5 px-3">
                        <input
                          type="checkbox"
                          aria-label={`Toggle ${hire.role}`}
                          checked={hire.enabled}
                          onChange={(e) => updateHire(hire.id, { enabled: e.target.checked })}
                          className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium leading-tight">{hire.role}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {t.departments[hire.department]}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          aria-label={`Start month for ${hire.role}`}
                          value={Math.min(inputs.horizonMonths, hire.startMonth)}
                          onChange={(e) => updateHire(hire.id, { startMonth: Number(e.target.value) })}
                          className="h-8 px-2 text-xs font-mono bg-white border border-slate-200 rounded text-slate-800 focus:outline-none focus:border-blue-600"
                        >
                          {monthOptions.map((opt) => (
                            <option key={opt.num} value={opt.num}>
                              {t.sidebar.moPrefix} {opt.num} · {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <input
                          type="number"
                          aria-label={`Headcount for ${hire.role}`}
                          min={1}
                          max={25}
                          value={hire.count}
                          onChange={(e) =>
                            updateHire(hire.id, { count: Math.max(1, Number(e.target.value) || 1) })
                          }
                          className="w-14 h-8 px-2 text-right font-mono tabular-nums bg-white border border-slate-200 rounded text-slate-900 focus:outline-none focus:border-blue-600"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <input
                          type="number"
                          aria-label={`Annual salary for ${hire.role}`}
                          min={12000}
                          step={5000}
                          value={hire.annualSalary}
                          onChange={(e) =>
                            updateHire(hire.id, { annualSalary: Math.max(0, Number(e.target.value) || 0) })
                          }
                          className="w-24 h-8 px-2 text-right font-mono tabular-nums bg-white border border-slate-200 rounded text-slate-900 focus:outline-none focus:border-blue-600"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <input
                            type="number"
                            aria-label={`Overhead percentage for ${hire.role}`}
                            min={0}
                            max={60}
                            step={0.5}
                            value={hasCustomLoad ? hire.customBurdenRate ?? 0 : Number(globalOverheadPct.toFixed(2))}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              updateHire(hire.id, {
                                customBurdenRate: Number.isFinite(val) ? Math.max(0, val) : null,
                              });
                            }}
                            className={`w-16 h-8 px-1.5 text-right font-mono tabular-nums rounded border focus:outline-none focus:border-blue-600 ${
                              hasCustomLoad
                                ? 'bg-blue-50/60 border-blue-200 text-blue-900'
                                : 'bg-slate-50 border-slate-200 text-slate-600'
                            }`}
                          />
                          {hasCustomLoad && (
                            <button
                              type="button"
                              onClick={() => updateHire(hire.id, { customBurdenRate: null })}
                              className="text-[10px] text-blue-700 hover:underline whitespace-nowrap cursor-pointer"
                            >
                              {t.hiring.resetToCompany}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                        +{formatCurrency(breakdown.overheadMonthly)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium">
                        {formatCurrency(breakdown.totalMonthly)}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => removeHire(hire.id)}
                          aria-label={`Remove ${hire.role}`}
                          className="p-1.5 text-slate-400 hover:text-red-700 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
