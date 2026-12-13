import React, { useState } from 'react';
import { RotateCcw, Bookmark, X, Plus, Trash2, Columns2 } from 'lucide-react';
import {
  DEFAULT_PAYROLL_OVERHEAD,
  FundraisingRound,
  ModelInputs,
  PayrollOverheadBreakdown,
  RunwaySummary,
  formatCurrency,
  getMonthLabels,
  getTotalOverheadPct,
} from '../lib/finance';
import { FUNDRAISING_TEMPLATES, SCENARIO_PRESETS } from '../lib/presets';
import { useI18n } from '../lib/i18n';

interface AssumptionsSidebarProps {
  inputs: ModelInputs;
  summary: RunwaySummary;
  activePresetId: string | null;
  hasBaseline: boolean;
  onUpdate: <K extends keyof ModelInputs>(key: K, value: ModelInputs[K]) => void;
  onApplyPreset: (presetId: string) => void;
  onReset: () => void;
  onToggleBaseline: () => void;
  onOpenCompare: () => void;
}

interface SliderControlProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  prefix?: string;
  suffix?: string;
  helper?: string;
  onChange: (value: number) => void;
}

function SliderControl({
  id,
  label,
  value,
  min,
  max,
  step,
  prefix,
  suffix,
  helper,
  onChange,
}: SliderControlProps) {
  const clampedForSlider = Math.min(max, Math.max(min, value));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium text-slate-700 leading-tight">
          {label}
        </label>
        <div className="flex items-center border border-slate-200 bg-slate-50 rounded-md px-2 py-1 focus-within:border-blue-600 focus-within:bg-white transition-colors">
          {prefix && <span className="text-xs font-mono text-slate-400 mr-0.5 select-none">{prefix}</span>}
          <input
            id={id}
            type="number"
            value={Number.isFinite(value) ? value : 0}
            step={step}
            min={0}
            onChange={(e) => {
              const parsed = parseFloat(e.target.value);
              onChange(Number.isFinite(parsed) ? Math.max(0, parsed) : 0);
            }}
            className="w-20 bg-transparent text-right text-[13px] font-mono font-medium tabular-nums text-slate-900 focus:outline-none"
          />
          {suffix && <span className="text-xs font-mono text-slate-400 ml-0.5 select-none">{suffix}</span>}
        </div>
      </div>

      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={clampedForSlider}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="ledger-slider"
      />

      {helper && <p className="text-[11px] text-slate-500 leading-snug">{helper}</p>}
    </div>
  );
}

