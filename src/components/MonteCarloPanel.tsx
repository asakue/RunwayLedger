import React, { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { ModelInputs, formatCurrency } from '../lib/finance';
import {
  MonteCarloConfig,
  MonteCarloFanPoint,
  RunwayHistogramBucket,
  runMonteCarloSimulation,
} from '../lib/monteCarlo';
import { Translations, useI18n } from '../lib/i18n';

interface MonteCarloPanelProps {
  inputs: ModelInputs;
}

interface FanChartDatum extends MonteCarloFanPoint {
  rangeOuter: [number, number];
  rangeInner: [number, number];
}

interface FanTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: FanChartDatum }>;
  t: Translations;
}

function FanTooltip({ active, payload, t }: FanTooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const pt = payload[0].payload;

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-md p-3.5 text-xs min-w-[235px] space-y-2">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-1.5">
        <span className="font-semibold text-slate-900">{pt.fullDateLabel}</span>
        <span className="font-mono text-[11px] text-slate-500">{t.kpi.monthNum(pt.monthIndex)}</span>
      </div>
      <div className="space-y-1 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-emerald-700">{t.monteCarlo.p90Upside}</span>
          <span className="text-emerald-700 font-medium">{formatCurrency(pt.p90)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600">P75</span>
          <span className="text-slate-700">{formatCurrency(pt.p75)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 py-1 border-y border-slate-100">
          <span className="font-sans font-semibold text-blue-700">{t.monteCarlo.p50Median}</span>
          <span className="text-blue-700 font-semibold">{formatCurrency(pt.p50)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600">P25</span>
          <span className="text-slate-700">{formatCurrency(pt.p25)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-red-700">{t.monteCarlo.p10Downside}</span>
          <span className="text-red-700 font-medium">{formatCurrency(pt.p10)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100">
          <span className="font-sans text-slate-500">{t.monteCarlo.deterministicBase}</span>
          <span className="text-slate-600">{formatCurrency(pt.deterministic)}</span>
        </div>
      </div>
    </div>
  );
}

interface HistogramTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: RunwayHistogramBucket & { displayLabel: string } }>;
  iterations: number;
  t: Translations;
}

function HistogramTooltip({ active, payload, iterations, t }: HistogramTooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const b = payload[0].payload;

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-md p-3 text-xs min-w-[195px] space-y-1">
      <div className="font-semibold text-slate-900">
        {t.monteCarlo.runwayPrefix} {b.displayLabel}
      </div>
      <div className="font-mono tabular-nums text-slate-700">
        {b.probabilityPct.toFixed(1)}% {t.monteCarlo.probabilityWord}
      </div>
      <div className="text-[11px] font-mono text-slate-500 tabular-nums">
        {t.monteCarlo.trialsOf(b.count.toLocaleString('en-US'), iterations.toLocaleString('en-US'))}
      </div>
    </div>
  );
}

function getBucketColor(tone: RunwayHistogramBucket['tone']): string {
  if (tone === 'critical') return '#DC2626';
  if (tone === 'caution') return '#D97706';
  if (tone === 'default-alive') return '#16A34A';
  return '#1D4ED8';
}

export function MonteCarloPanel({ inputs }: MonteCarloPanelProps) {
  const { locale, t } = useI18n();
  const [config, setConfig] = useState<MonteCarloConfig>({
    iterations: 500,
    growthVolatility: 3.5,
    churnVolatility: 1.0,
    seed: 1,
  });

  const result = useMemo(() => runMonteCarloSimulation(inputs, config, locale), [inputs, config, locale]);

  const fanData: FanChartDatum[] = useMemo(() => {
    return result.fanSeries.map((pt) => ({
      ...pt,
      rangeOuter: [pt.p10, pt.p90],
      rangeInner: [pt.p25, pt.p75],
    }));
  }, [result.fanSeries]);

  const localizedHistogram = useMemo(() => {
    return result.histogram.map((b) => ({
      ...b,
      displayLabel: t.monteCarlo.bucketLabels[b.id] ?? b.label,
    }));
  }, [result.histogram, t]);

  const formatRunwayPercentile = (months: number | null): string => {
    if (months === null) return t.kpi.defaultAlive;
    return `${months.toFixed(1)} ${t.kpi.moUnit}`;
  };

  const survivalTone =
    result.survivalAtHorizonPct >= 80
      ? 'text-emerald-700'
      : result.survivalAtHorizonPct >= 50
      ? 'text-amber-700'
      : 'text-red-700';

  const aliveTone =
    result.defaultAliveProbabilityPct >= 60
      ? 'text-emerald-700'
      : result.defaultAliveProbabilityPct >= 25
      ? 'text-amber-700'
      : 'text-slate-700';

  return (
    <div className="space-y-6">
      {/* Volatility & Iteration Control Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 tracking-tight">
              {t.monteCarlo.title}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t.monteCarlo.subtitle(
                inputs.mrrGrowthRate.toFixed(1),
                config.growthVolatility.toFixed(1),
                inputs.churnRate.toFixed(1),
                config.churnVolatility.toFixed(1),
                config.iterations.toLocaleString('en-US')
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {([250, 500, 1000] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, iterations: n }))}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    config.iterations === n
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.monteCarlo.runsLabel(n)}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setConfig((prev) => ({ ...prev, seed: prev.seed + 1 }))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-900 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-slate-600" />
              <span>{t.monteCarlo.rerunTrials}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1 border-t border-slate-100">
          <div className="space-y-2 pt-3">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="mc-growth-vol" className="font-medium text-slate-700">
                {t.monteCarlo.growthVolLabel}
              </label>
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                ±{config.growthVolatility.toFixed(1)}%
              </span>
            </div>
            <input
              id="mc-growth-vol"
              type="range"
              min={0.5}
              max={10}
              step={0.5}
              value={config.growthVolatility}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, growthVolatility: parseFloat(e.target.value) }))
              }
              className="ledger-slider"
            />
            <p className="text-[11px] text-slate-500">
              {t.monteCarlo.growthVolHelper(
                Math.max(0, inputs.mrrGrowthRate - config.growthVolatility).toFixed(1),
                (inputs.mrrGrowthRate + config.growthVolatility).toFixed(1)
              )}
            </p>
          </div>

          <div className="space-y-2 pt-3">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="mc-churn-vol" className="font-medium text-slate-700">
                {t.monteCarlo.churnVolLabel}
              </label>
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                ±{config.churnVolatility.toFixed(2)}%
              </span>
            </div>
            <input
              id="mc-churn-vol"
              type="range"
              min={0.2}
              max={4.0}
              step={0.1}
              value={config.churnVolatility}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, churnVolatility: parseFloat(e.target.value) }))
              }
              className="ledger-slider"
            />
            <p className="text-[11px] text-slate-500">
              {t.monteCarlo.churnVolHelper(
                Math.max(0.1, inputs.churnRate - config.churnVolatility).toFixed(2),
                (inputs.churnRate + config.churnVolatility).toFixed(2)
              )}
            </p>
          </div>
        </div>
      </section>

      {/* 4-Column Probability Readout Strip */}
      <section className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.monteCarlo.survivalRate(inputs.horizonMonths)}</span>
            <span className={`font-medium ${survivalTone}`}>
              {result.survivalAtHorizonPct >= 80
                ? t.monteCarlo.highConfidence
                : result.survivalAtHorizonPct >= 50
                ? t.monteCarlo.moderateRisk
                : t.monteCarlo.elevatedRisk}
            </span>
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {result.survivalAtHorizonPct.toFixed(1)}%
          </div>
          <p className="text-[11px] text-slate-500">{t.monteCarlo.survivalDesc(inputs.horizonMonths)}</p>
        </div>

        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.monteCarlo.defaultAliveProb}</span>
            <span className={`font-medium ${aliveTone}`}>{t.kpi.selfSustaining}</span>
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {result.defaultAliveProbabilityPct.toFixed(1)}%
          </div>
          <p className="text-[11px] text-slate-500">
            {t.monteCarlo.breakEvenWithin(
              inputs.horizonMonths,
              result.breakEvenWithinHorizonPct.toFixed(1)
            )}
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.monteCarlo.medianRunway}</span>
            <span className="font-mono text-[11px] text-slate-500">{t.monteCarlo.p10p90Spread}</span>
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {formatRunwayPercentile(result.p50RunwayMonths)}
          </div>
          <p className="text-[11px] text-slate-500 font-mono tabular-nums">
            P10: {formatRunwayPercentile(result.p10RunwayMonths)} · P90:{' '}
            {formatRunwayPercentile(result.p90RunwayMonths)}
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.monteCarlo.medianCash(inputs.horizonMonths)}</span>
            <span className="font-mono text-[11px] text-slate-500">{t.monteCarlo.p50Outcome}</span>
          </div>
          <div
            className={`font-mono text-2xl font-semibold tabular-nums ${
              result.p50EndingCash < 0 ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {formatCurrency(result.p50EndingCash, true)}
          </div>
          <p className="text-[11px] text-slate-500 font-mono tabular-nums">
            P10: {formatCurrency(result.p10EndingCash, true)} · P90:{' '}
            {formatCurrency(result.p90EndingCash, true)}
          </p>
        </div>
      </section>

      {/* Chart 1: Cash Balance Confidence Fan Chart */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 tracking-tight">
              {t.monteCarlo.fanTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.monteCarlo.fanSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-blue-700 inline-block" />
              <span>{t.monteCarlo.p50Median}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-600/20 inline-block" />
              <span>{t.monteCarlo.p25p75Band}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-600/10 border border-blue-200 inline-block" />
              <span>{t.monteCarlo.p10p90Band}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 border-t-2 border-dashed border-red-600 inline-block" />
              <span>{t.monteCarlo.p10Downside}</span>
            </span>
          </div>
        </div>

        <div className="h-[310px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={fanData} margin={{ top: 14, right: 16, left: 4, bottom: 4 }}>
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
                width={66}
              />
              <Tooltip content={<FanTooltip t={t} />} />
              <ReferenceLine y={0} stroke="#475569" strokeWidth={1.25} />

              <Area
                type="monotone"
                dataKey="rangeOuter"
                stroke="none"
                fill="#1D4ED8"
                fillOpacity={0.1}
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="rangeInner"
                stroke="none"
                fill="#1D4ED8"
                fillOpacity={0.18}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="p90"
                stroke="#15803D"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="p10"
                stroke="#DC2626"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="p50"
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

      {/* Chart 2: Runway Probability Distribution Histogram */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 tracking-tight">
              {t.monteCarlo.histTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.monteCarlo.histSubtitle}</p>
          </div>
          <div className="text-xs font-mono text-slate-500 tabular-nums">
            {t.sidebar.moPrefix} {inputs.horizonMonths} MRR · P10 {formatCurrency(result.p10EndingMrr, true)} · P50{' '}
            {formatCurrency(result.p50EndingMrr, true)} · P90 {formatCurrency(result.p90EndingMrr, true)}
          </div>
        </div>

        <div className="h-[245px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={localizedHistogram} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis
                dataKey="displayLabel"
                tick={{ fontSize: 11, fill: '#475569', fontFamily: 'IBM Plex Mono, monospace' }}
                tickLine={false}
                axisLine={{ stroke: '#CBD5E1' }}
              />
              <YAxis
                tickFormatter={(v) => `${Math.round(v)}%`}
                tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                tickLine={false}
                axisLine={false}
                width={46}
              />
              <Tooltip content={<HistogramTooltip iterations={result.iterations} t={t} />} />
              <Bar dataKey="probabilityPct" radius={[4, 4, 0, 0]} maxBarSize={52} isAnimationActive={false}>
                {localizedHistogram.map((bucket) => (
                  <Cell key={bucket.id} fill={getBucketColor(bucket.tone)} fillOpacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
