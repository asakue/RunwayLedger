import React from 'react';
import { RunwaySummary, formatCurrency } from '../lib/finance';
import { useI18n } from '../lib/i18n';

interface KpiStripProps {
  summary: RunwaySummary;
  baselineSummary: RunwaySummary | null;
  horizonMonths: number;
}

export function KpiStrip({ summary, baselineSummary, horizonMonths }: KpiStripProps) {
  const { t } = useI18n();
  const { unitEconomics } = summary;

  // Runway label & state
  const runwayHeadline =
    summary.runwayStatus === 'default-alive'
      ? t.kpi.defaultAlive
      : summary.runwayMonths !== null
      ? `${summary.runwayMonths.toFixed(1)} ${t.kpi.moUnit}`
      : `60+ ${t.kpi.moUnit}`;

  const runwayStateLabel =
    summary.runwayStatus === 'default-alive'
      ? t.kpi.selfSustaining
      : summary.runwayStatus === 'healthy'
      ? t.kpi.healthyRunway
      : summary.runwayStatus === 'caution'
      ? t.kpi.raiseWindow
      : t.kpi.criticalRunway;

  const runwayValueColor =
    summary.runwayStatus === 'default-alive' || summary.runwayStatus === 'healthy'
      ? 'text-emerald-700'
      : summary.runwayStatus === 'caution'
      ? 'text-amber-700'
      : 'text-red-700';

  // Delta vs baseline for runway
  let runwayDeltaText: string | null = null;
  if (baselineSummary) {
    if (summary.runwayMonths !== null && baselineSummary.runwayMonths !== null) {
      const diff = summary.runwayMonths - baselineSummary.runwayMonths;
      if (Math.abs(diff) >= 0.1) {
        runwayDeltaText = t.kpi.vsBaseline(`${diff > 0 ? '+' : ''}${diff.toFixed(1)}`);
      }
    } else if (summary.runwayStatus === 'default-alive' && baselineSummary.runwayMonths !== null) {
      runwayDeltaText = t.kpi.reachesDefaultAliveVs(baselineSummary.runwayMonths.toFixed(1));
    } else if (summary.runwayMonths !== null && baselineSummary.runwayStatus === 'default-alive') {
      runwayDeltaText = t.kpi.losesDefaultAlive;
    }
  }

  // Break-even label
  const breakEvenHeadline =
    summary.breakEvenDateLabel && summary.breakEvenMonthIndex
      ? t.kpi.monthNum(summary.breakEvenMonthIndex)
      : t.kpi.beyond60m;

  const breakEvenSub =
    summary.breakEvenDateLabel && summary.breakEvenMrr !== null
      ? `${summary.breakEvenDateLabel} · ${formatCurrency(summary.breakEvenMrr, true)} MRR`
      : t.kpi.notReached5y;

  const breakEvenColor =
    summary.breakEvenMonthIndex !== null &&
    (summary.zeroCashMonthIndex === null || summary.breakEvenMonthIndex < summary.zeroCashMonthIndex)
      ? 'text-emerald-700'
      : summary.breakEvenMonthIndex !== null
      ? 'text-amber-700'
      : 'text-slate-900';

  // LTV:CAC state
  const ltvCac = unitEconomics.ltvCacRatio;
  const ltvCacStatus =
    ltvCac >= 3 ? t.kpi.healthyBenchmark : ltvCac >= 1.5 ? t.kpi.tightBenchmark : t.kpi.belowTarget;
  const ltvCacColor =
    ltvCac >= 3 ? 'text-emerald-700' : ltvCac >= 1.5 ? 'text-amber-700' : 'text-red-700';

  const raiseDetail = summary.fundraisingAchievesDefaultAlive
    ? `(${t.sidebar.reachesDefaultAlive})`
    : summary.runwayExtensionMonths !== null && summary.runwayExtensionMonths > 0
    ? `(+${summary.runwayExtensionMonths.toFixed(1)} ${t.kpi.moUnit})`
    : '';

  return (
    <section
      aria-label="Key financial metrics"
      className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
    >
      {/* KPI 1: Runway & Zero-Cash Date */}
      <div className="p-5 flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-medium text-slate-600">{t.kpi.cashRunway}</span>
          <span className={`font-medium ${runwayValueColor}`}>{runwayStateLabel}</span>
        </div>

        <div className="font-mono text-2xl xl:text-[26px] font-semibold tracking-tight tabular-nums text-slate-900 leading-none">
          {runwayHeadline}
        </div>

        <div className="text-xs text-slate-500 leading-snug space-y-0.5">
          {summary.zeroCashDateLabel ? (
            <p>
              {t.kpi.zeroCashDate}{' '}
              <span className="font-mono font-medium text-red-700">{summary.zeroCashDateLabel}</span>
            </p>
          ) : (
            <p>
              {t.kpi.cashTrough}{' '}
              <span className="font-mono font-medium text-slate-700 tabular-nums">
                {formatCurrency(summary.lowestCashBalance, true)}
              </span>{' '}
              ({summary.lowestCashMonthLabel})
            </p>
          )}
          {summary.activeFundraisingCount > 0 && (
            <p className="text-blue-700 font-medium">
              {t.kpi.includesRaise(formatCurrency(summary.totalFundraisingRaised, true), raiseDetail)}
            </p>
          )}
          {summary.fundingGapToBreakEven > 0 && (
            <p className="text-amber-700 font-medium">
              {t.kpi.bridgeNeeded}{' '}
              <span className="font-mono tabular-nums">
                {formatCurrency(summary.fundingGapToBreakEven, true)}
              </span>
            </p>
          )}
          {runwayDeltaText && <p className="text-blue-700 font-mono text-[11px]">{runwayDeltaText}</p>}
        </div>
      </div>

      {/* KPI 2: Break-Even Month */}
      <div className="p-5 flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-medium text-slate-600">{t.kpi.breakEvenMonth}</span>
          <span className={`font-medium ${breakEvenColor}`}>
            {summary.breakEvenMonthIndex !== null
              ? summary.zeroCashMonthIndex !== null && summary.breakEvenMonthIndex >= summary.zeroCashMonthIndex
                ? t.kpi.afterZeroCash
                : t.kpi.cashFlowPositive
              : t.kpi.unprofitable}
          </span>
        </div>

        <div className="font-mono text-2xl xl:text-[26px] font-semibold tracking-tight tabular-nums text-slate-900 leading-none">
          {breakEvenHeadline}
        </div>

        <div className="text-xs text-slate-500 leading-snug space-y-0.5">
          <p className="tabular-nums">{breakEvenSub}</p>
          <p className="tabular-nums">
            {t.kpi.monthMrr(horizonMonths)}{' '}
            <span className="font-mono font-medium text-slate-700">
              {formatCurrency(summary.endingMrrAtHorizon, true)}
            </span>
          </p>
        </div>
      </div>

      {/* KPI 3: Monthly Net Burn */}
      <div className="p-5 flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-medium text-slate-600">{t.kpi.currentNetBurn}</span>
          <span className="font-mono text-slate-500 tabular-nums">
            {summary.totalPlannedHireCount > 0
              ? t.kpi.plannedHiresCount(summary.totalPlannedHireCount)
              : t.kpi.noHiresPlanned}
          </span>
        </div>

        <div className="font-mono text-2xl xl:text-[26px] font-semibold tracking-tight tabular-nums text-slate-900 leading-none">
          {summary.currentNetBurn > 0
            ? `${formatCurrency(summary.currentNetBurn, true)}/${t.kpi.moUnit}`
            : `$0/${t.kpi.moUnit}`}
        </div>

        <div className="text-xs text-slate-500 leading-snug space-y-0.5">
          <p className="tabular-nums">
            {t.kpi.peakBurn}{' '}
            <span className="font-mono font-medium text-slate-700">
              {formatCurrency(summary.peakNetBurn, true)}/{t.kpi.moUnit}
            </span>{' '}
            ({summary.peakNetBurnMonthLabel})
          </p>
          <p className="tabular-nums">
            {t.kpi.burnMultiple12m}{' '}
            <span className="font-mono font-medium text-slate-700">
              {unitEconomics.burnMultiple !== null ? `${unitEconomics.burnMultiple.toFixed(2)}x` : 'N/A'}
            </span>
          </p>
        </div>
      </div>

      {/* KPI 4: Unit Economics (LTV:CAC & Payback) */}
      <div className="p-5 flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-medium text-slate-600">{t.kpi.ltvCacRatio}</span>
          <span className={`font-medium ${ltvCacColor}`}>{ltvCacStatus}</span>
        </div>

        <div className="font-mono text-2xl xl:text-[26px] font-semibold tracking-tight tabular-nums text-slate-900 leading-none">
          {Number.isFinite(ltvCac) ? `${ltvCac.toFixed(1)}x` : '∞'}
        </div>

        <div className="text-xs text-slate-500 leading-snug space-y-0.5">
          <p className="tabular-nums">
            {t.kpi.cacPayback}{' '}
            <span className="font-mono font-medium text-slate-700">
              {Number.isFinite(unitEconomics.cacPaybackMonths)
                ? `${unitEconomics.cacPaybackMonths.toFixed(1)} ${t.kpi.moUnit}`
                : 'N/A'}
            </span>{' '}
            · LTV{' '}
            <span className="font-mono font-medium text-slate-700">
              {formatCurrency(unitEconomics.ltv, true)}
            </span>
          </p>
          <p className="tabular-nums">
            {t.kpi.quickRatio}{' '}
            <span className="font-mono font-medium text-slate-700">
              {Number.isFinite(unitEconomics.quickRatio) ? `${unitEconomics.quickRatio.toFixed(1)}x` : '∞'}
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
