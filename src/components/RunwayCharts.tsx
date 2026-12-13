import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { MonthlyProjection, RunwaySummary, formatCurrency } from '../lib/finance';
import { Translations, useI18n } from '../lib/i18n';

interface RunwayChartsProps {
  summary: RunwaySummary;
  baselineSummary: RunwaySummary | null;
}

interface CashChartDatum extends MonthlyProjection {
  baselineCash?: number;
  positiveCash: number;
  negativeCash: number;
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ payload: CashChartDatum }>;
  t: Translations;
}

function CashTooltip({ active, payload, t }: TooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-md p-3.5 text-xs min-w-[235px] space-y-2">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-2">
        <span className="font-semibold text-slate-900">{row.fullDateLabel}</span>
        <span className="font-mono text-slate-500">{t.kpi.monthNum(row.monthIndex)}</span>
      </div>

      <div className="space-y-1.5 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600">{t.charts.endingCash}</span>
          <span className={`font-semibold ${row.endingCash < 0 ? 'text-red-700' : 'text-slate-900'}`}>
            {formatCurrency(row.endingCash)}
          </span>
        </div>

        {row.baselineCash !== undefined && (
          <div className="flex items-center justify-between gap-4">
            <span className="font-sans text-slate-500">{t.charts.baselineCash}</span>
            <span className="text-slate-600">{formatCurrency(row.baselineCash)}</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600">{t.charts.netCashFlow}</span>
          <span className={row.netCashFlow >= 0 ? 'text-emerald-700 font-medium' : 'text-red-700 font-medium'}>
            {row.netCashFlow >= 0 ? '+' : ''}
            {formatCurrency(row.netCashFlow)}
          </span>
        </div>

        {row.fundraisingInflow > 0 && (
          <div className="flex items-center justify-between gap-4">
            <span className="font-sans text-indigo-700 font-medium">{t.charts.fundraisingInflow}</span>
            <span className="text-indigo-700 font-semibold">+{formatCurrency(row.fundraisingInflow)}</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600">{t.charts.endingMrr}</span>
          <span className="text-slate-900">{formatCurrency(row.endingMrr)}</span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600">{t.charts.totalOpex}</span>
          <span className="text-slate-700">{formatCurrency(row.totalOpex)}</span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600">{t.charts.headcount}</span>
          <span className="text-slate-700">
            {row.headcount}
            {row.newHiresCount > 0 ? ` (+${row.newHiresCount})` : ''}
          </span>
        </div>
      </div>

      {row.fundraisingRoundNames.length > 0 && (
        <div className="pt-2 border-t border-slate-100 text-[11px] text-indigo-700 font-medium leading-snug">
          {t.charts.raiseClosed} {row.fundraisingRoundNames.join(', ')}
        </div>
      )}

      {row.newHireRoles.length > 0 && (
        <div className="pt-2 border-t border-slate-100 text-[11px] text-blue-700 leading-snug">
          {t.charts.hiresStarting} {row.newHireRoles.join(', ')}
        </div>
      )}

      {(row.isBreakEvenMonth || row.isZeroCashMonth) && (
        <div className="pt-1.5 border-t border-slate-100 text-[11px] font-medium space-y-0.5">
          {row.isBreakEvenMonth && <p className="text-emerald-700">{t.charts.breakEvenReached}</p>}
          {row.isZeroCashMonth && <p className="text-red-700">{t.charts.cashCrossesZero}</p>}
        </div>
      )}
    </div>
  );
}

function BurnTooltip({ active, payload, t }: TooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-md p-3.5 text-xs min-w-[230px] space-y-2">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-2">
        <span className="font-semibold text-slate-900">{row.fullDateLabel}</span>
        <span className="font-mono text-slate-500">{t.kpi.monthNum(row.monthIndex)}</span>
      </div>
      <div className="space-y-1.5 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600">{t.charts.grossProfit}</span>
          <span className="text-emerald-700 font-medium">{formatCurrency(row.grossProfit)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600">{t.charts.payroll}</span>
          <span className="text-slate-800">{formatCurrency(row.totalPayroll)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600">{t.charts.nonPayrollOpex}</span>
          <span className="text-slate-600">{formatCurrency(row.nonPayrollOpex)}</span>
        </div>
        {row.variableCacSpend > 0 && (
          <div className="flex items-center justify-between gap-4">
            <span className="font-sans text-slate-600">{t.charts.variableCac}</span>
            <span className="text-amber-700">{formatCurrency(row.variableCacSpend)}</span>
          </div>
        )}
        <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100">
          <span className="font-sans font-medium text-slate-900">
            {row.netCashFlow >= 0 ? t.charts.monthlySurplus : t.charts.monthlyNetBurn}
          </span>
          <span className={row.netCashFlow >= 0 ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
            {row.netCashFlow >= 0 ? `+${formatCurrency(row.netCashFlow)}` : formatCurrency(row.netCashFlow)}
          </span>
        </div>
      </div>
    </div>
  );
}

function MrrTooltip({ active, payload, t }: TooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-md p-3.5 text-xs min-w-[225px] space-y-2">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-2">
        <span className="font-semibold text-slate-900">{row.fullDateLabel}</span>
        <span className="font-mono text-slate-500">ARR {formatCurrency(row.arr, true)}</span>
      </div>
      <div className="space-y-1.5 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600">{t.charts.endingMrr}</span>
          <span className="text-slate-900 font-semibold">{formatCurrency(row.endingMrr)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600">{t.charts.newMrrAdded}</span>
          <span className="text-emerald-700">+{formatCurrency(row.newMrr)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600">{t.charts.churnedMrr}</span>
          <span className="text-red-700">-{formatCurrency(row.churnedMrr)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100">
          <span className="font-sans text-slate-700 font-medium">{t.charts.netNewMrr}</span>
          <span className={row.netNewMrr >= 0 ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
            {row.netNewMrr >= 0 ? '+' : ''}
            {formatCurrency(row.netNewMrr)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function RunwayCharts({ summary, baselineSummary }: RunwayChartsProps) {
  const { t } = useI18n();
  const [secondaryView, setSecondaryView] = useState<'burn' | 'mrr'>('burn');

  const chartData: CashChartDatum[] = useMemo(() => {
    return summary.months.map((m, idx) => ({
      ...m,
      baselineCash: baselineSummary?.months[idx]?.endingCash,
      positiveCash: Math.max(0, m.endingCash),
      negativeCash: Math.min(0, m.endingCash),
    }));
  }, [summary.months, baselineSummary]);

  const zeroCashLabel =
    summary.zeroCashMonthIndex !== null && summary.zeroCashMonthIndex <= summary.months.length
      ? summary.months[summary.zeroCashMonthIndex - 1]?.dateLabel
      : null;

  const breakEvenLabel =
    summary.breakEvenMonthIndex !== null && summary.breakEvenMonthIndex <= summary.months.length
      ? summary.months[summary.breakEvenMonthIndex - 1]?.dateLabel
      : null;

  const fundraisingEvents = useMemo(
    () => summary.months.filter((m) => m.fundraisingInflow > 0),
    [summary.months]
  );

  return (
    <div className="space-y-6">
      {/* Primary Focal Chart: Cash Balance & Runway Trajectory */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 tracking-tight">
              {t.charts.cashTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.charts.cashSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-blue-700 inline-block" />
              <span>{t.charts.projectedCash}</span>
            </span>
            {baselineSummary && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 border-t-2 border-dashed border-slate-400 inline-block" />
                <span>{t.charts.pinnedBaseline}</span>
              </span>
            )}
            {fundraisingEvents.length > 0 && (
              <span className="inline-flex items-center gap-1.5 text-indigo-700 font-medium">
                <span className="w-2.5 h-0.5 bg-indigo-600 inline-block" />
                <span>{t.charts.fundraiseLegend(formatCurrency(summary.totalFundraisingRaised, true))}</span>
              </span>
            )}
            {breakEvenLabel && (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                <span className="w-2.5 h-0.5 bg-emerald-600 inline-block" />
                <span>{t.charts.breakEvenLegend(breakEvenLabel)}</span>
              </span>
            )}
            {zeroCashLabel && (
              <span className="inline-flex items-center gap-1.5 text-red-700 font-medium">
                <span className="w-2.5 h-0.5 bg-red-600 inline-block" />
                <span>{t.charts.zeroCashLegend(zeroCashLabel)}</span>
              </span>
            )}
          </div>
        </div>

        <div className="h-[310px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 18, right: 16, left: 4, bottom: 4 }}>
              <defs>
                <linearGradient id="cashFillPositive" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.14} />
                  <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="cashFillNegative" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#DC2626" stopOpacity={0.02} />
                  <stop offset="95%" stopColor="#DC2626" stopOpacity={0.16} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />

              <XAxis
                dataKey="dateLabel"
                tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                tickLine={false}
                axisLine={{ stroke: '#CBD5E1' }}
                minTickGap={20}
              />

              <YAxis
                tickFormatter={(v) => formatCurrency(v, true)}
                tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                tickLine={false}
                axisLine={false}
                width={64}
              />

              <Tooltip content={<CashTooltip t={t} />} />

              <ReferenceLine y={0} stroke="#475569" strokeWidth={1.25} />

              {fundraisingEvents.map((ev) => (
                <ReferenceLine
                  key={`raise-${ev.monthIndex}`}
                  x={ev.dateLabel}
                  stroke="#4F46E5"
                  strokeDasharray="3 3"
                  strokeWidth={1.5}
                  label={{
                    value: `+${formatCurrency(ev.fundraisingInflow, true)}`,
                    position: 'insideTopRight',
                    fill: '#4338CA',
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                />
              ))}

              {breakEvenLabel && (
                <ReferenceLine
                  x={breakEvenLabel}
                  stroke="#15803D"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                  label={{
                    value: t.charts.breakEvenTag,
                    position: 'insideTopRight',
                    fill: '#15803D',
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                />
              )}

              {zeroCashLabel && (
                <ReferenceLine
                  x={zeroCashLabel}
                  stroke="#DC2626"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                  label={{
                    value: t.charts.zeroCashTag,
                    position: 'insideTopLeft',
                    fill: '#DC2626',
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                />
              )}

              <Area
                type="monotone"
                dataKey="positiveCash"
                stroke="none"
                fill="url(#cashFillPositive)"
                isAnimationActive={false}
              />

              <Area
                type="monotone"
                dataKey="negativeCash"
                stroke="none"
                fill="url(#cashFillNegative)"
                isAnimationActive={false}
              />

              {baselineSummary && (
                <Line
                  type="monotone"
                  dataKey="baselineCash"
                  stroke="#94A3B8"
                  strokeWidth={1.75}
                  strokeDasharray="5 5"
                  dot={false}
                  isAnimationActive={false}
                />
              )}

              <Line
                type="monotone"
                dataKey="endingCash"
                stroke="#1D4ED8"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 5, fill: '#1D4ED8', stroke: '#ffffff', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Secondary Chart: Monthly Burn Rate vs. Gross Profit OR MRR Growth vs. Churn */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 tracking-tight">
              {secondaryView === 'burn' ? t.charts.burnTitle : t.charts.mrrTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {secondaryView === 'burn' ? t.charts.burnSubtitle : t.charts.mrrSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setSecondaryView('burn')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                secondaryView === 'burn'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.charts.burnTab}
            </button>
            <button
              type="button"
              onClick={() => setSecondaryView('mrr')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                secondaryView === 'mrr'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.charts.mrrTab}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 mb-3">
          {secondaryView === 'burn' ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600/80 inline-block" />
                <span>{t.charts.grossProfit}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-800/80 inline-block" />
                <span>{t.charts.totalOpexLegend}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-red-600 inline-block" />
                <span>{t.charts.netCashFlowLegend}</span>
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-slate-900 inline-block" />
                <span>{t.charts.endingMrr}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600/80 inline-block" />
                <span>{t.charts.newMrr}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-red-600/75 inline-block" />
                <span>{t.charts.churnedMrr}</span>
              </span>
            </>
          )}
        </div>

        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {secondaryView === 'burn' ? (
              <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="dateLabel"
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                  minTickGap={20}
                />
                <YAxis
                  tickFormatter={(v) => formatCurrency(v, true)}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                  tickLine={false}
                  axisLine={false}
                  width={64}
                />
                <Tooltip content={<BurnTooltip t={t} />} />
                <ReferenceLine y={0} stroke="#64748B" strokeWidth={1} />
                <Bar
                  dataKey="grossProfit"
                  fill="#16A34A"
                  fillOpacity={0.78}
                  radius={[2, 2, 0, 0]}
                  maxBarSize={18}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="totalOpex"
                  fill="#1E293B"
                  fillOpacity={0.82}
                  radius={[2, 2, 0, 0]}
                  maxBarSize={18}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="netCashFlow"
                  stroke="#DC2626"
                  strokeWidth={2.25}
                  dot={false}
                  activeDot={{ r: 4, fill: '#DC2626', stroke: '#ffffff', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </ComposedChart>
            ) : (
              <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="dateLabel"
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                  minTickGap={20}
                />
                <YAxis
                  tickFormatter={(v) => formatCurrency(v, true)}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                  tickLine={false}
                  axisLine={false}
                  width={64}
                />
                <Tooltip content={<MrrTooltip t={t} />} />
                <Bar
                  dataKey="newMrr"
                  fill="#16A34A"
                  fillOpacity={0.75}
                  radius={[2, 2, 0, 0]}
                  maxBarSize={16}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="churnedMrr"
                  fill="#DC2626"
                  fillOpacity={0.7}
                  radius={[2, 2, 0, 0]}
                  maxBarSize={16}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="endingMrr"
                  stroke="#0F172A"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4, fill: '#0F172A', stroke: '#ffffff', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </ComposedChart>
            )}
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
