import React, { useEffect, useMemo, useState } from 'react';
import { X, ArrowLeftRight, Check } from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import {
  ModelInputs,
  RunwaySummary,
  formatCurrency,
  runFinancialModel,
} from '../lib/finance';
import { SCENARIO_PRESETS } from '../lib/presets';
import { Translations, useI18n } from '../lib/i18n';

type ScenarioOptionId = 'current' | 'aggressive' | 'conservative' | 'base';
type ComparisonMetric = 'cash' | 'mrr' | 'netCashFlow';

interface ScenarioComparisonDrawerProps {
  isOpen: boolean;
  currentInputs: ModelInputs;
  currentLabel: string;
  onClose: () => void;
  onAdoptScenario: (inputs: ModelInputs, presetId: string | null) => void;
}

interface ResolvedScenario {
  id: ScenarioOptionId;
  label: string;
  description: string;
  inputs: ModelInputs;
  summary: RunwaySummary;
  presetId: string | null;
}

interface ComparePoint {
  dateLabel: string;
  fullDateLabel: string;
  monthIndex: number;
  valueA: number;
  valueB: number;
  delta: number;
}

interface CompareTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ComparePoint }>;
  labelA: string;
  labelB: string;
  metricTitle: string;
  t: Translations;
}

function CompareTooltip({ active, payload, labelA, labelB, metricTitle, t }: CompareTooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const pt = payload[0].payload;

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-md p-3.5 text-xs min-w-[235px] space-y-2">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-1.5">
        <span className="font-semibold text-slate-900">{pt.fullDateLabel}</span>
        <span className="font-mono text-[11px] text-slate-500">{metricTitle}</span>
      </div>
      <div className="space-y-1.5 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-blue-700 font-medium truncate max-w-[130px]">{labelA}</span>
          <span className="font-semibold text-slate-900">{formatCurrency(pt.valueA)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-teal-700 font-medium truncate max-w-[130px]">{labelB}</span>
          <span className="font-semibold text-slate-900">{formatCurrency(pt.valueB)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 pt-1.5 border-t border-slate-100">
          <span className="font-sans text-slate-600">{t.compare.spreadLabel}</span>
          <span className={pt.delta >= 0 ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
            {pt.delta >= 0 ? '+' : ''}
            {formatCurrency(pt.delta)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function ScenarioComparisonDrawer({
  isOpen,
  currentInputs,
  currentLabel,
  onClose,
  onAdoptScenario,
}: ScenarioComparisonDrawerProps) {
  const { locale, t } = useI18n();
  const [leftId, setLeftId] = useState<ScenarioOptionId>('aggressive');
  const [rightId, setRightId] = useState<ScenarioOptionId>('conservative');
  const [chartMetric, setChartMetric] = useState<ComparisonMetric>('cash');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const options = useMemo<Array<{ id: ScenarioOptionId; label: string }>>(() => {
    return [
      { id: 'aggressive', label: t.presets.aggressive.label },
      { id: 'conservative', label: t.presets.conservative.label },
      { id: 'base', label: t.presets.base.label },
      { id: 'current', label: t.compare.currentPrefix(currentLabel) },
    ];
  }, [currentLabel, t]);

  const resolveScenario = (id: ScenarioOptionId): ResolvedScenario => {
    if (id === 'current') {
      return {
        id: 'current',
        label: t.compare.currentPrefix(currentLabel),
        description: t.compare.currentDesc,
        inputs: currentInputs,
        summary: runFinancialModel(currentInputs, false, locale),
        presetId: null,
      };
    }

    const preset = SCENARIO_PRESETS.find((p) => p.id === id) ?? SCENARIO_PRESETS[0];
    const localizedPreset = t.presets[preset.id];
    const alignedInputs: ModelInputs = {
      ...preset.inputs,
      startMonthIso: currentInputs.startMonthIso,
      horizonMonths: currentInputs.horizonMonths,
    };

    return {
      id,
      label: localizedPreset?.label ?? preset.label,
      description: localizedPreset?.description ?? preset.description,
      inputs: alignedInputs,
      summary: runFinancialModel(alignedInputs, false, locale),
      presetId: preset.id,
    };
  };

  const scenarioA = useMemo(() => resolveScenario(leftId), [leftId, currentInputs, currentLabel, locale, t]);
  const scenarioB = useMemo(() => resolveScenario(rightId), [rightId, currentInputs, currentLabel, locale, t]);

  const chartSeries: ComparePoint[] = useMemo(() => {
    return scenarioA.summary.months.map((mA, idx) => {
      const mB = scenarioB.summary.months[idx];
      const valueA =
        chartMetric === 'cash'
          ? mA.endingCash
          : chartMetric === 'mrr'
          ? mA.endingMrr
          : mA.netCashFlow;
      const valueB =
        chartMetric === 'cash'
          ? mB?.endingCash ?? 0
          : chartMetric === 'mrr'
          ? mB?.endingMrr ?? 0
          : mB?.netCashFlow ?? 0;

      return {
        monthIndex: mA.monthIndex,
        dateLabel: mA.dateLabel,
        fullDateLabel: mA.fullDateLabel,
        valueA,
        valueB,
        delta: valueA - valueB,
      };
    });
  }, [scenarioA, scenarioB, chartMetric]);

  if (!isOpen) return null;

  const sA = scenarioA.summary;
  const sB = scenarioB.summary;
  const iA = scenarioA.inputs;
  const iB = scenarioB.inputs;

  const formatRunwayShort = (summary: RunwaySummary): string => {
    if (summary.runwayStatus === 'default-alive') return t.kpi.defaultAlive;
    if (summary.runwayMonths !== null) return `${summary.runwayMonths.toFixed(1)} ${t.kpi.moUnit}`;
    return `60+ ${t.kpi.moUnit}`;
  };

  const metricTitle =
    chartMetric === 'cash'
      ? t.compare.tabCash
      : chartMetric === 'mrr'
      ? t.compare.tabMrr
      : t.compare.tabNetCashFlow;

  const handleSwap = () => {
    setLeftId(rightId);
    setRightId(leftId);
  };

  const runwayVarianceText = (() => {
    if (sA.runwayStatus === 'default-alive' && sB.runwayStatus === 'default-alive') {
      return t.compare.bothDefaultAlive;
    }
    if (sA.runwayStatus === 'default-alive' && sB.runwayMonths !== null) {
      return t.compare.aDefaultAlive;
    }
    if (sB.runwayStatus === 'default-alive' && sA.runwayMonths !== null) {
      return t.compare.bDefaultAlive;
    }
    if (sA.runwayMonths !== null && sB.runwayMonths !== null) {
      const diff = sA.runwayMonths - sB.runwayMonths;
      return `${diff >= 0 ? '+' : ''}${diff.toFixed(1)} ${t.kpi.moUnit}`;
    }
    return '—';
  })();

  const breakEvenVarianceText = (() => {
    if (sA.breakEvenMonthIndex !== null && sB.breakEvenMonthIndex !== null) {
      const diff = sA.breakEvenMonthIndex - sB.breakEvenMonthIndex;
      if (diff === 0) return t.compare.sameMonth;
      return diff < 0 ? t.compare.monthsEarlier(Math.abs(diff)) : t.compare.monthsLater(diff);
    }
    if (sA.breakEvenMonthIndex !== null) return t.compare.onlyABreaksEven;
    if (sB.breakEvenMonthIndex !== null) return t.compare.onlyBBreaksEven;
    return t.compare.neither60m;
  })();

  const comparisonRows: Array<{
    label: string;
    valA: string;
    subA?: string;
    valB: string;
    subB?: string;
    delta: string;
    deltaTone?: 'good' | 'bad' | 'neutral';
  }> = [
    {
      label: t.compare.rowRunway,
      valA: formatRunwayShort(sA),
      subA: sA.zeroCashDateLabel
        ? `${t.kpi.zeroCashDate} ${sA.zeroCashDateLabel}`
        : `${t.kpi.cashTrough} ${formatCurrency(sA.lowestCashBalance, true)}`,
      valB: formatRunwayShort(sB),
      subB: sB.zeroCashDateLabel
        ? `${t.kpi.zeroCashDate} ${sB.zeroCashDateLabel}`
        : `${t.kpi.cashTrough} ${formatCurrency(sB.lowestCashBalance, true)}`,
      delta: runwayVarianceText,
      deltaTone:
        sA.runwayStatus === 'default-alive' && sB.runwayStatus !== 'default-alive'
          ? 'good'
          : sA.runwayMonths !== null && sB.runwayMonths !== null
          ? sA.runwayMonths >= sB.runwayMonths
            ? 'good'
            : 'bad'
          : 'neutral',
    },
    {
      label: t.compare.rowBreakEven,
      valA: sA.breakEvenMonthIndex ? t.kpi.monthNum(sA.breakEvenMonthIndex) : t.kpi.beyond60m,
      subA: sA.breakEvenDateLabel
        ? `${sA.breakEvenDateLabel} (${formatCurrency(sA.breakEvenMrr ?? 0, true)} MRR)`
        : t.kpi.notReached5y,
      valB: sB.breakEvenMonthIndex ? t.kpi.monthNum(sB.breakEvenMonthIndex) : t.kpi.beyond60m,
      subB: sB.breakEvenDateLabel
        ? `${sB.breakEvenDateLabel} (${formatCurrency(sB.breakEvenMrr ?? 0, true)} MRR)`
        : t.kpi.notReached5y,
      delta: breakEvenVarianceText,
      deltaTone:
        sA.breakEvenMonthIndex !== null &&
        (sB.breakEvenMonthIndex === null || sA.breakEvenMonthIndex < sB.breakEvenMonthIndex)
          ? 'good'
          : sB.breakEvenMonthIndex !== null &&
            (sA.breakEvenMonthIndex === null || sA.breakEvenMonthIndex > sB.breakEvenMonthIndex)
          ? 'bad'
          : 'neutral',
    },
    {
      label: t.compare.rowFundraising,
      valA: sA.totalFundraisingRaised > 0 ? `+${formatCurrency(sA.totalFundraisingRaised, true)}` : '$0',
      subA:
        sA.activeFundraisingCount > 0
          ? t.compare.roundsCount(sA.activeFundraisingCount)
          : t.compare.bootstrapped,
      valB: sB.totalFundraisingRaised > 0 ? `+${formatCurrency(sB.totalFundraisingRaised, true)}` : '$0',
      subB:
        sB.activeFundraisingCount > 0
          ? t.compare.roundsCount(sB.activeFundraisingCount)
          : t.compare.bootstrapped,
      delta: `${sA.totalFundraisingRaised - sB.totalFundraisingRaised >= 0 ? '+' : ''}${formatCurrency(
        sA.totalFundraisingRaised - sB.totalFundraisingRaised,
        true
      )}`,
      deltaTone: 'neutral',
    },
    {
      label: t.compare.rowEndingCash(currentInputs.horizonMonths),
      valA: formatCurrency(sA.endingCashAtHorizon, true),
      valB: formatCurrency(sB.endingCashAtHorizon, true),
      delta: `${sA.endingCashAtHorizon - sB.endingCashAtHorizon >= 0 ? '+' : ''}${formatCurrency(
        sA.endingCashAtHorizon - sB.endingCashAtHorizon,
        true
      )}`,
      deltaTone: sA.endingCashAtHorizon >= sB.endingCashAtHorizon ? 'good' : 'bad',
    },
    {
      label: t.compare.rowEndingMrr(currentInputs.horizonMonths),
      valA: formatCurrency(sA.endingMrrAtHorizon, true),
      subA: `${formatCurrency(sA.endingMrrAtHorizon * 12, true)} ARR`,
      valB: formatCurrency(sB.endingMrrAtHorizon, true),
      subB: `${formatCurrency(sB.endingMrrAtHorizon * 12, true)} ARR`,
      delta: `${sA.endingMrrAtHorizon - sB.endingMrrAtHorizon >= 0 ? '+' : ''}${formatCurrency(
        sA.endingMrrAtHorizon - sB.endingMrrAtHorizon,
        true
      )}/${t.kpi.moUnit}`,
      deltaTone: sA.endingMrrAtHorizon >= sB.endingMrrAtHorizon ? 'good' : 'bad',
    },
    {
      label: t.compare.rowPeakBurn,
      valA: `${formatCurrency(sA.peakNetBurn, true)}/${t.kpi.moUnit}`,
      subA: sA.peakNetBurnMonthLabel,
      valB: `${formatCurrency(sB.peakNetBurn, true)}/${t.kpi.moUnit}`,
      subB: sB.peakNetBurnMonthLabel,
      delta: `${sA.peakNetBurn - sB.peakNetBurn >= 0 ? '+' : ''}${formatCurrency(
        sA.peakNetBurn - sB.peakNetBurn,
        true
      )}/${t.kpi.moUnit}`,
      deltaTone: sA.peakNetBurn <= sB.peakNetBurn ? 'good' : 'bad',
    },
    {
      label: t.compare.rowNetGrowth,
      valA: `${sA.unitEconomics.netMonthlyGrowthRate >= 0 ? '+' : ''}${sA.unitEconomics.netMonthlyGrowthRate.toFixed(1)}%`,
      subA: `${iA.mrrGrowthRate.toFixed(1)}% − ${iA.churnRate.toFixed(1)}%`,
      valB: `${sB.unitEconomics.netMonthlyGrowthRate >= 0 ? '+' : ''}${sB.unitEconomics.netMonthlyGrowthRate.toFixed(1)}%`,
      subB: `${iB.mrrGrowthRate.toFixed(1)}% − ${iB.churnRate.toFixed(1)}%`,
      delta: `${
        sA.unitEconomics.netMonthlyGrowthRate - sB.unitEconomics.netMonthlyGrowthRate >= 0 ? '+' : ''
      }${(sA.unitEconomics.netMonthlyGrowthRate - sB.unitEconomics.netMonthlyGrowthRate).toFixed(1)} pp`,
      deltaTone:
        sA.unitEconomics.netMonthlyGrowthRate >= sB.unitEconomics.netMonthlyGrowthRate ? 'good' : 'bad',
    },
    {
      label: t.compare.rowLtvCac,
      valA: `${sA.unitEconomics.ltvCacRatio.toFixed(1)}x`,
      subA: `${sA.unitEconomics.cacPaybackMonths.toFixed(1)} ${t.kpi.moUnit}`,
      valB: `${sB.unitEconomics.ltvCacRatio.toFixed(1)}x`,
      subB: `${sB.unitEconomics.cacPaybackMonths.toFixed(1)} ${t.kpi.moUnit}`,
      delta: `${
        sA.unitEconomics.ltvCacRatio - sB.unitEconomics.ltvCacRatio >= 0 ? '+' : ''
      }${(sA.unitEconomics.ltvCacRatio - sB.unitEconomics.ltvCacRatio).toFixed(1)}x`,
      deltaTone: sA.unitEconomics.ltvCacRatio >= sB.unitEconomics.ltvCacRatio ? 'good' : 'bad',
    },
    {
      label: t.compare.rowBurnMult,
      valA: sA.unitEconomics.burnMultiple !== null ? `${sA.unitEconomics.burnMultiple.toFixed(2)}x` : 'N/A',
      valB: sB.unitEconomics.burnMultiple !== null ? `${sB.unitEconomics.burnMultiple.toFixed(2)}x` : 'N/A',
      delta:
        sA.unitEconomics.burnMultiple !== null && sB.unitEconomics.burnMultiple !== null
          ? `${
              sA.unitEconomics.burnMultiple - sB.unitEconomics.burnMultiple >= 0 ? '+' : ''
            }${(sA.unitEconomics.burnMultiple - sB.unitEconomics.burnMultiple).toFixed(2)}x`
          : '—',
      deltaTone:
        sA.unitEconomics.burnMultiple !== null && sB.unitEconomics.burnMultiple !== null
          ? sA.unitEconomics.burnMultiple <= sB.unitEconomics.burnMultiple
            ? 'good'
            : 'bad'
          : 'neutral',
    },
    {
      label: t.compare.rowEndingHeadcount(currentInputs.horizonMonths),
      valA: `${sA.endingHeadcountAtHorizon} ${t.hiring.peopleUnit}`,
      subA: t.kpi.plannedHiresCount(sA.totalPlannedHireCount),
      valB: `${sB.endingHeadcountAtHorizon} ${t.hiring.peopleUnit}`,
      subB: t.kpi.plannedHiresCount(sB.totalPlannedHireCount),
      delta: `${sA.endingHeadcountAtHorizon - sB.endingHeadcountAtHorizon >= 0 ? '+' : ''}${
        sA.endingHeadcountAtHorizon - sB.endingHeadcountAtHorizon
      } ${t.compare.headsUnit}`,
      deltaTone: 'neutral',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scenario-comparison-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over Drawer Panel */}
      <div className="relative z-10 w-full max-w-4xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2
              id="scenario-comparison-title"
              className="text-base font-bold text-slate-900 tracking-tight"
            >
              {t.compare.title}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.compare.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.compare.close}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scenario Selectors Strip */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 shrink-0">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-center">
            <div className="space-y-1">
              <label htmlFor="compare-scenario-a" className="flex items-center gap-2 text-xs font-semibold text-blue-700">
                <span className="w-2.5 h-0.5 bg-blue-700 inline-block" />
                <span>{t.compare.scenarioA}</span>
              </label>
              <select
                id="compare-scenario-a"
                value={leftId}
                onChange={(e) => setLeftId(e.target.value as ScenarioOptionId)}
                className="w-full h-9 px-3 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
              >
                {options.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 line-clamp-1">{scenarioA.description}</p>
            </div>

            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap scenarios"
              className="self-center h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>

            <div className="space-y-1">
              <label htmlFor="compare-scenario-b" className="flex items-center gap-2 text-xs font-semibold text-teal-700">
                <span className="w-2.5 h-0.5 bg-teal-700 inline-block" />
                <span>{t.compare.scenarioB}</span>
              </label>
              <select
                id="compare-scenario-b"
                value={rightId}
                onChange={(e) => setRightId(e.target.value as ScenarioOptionId)}
                className="w-full h-9 px-3 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-teal-600"
              >
                {options.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 line-clamp-1">{scenarioB.description}</p>
            </div>
          </div>
        </div>

        {/* Scrollable Comparison Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Dual-Curve Trajectory Chart */}
          <section className="border border-slate-200 rounded-xl p-5 bg-white">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {t.compare.trajectoryTitle(metricTitle, currentInputs.horizonMonths)}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t.compare.directOverlay(scenarioA.label, scenarioB.label)}
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
                {(
                  [
                    { id: 'cash', label: t.compare.tabCash },
                    { id: 'mrr', label: t.compare.tabMrr },
                    { id: 'netCashFlow', label: t.compare.tabNetCashFlow },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setChartMetric(tab.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      chartMetric === tab.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartSeries} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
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
                  <Tooltip
                    content={
                      <CompareTooltip
                        labelA={scenarioA.label}
                        labelB={scenarioB.label}
                        metricTitle={metricTitle}
                        t={t}
                      />
                    }
                  />
                  {chartMetric !== 'mrr' && <ReferenceLine y={0} stroke="#475569" strokeWidth={1.2} />}
                  <Line
                    type="monotone"
                    dataKey="valueA"
                    stroke="#1D4ED8"
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 4, fill: '#1D4ED8', stroke: '#ffffff', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="valueB"
                    stroke="#0F766E"
                    strokeWidth={2.5}
                    strokeDasharray="6 3"
                    dot={false}
                    activeDot={{ r: 4, fill: '#0F766E', stroke: '#ffffff', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Side-by-Side Metric Table */}
          <section className="border border-slate-200 rounded-xl overflow-hidden bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                    <th className="py-3 px-4">{t.compare.colMetric}</th>
                    <th className="py-3 px-4 text-right text-blue-700">{scenarioA.label}</th>
                    <th className="py-3 px-4 text-right text-teal-700">{scenarioB.label}</th>
                    <th className="py-3 px-4 text-right">{t.compare.colVariance}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {comparisonRows.map((row) => {
                    const toneClass =
                      row.deltaTone === 'good'
                        ? 'text-emerald-700'
                        : row.deltaTone === 'bad'
                        ? 'text-red-700'
                        : 'text-slate-600';

                    return (
                      <tr key={row.label} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-medium text-slate-900">{row.label}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          <div className="font-semibold text-slate-900">{row.valA}</div>
                          {row.subA && <div className="text-[11px] font-sans text-slate-500 mt-0.5">{row.subA}</div>}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          <div className="font-semibold text-slate-900">{row.valB}</div>
                          {row.subB && <div className="text-[11px] font-sans text-slate-500 mt-0.5">{row.subB}</div>}
                        </td>
                        <td className={`py-3 px-4 text-right font-mono tabular-nums font-medium ${toneClass}`}>
                          {row.delta}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Sticky Drawer Action Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <p className="text-xs text-slate-500">{t.compare.footerHint}</p>
          <div className="flex flex-wrap items-center gap-2">
            {scenarioA.id !== 'current' && (
              <button
                type="button"
                onClick={() => {
                  onAdoptScenario(structuredClone(scenarioA.inputs), scenarioA.presetId);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{t.compare.loadScenario(scenarioA.label)}</span>
              </button>
            )}
            {scenarioB.id !== 'current' && (
              <button
                type="button"
                onClick={() => {
                  onAdoptScenario(structuredClone(scenarioB.inputs), scenarioB.presetId);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{t.compare.loadScenario(scenarioB.label)}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.compare.close}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