export function AssumptionsSidebar({
  inputs,
  summary,
  activePresetId,
  hasBaseline,
  onUpdate,
  onApplyPreset,
  onReset,
  onToggleBaseline,
  onOpenCompare,
}: AssumptionsSidebarProps) {
  const { locale, setLocale, t } = useI18n();
  const [showAddRound, setShowAddRound] = useState(false);
  const [newRoundName, setNewRoundName] = useState('Seed Extension');
  const [newRoundMonth, setNewRoundMonth] = useState(10);
  const [newRoundAmount, setNewRoundAmount] = useState(1500000);
  const [newRoundDilution, setNewRoundDilution] = useState(12);

  const netGrowth = inputs.mrrGrowthRate - inputs.churnRate;
  const overhead = inputs.payrollOverhead ?? DEFAULT_PAYROLL_OVERHEAD;
  const totalOverheadPct = getTotalOverheadPct(overhead);
  const overheadMultiplier = 1 + totalOverheadPct / 100;
  const existingBasePayroll = inputs.existingHeadcount * inputs.avgExistingMonthlyCost;
  const existingLoadedPayroll = existingBasePayroll * overheadMultiplier;
  const existingOverheadCost = existingLoadedPayroll - existingBasePayroll;
  const rounds = inputs.fundraisingRounds ?? [];

  const updateOverhead = <K extends keyof PayrollOverheadBreakdown>(key: K, value: number) => {
    onUpdate('payrollOverhead', {
      ...overhead,
      [key]: Math.max(0, Math.min(40, value)),
    });
  };

  const monthOptions = Array.from({ length: inputs.horizonMonths }, (_, i) => ({
    num: i + 1,
    short: getMonthLabels(inputs.startMonthIso, i, locale).short,
  }));

  const handleAddRound = (e: React.FormEvent) => {
    e.preventDefault();
    const round: FundraisingRound = {
      id: `round-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: newRoundName.trim() || (locale === 'ru' ? 'Раунд финансирования' : 'Funding Round'),
      month: Math.min(inputs.horizonMonths, Math.max(1, newRoundMonth)),
      amount: Math.max(10000, newRoundAmount),
      dilutionPct: Math.max(0, Math.min(80, newRoundDilution)),
      enabled: true,
    };
    onUpdate(
      'fundraisingRounds',
      [...rounds, round].sort((a, b) => a.month - b.month)
    );
    setShowAddRound(false);
  };

  const handleQuickAddRound = (tpl: (typeof FUNDRAISING_TEMPLATES)[number]) => {
    const round: FundraisingRound = {
      id: `round-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: tpl.name,
      month: Math.min(inputs.horizonMonths, tpl.defaultMonth),
      amount: tpl.amount,
      dilutionPct: tpl.dilutionPct,
      enabled: true,
    };
    onUpdate(
      'fundraisingRounds',
      [...rounds, round].sort((a, b) => a.month - b.month)
    );
  };

  const updateRound = (id: string, patch: Partial<FundraisingRound>) => {
    const next = rounds
      .map((r) => (r.id === id ? { ...r, ...patch } : r))
      .sort((a, b) => a.month - b.month);
    onUpdate('fundraisingRounds', next);
  };

  const removeRound = (id: string) => {
    onUpdate(
      'fundraisingRounds',
      rounds.filter((r) => r.id !== id)
    );
  };

  const moUnit = locale === 'ru' ? 'мес' : 'mo';

  return (
    <aside className="w-full lg:w-[344px] xl:w-[364px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
      {/* Scenario Presets, Language Switch & Comparison Controls */}
      <div className="p-5 border-b border-slate-200 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 tracking-tight">
            {t.sidebar.scenarioModel}
          </h2>
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              role="group"
              aria-label="Language"
              className="inline-flex items-center p-0.5 bg-slate-100 rounded-md text-[11px] font-mono"
            >
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                  locale === 'en' ? 'bg-white text-slate-900 font-semibold shadow-2xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale('ru')}
                className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                  locale === 'ru' ? 'bg-white text-slate-900 font-semibold shadow-2xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                RU
              </button>
            </div>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title={t.sidebar.reset}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.sidebar.reset}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
          {SCENARIO_PRESETS.map((preset) => {
            const isActive = activePresetId === preset.id;
            const localizedPreset = t.presets[preset.id];
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset.id)}
                className={`px-1.5 py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title={localizedPreset?.label ?? preset.label}
              >
                {localizedPreset?.shortLabel ?? preset.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenCompare}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-900 bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Columns2 className="w-3.5 h-3.5 shrink-0" />
            <span>{t.sidebar.compare}</span>
          </button>

          <button
            type="button"
            onClick={onToggleBaseline}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              hasBaseline
                ? 'border-blue-200 bg-blue-50/70 text-blue-800 hover:bg-blue-50'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {hasBaseline ? <X className="w-3.5 h-3.5 shrink-0" /> : <Bookmark className="w-3.5 h-3.5 shrink-0" />}
            <span>{hasBaseline ? t.sidebar.clearPin : t.sidebar.pinOverlay}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Model Inputs */}
      <div className="p-5 space-y-6 overflow-y-auto">
        {/* Section 1: Treasury & Horizon */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h3 className="text-xs font-semibold text-slate-900 tracking-tight">
              {t.sidebar.treasuryHorizon}
            </h3>
            <span className="text-[11px] font-mono text-slate-500 tabular-nums">
              {formatCurrency(inputs.startingCash, true)} {t.sidebar.cashSuffix}
            </span>
          </div>

          <SliderControl
            id="starting-cash"
            label={t.sidebar.startingCash}
            value={inputs.startingCash}
            min={50000}
            max={10000000}
            step={25000}
            prefix="$"
            onChange={(v) => onUpdate('startingCash', v)}
          />

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="start-month" className="block text-[12px] font-medium text-slate-600">
                {t.sidebar.startMonth}
              </label>
              <input
                id="start-month"
                type="month"
                value={inputs.startMonthIso}
                onChange={(e) => {
                  if (e.target.value) onUpdate('startMonthIso', e.target.value);
                }}
                className="w-full h-9 px-2.5 text-xs font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-[12px] font-medium text-slate-600">{t.sidebar.horizon}</span>
              <div className="grid grid-cols-3 gap-0.5 p-0.5 h-9 bg-slate-100 rounded-md">
                {([18, 24, 36] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onUpdate('horizonMonths', m)}
                    className={`text-xs font-mono font-medium rounded transition-colors cursor-pointer ${
                      inputs.horizonMonths === m
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m}{t.sidebar.monthsShort}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <hr className="border-slate-200" />

        {/* Section 2: Future Fundraising Rounds */}
        <section className="space-y-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-900 tracking-tight">
              {t.sidebar.fundraisingRounds}
            </h3>
            <button
              type="button"
              onClick={() => setShowAddRound((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddRound ? t.sidebar.cancel : t.sidebar.addRound}</span>
            </button>
          </div>

          {summary.activeFundraisingCount > 0 && (
            <div className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2 flex items-center justify-between gap-2">
              <span className="font-mono tabular-nums text-slate-900 font-medium">
                +{formatCurrency(summary.totalFundraisingRaised, true)} {t.sidebar.injected}
              </span>
              <span className="font-mono tabular-nums text-emerald-700 font-medium text-right">
                {summary.fundraisingAchievesDefaultAlive
                  ? t.sidebar.reachesDefaultAlive
                  : summary.runwayExtensionMonths !== null && summary.runwayExtensionMonths > 0
                  ? t.sidebar.moRunwayAdded(summary.runwayExtensionMonths.toFixed(1))
                  : t.sidebar.activeInModel}
              </span>
            </div>
          )}

          {showAddRound && (
            <form
              onSubmit={handleAddRound}
              className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5"
            >
              <div className="space-y-1">
                <label htmlFor="round-name" className="block text-[11px] font-medium text-slate-600">
                  {t.sidebar.roundName}
                </label>
                <input
                  id="round-name"
                  type="text"
                  value={newRoundName}
                  onChange={(e) => setNewRoundName(e.target.value)}
                  placeholder="Series A"
                  className="w-full h-8 px-2.5 text-xs bg-white border border-slate-200 rounded text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label htmlFor="round-month" className="block text-[11px] font-medium text-slate-600">
                    {t.sidebar.closingMonth}
                  </label>
                  <select
                    id="round-month"
                    value={Math.min(inputs.horizonMonths, newRoundMonth)}
                    onChange={(e) => setNewRoundMonth(Number(e.target.value))}
                    className="w-full h-8 px-2 text-xs font-mono bg-white border border-slate-200 rounded text-slate-900 focus:outline-none focus:border-blue-600"
                  >
                    {monthOptions.map((opt) => (
                      <option key={opt.num} value={opt.num}>
                        {t.sidebar.moPrefix} {opt.num} ({opt.short})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="round-amount" className="block text-[11px] font-medium text-slate-600">
                    {t.sidebar.netCash}
                  </label>
                  <input
                    id="round-amount"
                    type="number"
                    min={10000}
                    step={50000}
                    value={newRoundAmount}
                    onChange={(e) => setNewRoundAmount(Number(e.target.value) || 0)}
                    className="w-full h-8 px-2 text-xs font-mono tabular-nums text-right bg-white border border-slate-200 rounded text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-1.5">
                  <label htmlFor="round-dilution" className="text-[11px] text-slate-600">
                    {t.sidebar.estDilution}
                  </label>
                  <input
                    id="round-dilution"
                    type="number"
                    min={0}
                    max={60}
                    step={1}
                    value={newRoundDilution}
                    onChange={(e) => setNewRoundDilution(Number(e.target.value) || 0)}
                    className="w-14 h-7 px-1.5 text-xs font-mono tabular-nums text-right bg-white border border-slate-200 rounded text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                  <span className="text-[11px] font-mono text-slate-400">%</span>
                </div>

                <button
                  type="submit"
                  className="px-3 py-1.5 bg-slate-900 text-white text-xs font-medium rounded-md hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {t.sidebar.addRaise}
                </button>
              </div>
            </form>
          )}

          {rounds.length > 0 ? (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
              {rounds.map((round) => (
                <div
                  key={round.id}
                  className={`p-2.5 space-y-2 ${round.enabled ? 'bg-white' : 'bg-slate-50/70'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={round.enabled}
                        onChange={(e) => updateRound(round.id, { enabled: e.target.checked })}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer shrink-0"
                      />
                      <span
                        className={`text-xs font-medium truncate ${
                          round.enabled ? 'text-slate-900' : 'text-slate-400 line-through'
                        }`}
                      >
                        {round.name}
                      </span>
                    </label>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                        {round.dilutionPct}% {t.sidebar.dilutionShort}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeRound(round.id)}
                        aria-label={`Remove ${round.name}`}
                        className="p-1 text-slate-400 hover:text-red-700 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pl-5">
                    <select
                      aria-label={`Closing month for ${round.name}`}
                      value={Math.min(inputs.horizonMonths, round.month)}
                      onChange={(e) => updateRound(round.id, { month: Number(e.target.value) })}
                      className="h-7 px-1.5 text-[11px] font-mono bg-slate-50 border border-slate-200 rounded text-slate-800 focus:outline-none focus:border-blue-600 focus:bg-white"
                    >
                      {monthOptions.map((opt) => (
                        <option key={opt.num} value={opt.num}>
                          {t.sidebar.moPrefix} {opt.num} · {opt.short}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center h-7 px-1.5 bg-slate-50 border border-slate-200 rounded focus-within:border-blue-600 focus-within:bg-white">
                      <span className="text-[11px] font-mono text-slate-400 mr-0.5">$</span>
                      <input
                        type="number"
                        aria-label={`Net cash raised for ${round.name}`}
                        min={0}
                        step={50000}
                        value={round.amount}
                        onChange={(e) =>
                          updateRound(round.id, { amount: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="w-full bg-transparent text-right text-[11px] font-mono tabular-nums text-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-slate-500 leading-snug">{t.sidebar.fundraisingHint}</p>
          )}

          {/* Quick-add round presets */}
          <div className="flex flex-wrap gap-1.5">
            {FUNDRAISING_TEMPLATES.map((tpl) => (
              <button
                key={tpl.name}
                type="button"
                onClick={() => handleQuickAddRound(tpl)}
                className="px-2 py-1 text-[11px] font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
              >
                + {tpl.name} ({formatCurrency(tpl.amount, true)})
              </button>
            ))}
          </div>
        </section>

        <hr className="border-slate-200" />

        {/* Section 3: Revenue, Growth & Churn */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h3 className="text-xs font-semibold text-slate-900 tracking-tight">
              {t.sidebar.revenueRetention}
            </h3>
            <span
              className={`text-[11px] font-mono tabular-nums ${
                netGrowth > 0 ? 'text-emerald-700' : netGrowth < 0 ? 'text-red-700' : 'text-slate-500'
              }`}
            >
              {netGrowth >= 0 ? '+' : ''}
              {netGrowth.toFixed(1)}% {t.sidebar.netMoM}
            </span>
          </div>

          <SliderControl
            id="starting-mrr"
            label={t.sidebar.startingMrr}
            value={inputs.startingMrr}
            min={0}
            max={500000}
            step={1000}
            prefix="$"
            onChange={(v) => onUpdate('startingMrr', v)}
          />

          <SliderControl
            id="mrr-growth"
            label={t.sidebar.grossMrrGrowth}
            value={inputs.mrrGrowthRate}
            min={0}
            max={35}
            step={0.5}
            suffix="%"
            onChange={(v) => onUpdate('mrrGrowthRate', v)}
          />

          <SliderControl
            id="monthly-churn"
            label={t.sidebar.monthlyMrrChurn}
            value={inputs.churnRate}
            min={0}
            max={15}
            step={0.2}
            suffix="%"
            helper={t.sidebar.annualizedChurnHelper(
              ((1 - Math.pow(1 - inputs.churnRate / 100, 12)) * 100).toFixed(1)
            )}
            onChange={(v) => onUpdate('churnRate', v)}
          />

          <SliderControl
            id="gross-margin"
            label={t.sidebar.grossMargin}
            value={inputs.grossMargin}
            min={30}
            max={98}
            step={1}
            suffix="%"
            onChange={(v) => onUpdate('grossMargin', v)}
          />
        </section>

        <hr className="border-slate-200" />

        {/* Section 4: Operating Cost Base & Payroll Tax/Benefits Multiplier */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h3 className="text-xs font-semibold text-slate-900 tracking-tight">
              {t.sidebar.payrollBurnBase}
            </h3>
            <span className="text-[11px] font-mono text-slate-500 tabular-nums">
              {formatCurrency(existingLoadedPayroll + inputs.monthlyOpex, true)}/{moUnit}
            </span>
          </div>

          <SliderControl
            id="existing-headcount"
            label={t.sidebar.currentHeadcount}
            value={inputs.existingHeadcount}
            min={1}
            max={50}
            step={1}
            onChange={(v) => onUpdate('existingHeadcount', Math.round(v))}
          />

          <SliderControl
            id="avg-monthly-cost"
            label={t.sidebar.avgBaseSalaryMo}
            value={inputs.avgExistingMonthlyCost}
            min={3000}
            max={25000}
            step={250}
            prefix="$"
            helper={t.sidebar.payrollBaseHelper(
              formatCurrency(existingBasePayroll),
              formatCurrency(existingOverheadCost),
              formatCurrency(existingLoadedPayroll)
            )}
            onChange={(v) => onUpdate('avgExistingMonthlyCost', v)}
          />

          {/* Detailed Payroll Tax & Benefits Multiplier Box */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-slate-900">
                  {t.sidebar.payrollOverheadTitle}
                </span>
                <p className="text-[11px] text-slate-500 leading-snug">
                  {t.sidebar.payrollOverheadSubtitle}
                </p>
              </div>
              <div className="text-right font-mono tabular-nums shrink-0">
                <div className="text-xs font-semibold text-blue-700">
                  {overheadMultiplier.toFixed(3)}×
                </div>
                <div className="text-[10px] text-slate-500">+{totalOverheadPct.toFixed(2)}%</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label htmlFor="oh-fica" className="block text-[11px] text-slate-600">
                  {t.sidebar.fica}
                </label>
                <div className="flex items-center h-7 px-2 bg-white border border-slate-200 rounded focus-within:border-blue-600">
                  <input
                    id="oh-fica"
                    type="number"
                    min={0}
                    max={25}
                    step={0.05}
                    value={overhead.ficaTaxPct}
                    onChange={(e) => updateOverhead('ficaTaxPct', parseFloat(e.target.value) || 0)}
                    className="w-full bg-transparent text-right text-[11px] font-mono tabular-nums text-slate-900 focus:outline-none"
                  />
                  <span className="text-[10px] font-mono text-slate-400 ml-0.5">%</span>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="oh-health" className="block text-[11px] text-slate-600">
                  {t.sidebar.healthDental}
                </label>
                <div className="flex items-center h-7 px-2 bg-white border border-slate-200 rounded focus-within:border-blue-600">
                  <input
                    id="oh-health"
                    type="number"
                    min={0}
                    max={30}
                    step={0.5}
                    value={overhead.healthBenefitsPct}
                    onChange={(e) =>
                      updateOverhead('healthBenefitsPct', parseFloat(e.target.value) || 0)
                    }
                    className="w-full bg-transparent text-right text-[11px] font-mono tabular-nums text-slate-900 focus:outline-none"
                  />
                  <span className="text-[10px] font-mono text-slate-400 ml-0.5">%</span>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="oh-401k" className="block text-[11px] text-slate-600">
                  {t.sidebar.retirement401k}
                </label>
                <div className="flex items-center h-7 px-2 bg-white border border-slate-200 rounded focus-within:border-blue-600">
                  <input
                    id="oh-401k"
                    type="number"
                    min={0}
                    max={20}
                    step={0.5}
                    value={overhead.retirement401kPct}
                    onChange={(e) =>
                      updateOverhead('retirement401kPct', parseFloat(e.target.value) || 0)
                    }
                    className="w-full bg-transparent text-right text-[11px] font-mono tabular-nums text-slate-900 focus:outline-none"
                  />
                  <span className="text-[10px] font-mono text-slate-400 ml-0.5">%</span>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="oh-ui" className="block text-[11px] text-slate-600">
                  {t.sidebar.futaSutaWc}
                </label>
                <div className="flex items-center h-7 px-2 bg-white border border-slate-200 rounded focus-within:border-blue-600">
                  <input
                    id="oh-ui"
                    type="number"
                    min={0}
                    max={15}
                    step={0.1}
                    value={overhead.unemploymentCompPct}
                    onChange={(e) =>
                      updateOverhead('unemploymentCompPct', parseFloat(e.target.value) || 0)
                    }
                    className="w-full bg-transparent text-right text-[11px] font-mono tabular-nums text-slate-900 focus:outline-none"
                  />
                  <span className="text-[10px] font-mono text-slate-400 ml-0.5">%</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-1.5 pt-0.5">
              {(
                [
                  {
                    label: t.sidebar.overheadLean,
                    preset: {
                      ficaTaxPct: 7.65,
                      healthBenefitsPct: 5.0,
                      retirement401kPct: 1.0,
                      unemploymentCompPct: 1.35,
                    },
                  },
                  {
                    label: t.sidebar.overheadAvg,
                    preset: { ...DEFAULT_PAYROLL_OVERHEAD },
                  },
                  {
                    label: t.sidebar.overheadRich,
                    preset: {
                      ficaTaxPct: 7.65,
                      healthBenefitsPct: 11.5,
                      retirement401kPct: 5.0,
                      unemploymentCompPct: 1.85,
                    },
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onUpdate('payrollOverhead', item.preset)}
                  className="flex-1 py-1 px-1.5 text-[10px] font-medium text-slate-600 bg-white border border-slate-200 rounded hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <SliderControl
            id="monthly-opex"
            label={t.sidebar.monthlyOpex}
            value={inputs.monthlyOpex}
            min={0}
            max={150000}
            step={500}
            prefix="$"
            helper={t.sidebar.monthlyOpexHelper}
            onChange={(v) => onUpdate('monthlyOpex', v)}
          />
        </section>

        <hr className="border-slate-200" />

        {/* Section 5: SaaS Unit Economics */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h3 className="text-xs font-semibold text-slate-900 tracking-tight">
              {t.sidebar.unitEconomics}
            </h3>
            <span className="text-[11px] font-mono text-slate-500">ARPA &amp; CAC</span>
          </div>

          <SliderControl
            id="arpa"
            label={t.sidebar.arpa}
            value={inputs.arpa}
            min={25}
            max={5000}
            step={25}
            prefix="$"
            onChange={(v) => onUpdate('arpa', v)}
          />

          <SliderControl
            id="cac"
            label={t.sidebar.cac}
            value={inputs.cac}
            min={100}
            max={25000}
            step={100}
            prefix="$"
            onChange={(v) => onUpdate('cac', v)}
          />

          <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={inputs.includeCacInBurn}
              onChange={(e) => onUpdate('includeCacInBurn', e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
            />
            <span className="text-xs text-slate-600 leading-snug">{t.sidebar.includeCacLabel}</span>
          </label>
        </section>
      </div>
    </aside>
  );
}
