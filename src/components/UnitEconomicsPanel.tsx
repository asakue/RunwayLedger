import React, { useMemo } from 'react';
import {
  ModelInputs,
  RunwaySummary,
  formatCurrency,
  formatPercent,
  runFinancialModel,
} from '../lib/finance';
import { useI18n } from '../lib/i18n';

interface UnitEconomicsPanelProps {
  inputs: ModelInputs;
  summary: RunwaySummary;
  onApplyGrowthChurn: (growthRate: number, churnRate: number) => void;
}

interface MetricRowProps {
  label: string;
  value: string;
  formula: string;
  assessment: string;
  tone: 'good' | 'warn' | 'bad' | 'neutral';
}

function MetricRow({ label, value, formula, assessment, tone }: MetricRowProps) {
  const toneClass =
    tone === 'good'
      ? 'text-emerald-700'
      : tone === 'warn'
      ? 'text-amber-700'
      : tone === 'bad'
      ? 'text-red-700'
      : 'text-slate-600';

  return (
    <div className="py-4 px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div className="space-y-0.5">
        <div className="text-sm font-medium text-slate-900">{label}</div>
        <div className="text-xs text-slate-500 font-mono">{formula}</div>
      </div>
      <div className="sm:text-right shrink-0">
        <div className="font-mono text-lg font-semibold tabular-nums text-slate-900">{value}</div>
        <div className={`text-xs font-medium ${toneClass}`}>{assessment}</div>
      </div>
    </div>
  );
}

export function UnitEconomicsPanel({
  inputs,
  summary,
  onApplyGrowthChurn,
}: UnitEconomicsPanelProps) {
  const { locale, t } = useI18n();
  const { unitEconomics: ue } = summary;

  // Build 5x5 sensitivity grid around current MRR growth & churn
  const growthSteps = useMemo(() => {
    const deltas = [-4, -2, 0, 2, 4];
    return deltas.map((d) => Math.max(1, Number((inputs.mrrGrowthRate + d).toFixed(1))));
  }, [inputs.mrrGrowthRate]);

  const churnSteps = useMemo(() => {
    const deltas = [-1.5, -0.75, 0, 0.75, 1.5];
    return deltas.map((d) => Math.max(0.2, Number((inputs.churnRate + d).toFixed(2))));
  }, [inputs.churnRate]);

  const matrix = useMemo(() => {
    return churnSteps.map((churn) =>
      growthSteps.map((growth) => {
        const res = runFinancialModel(
          {
            ...inputs,
            mrrGrowthRate: growth,
            churnRate: churn,
          },
          true,
          locale
        );
        return {
          growth,
          churn,
          runwayMonths: res.runwayMonths,
          runwayStatus: res.runwayStatus,
          breakEvenMonth: res.breakEvenMonthIndex,
          isCurrent:
            Math.abs(growth - inputs.mrrGrowthRate) < 0.05 &&
            Math.abs(churn - inputs.churnRate) < 0.05,
        };
      })
    );
  }, [inputs, growthSteps, churnSteps, locale]);

  return (
    <div className="space-y-6">
      {/* Unit Economics Ledger Breakdown */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 tracking-tight">
              {t.economics.title}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t.economics.subtitle(
                formatCurrency(inputs.arpa),
                formatCurrency(inputs.cac),
                inputs.grossMargin,
                inputs.churnRate.toFixed(1)
              )}
            </p>
          </div>
          <div className="text-xs font-mono text-slate-500 tabular-nums">
            {t.economics.mo1Customers(
              ue.month1ImpliedNewCustomers.toFixed(1),
              formatCurrency(ue.month1ImpliedCacSpend, true)
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          <div className="divide-y divide-slate-200">
            <MetricRow
              label={t.economics.ltvTitle}
              value={formatCurrency(ue.ltv)}
              formula={`(${formatCurrency(inputs.arpa)} × ${inputs.grossMargin}%) / ${inputs.churnRate.toFixed(1)}%`}
              assessment={t.economics.ltvAssessment(formatCurrency(ue.grossMarginPerAccount))}
              tone="neutral"
            />
            <MetricRow
              label={t.economics.ltvCacTitle}
              value={Number.isFinite(ue.ltvCacRatio) ? `${ue.ltvCacRatio.toFixed(2)}x` : '∞'}
              formula={`${formatCurrency(ue.ltv)} LTV / ${formatCurrency(inputs.cac)} CAC`}
              assessment={
                ue.ltvCacRatio >= 3
                  ? t.economics.ltvCacGood
                  : ue.ltvCacRatio >= 1.5
                  ? t.economics.ltvCacWarn
                  : t.economics.ltvCacBad
              }
              tone={ue.ltvCacRatio >= 3 ? 'good' : ue.ltvCacRatio >= 1.5 ? 'warn' : 'bad'}
            />
            <MetricRow
              label={t.economics.paybackTitle}
              value={
                Number.isFinite(ue.cacPaybackMonths)
                  ? `${ue.cacPaybackMonths.toFixed(1)} ${t.overviewSummary.monthsWord}`
                  : 'N/A'
              }
              formula={`${formatCurrency(inputs.cac)} CAC / ${formatCurrency(ue.grossMarginPerAccount)}`}
              assessment={
                ue.cacPaybackMonths <= 12
                  ? t.economics.paybackGood
                  : ue.cacPaybackMonths <= 18
                  ? t.economics.paybackWarn
                  : t.economics.paybackBad
              }
              tone={ue.cacPaybackMonths <= 12 ? 'good' : ue.cacPaybackMonths <= 18 ? 'warn' : 'bad'}
            />
            <MetricRow
              label={t.economics.quickRatioTitle}
              value={Number.isFinite(ue.quickRatio) ? `${ue.quickRatio.toFixed(2)}x` : '∞'}
              formula={`${inputs.mrrGrowthRate.toFixed(1)}% / ${inputs.churnRate.toFixed(1)}%`}
              assessment={
                ue.quickRatio >= 4
                  ? t.economics.quickGood
                  : ue.quickRatio >= 2
                  ? t.economics.quickWarn
                  : t.economics.quickBad
              }
              tone={ue.quickRatio >= 4 ? 'good' : ue.quickRatio >= 2 ? 'warn' : 'bad'}
            />
          </div>

          <div className="divide-y divide-slate-200">
            <MetricRow
              label={t.economics.burnMultTitle}
              value={ue.burnMultiple !== null ? `${ue.burnMultiple.toFixed(2)}x` : 'N/A'}
              formula={t.economics.burnMultFormula}
              assessment={
                ue.burnMultiple === null
                  ? t.economics.burnMultNull
                  : ue.burnMultiple <= 1.5
                  ? t.economics.burnMultGood
                  : ue.burnMultiple <= 2.5
                  ? t.economics.burnMultWarn
                  : t.economics.burnMultBad
              }
              tone={
                ue.burnMultiple === null
                  ? 'bad'
                  : ue.burnMultiple <= 1.5
                  ? 'good'
                  : ue.burnMultiple <= 2.5
                  ? 'warn'
                  : 'bad'
              }
            />
            <MetricRow
              label={t.economics.netCompoundingTitle}
              value={`${ue.netMonthlyGrowthRate >= 0 ? '+' : ''}${formatPercent(ue.netMonthlyGrowthRate)}`}
              formula={`${inputs.mrrGrowthRate.toFixed(1)}% − ${inputs.churnRate.toFixed(1)}%`}
              assessment={
                ue.netMonthlyGrowthRate >= 8
                  ? t.economics.netCompoundingGood
                  : ue.netMonthlyGrowthRate > 0
                  ? t.economics.netCompoundingWarn
                  : t.economics.netCompoundingBad
              }
              tone={ue.netMonthlyGrowthRate >= 8 ? 'good' : ue.netMonthlyGrowthRate > 0 ? 'warn' : 'bad'}
            />
            <MetricRow
              label={t.economics.annualChurnTitle}
              value={formatPercent(ue.annualizedChurnRate)}
              formula={`1 − (1 − ${inputs.churnRate.toFixed(1)}%)¹²`}
              assessment={
                ue.annualizedChurnRate <= 20
                  ? t.economics.annualChurnGood
                  : ue.annualizedChurnRate <= 35
                  ? t.economics.annualChurnWarn
                  : t.economics.annualChurnBad
              }
              tone={ue.annualizedChurnRate <= 20 ? 'good' : ue.annualizedChurnRate <= 35 ? 'warn' : 'bad'}
            />
            <MetricRow
              label={t.economics.rule40Title}
              value={`${ue.ruleOf40.toFixed(0)}%`}
              formula={t.economics.rule40Formula}
              assessment={
                ue.ruleOf40 >= 40
                  ? t.economics.rule40Good
                  : ue.ruleOf40 >= 15
                  ? t.economics.rule40Warn
                  : t.economics.rule40Neutral
              }
              tone={ue.ruleOf40 >= 40 ? 'good' : ue.ruleOf40 >= 15 ? 'warn' : 'neutral'}
            />
          </div>
        </div>
      </section>

      {/* Interactive Sensitivity Matrix: Growth Rate vs. Churn */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 tracking-tight">
              {t.economics.matrixTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.economics.matrixSubtitle}</p>
          </div>
          <span className="text-xs text-slate-500">{t.economics.matrixHint}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr>
                <th className="p-2.5 text-left font-medium text-slate-500 border-b border-slate-200 bg-slate-50">
                  {t.economics.churnVsGrowth}
                </th>
                {growthSteps.map((g, idx) => (
                  <th
                    key={`${g}-${idx}`}
                    className="p-2.5 text-center font-mono font-semibold text-slate-800 border-b border-slate-200 bg-slate-50 tabular-nums"
                  >
                    {g.toFixed(1)}%
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.map((row, rIdx) => (
                <tr key={`row-${rIdx}`} className="border-b border-slate-100 last:border-b-0">
                  <td className="p-2.5 font-mono font-semibold text-slate-700 bg-slate-50 border-r border-slate-200 tabular-nums whitespace-nowrap">
                    {churnSteps[rIdx].toFixed(2)}% {t.economics.churnSuffix}
                  </td>
                  {row.map((cell, cIdx) => {
                    const cellBg =
                      cell.runwayStatus === 'default-alive'
                        ? 'bg-emerald-50/80 hover:bg-emerald-100/80 text-emerald-900'
                        : cell.runwayStatus === 'healthy'
                        ? 'bg-slate-50 hover:bg-slate-100 text-slate-900'
                        : cell.runwayStatus === 'caution'
                        ? 'bg-amber-50/80 hover:bg-amber-100/80 text-amber-900'
                        : 'bg-red-50/80 hover:bg-red-100/80 text-red-900';

                    return (
                      <td key={`cell-${rIdx}-${cIdx}`} className="p-1">
                        <button
                          type="button"
                          onClick={() => onApplyGrowthChurn(cell.growth, cell.churn)}
                          className={`w-full py-2.5 px-2 rounded-md text-center transition-colors cursor-pointer ${cellBg} ${
                            cell.isCurrent ? 'ring-2 ring-blue-700 ring-inset font-semibold' : ''
                          }`}
                        >
                          <div className="font-mono font-semibold tabular-nums text-[12px]">
                            {cell.runwayStatus === 'default-alive'
                              ? t.kpi.defaultAlive
                              : cell.runwayMonths !== null
                              ? `${cell.runwayMonths.toFixed(1)} ${t.kpi.moUnit}`
                              : `60+ ${t.kpi.moUnit}`}
                          </div>
                          <div className="text-[10px] opacity-80 font-mono tabular-nums mt-0.5">
                            {cell.breakEvenMonth ? t.economics.beMo(cell.breakEvenMonth) : t.economics.noBe}
                          </div>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
