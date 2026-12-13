import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Columns2, Download } from 'lucide-react';
import {
  DEFAULT_PAYROLL_OVERHEAD,
  ModelInputs,
  PlannedHire,
  exportLedgerCsv,
  formatCurrency,
  getHireMonthlyCost,
  getMonthLabels,
  runFinancialModel,
} from './lib/finance';
import { BASELINE_STORAGE_KEY, SCENARIO_PRESETS, STORAGE_KEY } from './lib/presets';
import { useI18n } from './lib/i18n';
import { AssumptionsSidebar } from './components/AssumptionsSidebar';
import { KpiStrip } from './components/KpiStrip';
import { RunwayCharts } from './components/RunwayCharts';
import { MonteCarloPanel } from './components/MonteCarloPanel';
import { HiringPlanPanel } from './components/HiringPlanPanel';
import { UnitEconomicsPanel } from './components/UnitEconomicsPanel';
import { CashLedgerTable } from './components/CashLedgerTable';
import { ScenarioComparisonDrawer } from './components/ScenarioComparisonDrawer';

type ActiveTab = 'overview' | 'hiring' | 'economics' | 'ledger';
type OverviewMode = 'deterministic' | 'montecarlo';

function normalizeInputs(raw: ModelInputs): ModelInputs {
  return {
    ...raw,
    payrollOverhead: raw.payrollOverhead
      ? {
          ficaTaxPct: Number(raw.payrollOverhead.ficaTaxPct) || 0,
          healthBenefitsPct: Number(raw.payrollOverhead.healthBenefitsPct) || 0,
          retirement401kPct: Number(raw.payrollOverhead.retirement401kPct) || 0,
          unemploymentCompPct: Number(raw.payrollOverhead.unemploymentCompPct) || 0,
        }
      : { ...DEFAULT_PAYROLL_OVERHEAD },
    plannedHires: Array.isArray(raw.plannedHires) ? raw.plannedHires : [],
    fundraisingRounds: Array.isArray(raw.fundraisingRounds) ? raw.fundraisingRounds : [],
  };
}

function loadInitialInputs(): { inputs: ModelInputs; presetId: string | null } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { inputs?: ModelInputs; presetId?: string | null };
      if (parsed?.inputs && typeof parsed.inputs.startingCash === 'number') {
        return {
          inputs: normalizeInputs(parsed.inputs),
          presetId: parsed.presetId ?? null,
        };
      }
    }
  } catch {
    // Fallback to default preset if localStorage is unavailable or malformed
  }
  return {
    inputs: structuredClone(SCENARIO_PRESETS[0].inputs),
    presetId: SCENARIO_PRESETS[0].id,
  };
}

function loadBaselineInputs(): ModelInputs | null {
  try {
    const raw = localStorage.getItem(BASELINE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ModelInputs;
      if (parsed && typeof parsed.startingCash === 'number') {
        return normalizeInputs(parsed);
      }
    }
  } catch {
    // Ignore storage read error
  }
  return null;
}

export default function App() {
  const { locale, t } = useI18n();
  const initial = useMemo(() => loadInitialInputs(), []);
  const [inputs, setInputs] = useState<ModelInputs>(initial.inputs);
  const [activePresetId, setActivePresetId] = useState<string | null>(initial.presetId);
  const [baselineInputs, setBaselineInputs] = useState<ModelInputs | null>(() => loadBaselineInputs());
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [overviewMode, setOverviewMode] = useState<OverviewMode>('deterministic');
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'overview', label: t.nav.overview },
    { id: 'hiring', label: t.nav.hiring },
    { id: 'economics', label: t.nav.economics },
    { id: 'ledger', label: t.nav.ledger },
  ];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ inputs, presetId: activePresetId }));
    } catch {
      // Ignore storage quota errors
    }
  }, [inputs, activePresetId]);

  useEffect(() => {
    try {
      if (baselineInputs) {
        localStorage.setItem(BASELINE_STORAGE_KEY, JSON.stringify(baselineInputs));
      } else {
        localStorage.removeItem(BASELINE_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [baselineInputs]);

  const summary = useMemo(() => runFinancialModel(inputs, false, locale), [inputs, locale]);
  const baselineSummary = useMemo(
    () => (baselineInputs ? runFinancialModel(baselineInputs, false, locale) : null),
    [baselineInputs, locale]
  );

  const handleUpdateInput = <K extends keyof ModelInputs>(key: K, value: ModelInputs[K]) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
    setActivePresetId(null);
  };

  const handleApplyPreset = (presetId: string) => {
    const found = SCENARIO_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setInputs(structuredClone(found.inputs));
    setActivePresetId(found.id);
  };

  const handleReset = () => {
    setInputs(structuredClone(SCENARIO_PRESETS[0].inputs));
    setActivePresetId(SCENARIO_PRESETS[0].id);
    setBaselineInputs(null);
  };

  const handleToggleBaseline = () => {
    if (baselineInputs) {
      setBaselineInputs(null);
    } else {
      setBaselineInputs(structuredClone(inputs));
    }
  };

  const handleChangeHires = (nextHires: PlannedHire[]) => {
    setInputs((prev) => ({ ...prev, plannedHires: nextHires }));
    setActivePresetId(null);
  };

  const handleApplyGrowthChurn = (growthRate: number, churnRate: number) => {
    setInputs((prev) => ({
      ...prev,
      mrrGrowthRate: growthRate,
      churnRate,
    }));
    setActivePresetId(null);
  };

  const activeScenarioLabel =
    (activePresetId && t.presets[activePresetId]?.label) || t.headings.customModel;

  const handleExportCsv = () => {
    exportLedgerCsv(summary, activeScenarioLabel, locale);
  };

  const upcomingHires = inputs.plannedHires.filter((h) => h.enabled).slice(0, 4);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-5 sm:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          RunwayLedger
        </button>

        {/* Zone 2: 4 clean single-line text navigation links */}
        <nav
          aria-label="Primary workbench views"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isCurrent = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative py-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isCurrent ? 'text-slate-900 font-semibold' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isCurrent && (
                  <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-slate-900" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.nav.exportCsv}</span>
          </button>
        </div>
      </header>

      {/* Mobile Navigation Bar (non-sticky so mobile sticky cap stays well under 15%) */}
      <nav
        aria-label="Mobile workbench views"
        className="md:hidden bg-white border-b border-slate-200 px-4 flex items-center gap-5 overflow-x-auto"
      >
        {navItems.map((item) => {
          const isCurrent = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`relative py-3 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                isCurrent ? 'text-slate-900 font-semibold' : 'text-slate-500'
              }`}
            >
              {item.label}
              {isCurrent && <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-slate-900" />}
            </button>
          );
        })}
      </nav>

      {/* Main Split Workbench Canvas */}
      <div className="flex-1 flex flex-col lg:flex-row">
        <AssumptionsSidebar
          inputs={inputs}
          summary={summary}
          activePresetId={activePresetId}
          hasBaseline={baselineInputs !== null}
          onUpdate={handleUpdateInput}
          onApplyPreset={handleApplyPreset}
          onReset={handleReset}
          onToggleBaseline={handleToggleBaseline}
          onOpenCompare={() => setIsCompareOpen(true)}
        />

        <main className="flex-1 min-w-0 p-5 sm:p-6 lg:p-8 space-y-6 max-w-[1220px]">
          {/* Contextual Workbench Heading */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                {activeTab === 'overview' && t.headings.overview}
                {activeTab === 'hiring' && t.headings.hiring}
                {activeTab === 'economics' && t.headings.economics}
                {activeTab === 'ledger' && t.headings.ledger}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                <span>{activeScenarioLabel}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{t.headings.forecastMonths(inputs.horizonMonths)}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {t.headings.endingHeadcount(summary.endingHeadcountAtHorizon)}
                </span>
                {summary.activeFundraisingCount > 0 && (
                  <>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-indigo-700 font-medium">
                      {t.headings.plannedRaise(formatCurrency(summary.totalFundraisingRaised, true))}
                    </span>
                  </>
                )}
                {baselineSummary && (
                  <>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="text-blue-700 font-medium">{t.headings.comparingBaseline}</span>
                  </>
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsCompareOpen(true)}
              className="self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Columns2 className="w-3.5 h-3.5 text-slate-600" />
              <span>{t.headings.compareScenarios}</span>
            </button>
          </div>

          {/* Persistent Executive KPI Strip */}
          <KpiStrip
            summary={summary}
            baselineSummary={baselineSummary}
            horizonMonths={inputs.horizonMonths}
          />

          {/* Active Workbench View */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Overview Forecast Mode Switcher: Deterministic vs. Monte Carlo */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
                  <button
                    type="button"
                    onClick={() => setOverviewMode('deterministic')}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      overviewMode === 'deterministic'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.headings.deterministicForecast}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOverviewMode('montecarlo')}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      overviewMode === 'montecarlo'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.headings.monteCarloSimulation}
                  </button>
                </div>

                <p className="text-xs text-slate-500 font-mono tabular-nums">
                  {t.headings.payrollLoad(
                    summary.payrollOverheadMultiplier.toFixed(3),
                    summary.payrollOverheadPct.toFixed(1)
                  )}
                </p>
              </div>

              {overviewMode === 'deterministic' ? (
                <RunwayCharts summary={summary} baselineSummary={baselineSummary} />
              ) : (
                <MonteCarloPanel inputs={inputs} />
              )}

              {/* Compact Bottom Summary Strip: Planned Hires + Unit Economics Snapshot */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {/* Planned Hires Snapshot */}
                <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {t.overviewSummary.scheduledHires}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {t.overviewSummary.activeHiresSummary(
                          summary.totalPlannedHireCount,
                          formatCurrency(summary.totalAnnualizedNewPayroll / 12, true)
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('hiring')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{t.overviewSummary.manageHiringPlan}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {upcomingHires.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 border-t border-slate-100">
                      {t.overviewSummary.noActiveHires}
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 border-t border-slate-100">
                      {upcomingHires.map((hire) => (
                        <div
                          key={hire.id}
                          className="py-2.5 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 truncate">
                              {hire.count > 1 ? `${hire.count}× ` : ''}
                              {hire.role}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {t.departments[hire.department]} ·{' '}
                              {t.overviewSummary.startsMo(
                                hire.startMonth,
                                getMonthLabels(inputs.startMonthIso, hire.startMonth - 1, locale).short
                              )}
                            </p>
                          </div>
                          <span className="font-mono tabular-nums font-medium text-slate-700 shrink-0">
                            +{formatCurrency(getHireMonthlyCost(hire, summary.payrollOverheadPct))}/{locale === 'ru' ? 'мес' : 'mo'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Unit Economics Highlights */}
                <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {t.overviewSummary.unitEconomicsHealth}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {t.overviewSummary.unitEconomicsSubtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('economics')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{t.overviewSummary.sensitivityMatrix}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-slate-100 pt-3 text-xs">
                    <div>
                      <p className="text-slate-500">{t.overviewSummary.customerLtv}</p>
                      <p className="font-mono font-semibold text-slate-900 text-sm tabular-nums mt-0.5">
                        {formatCurrency(summary.unitEconomics.ltv)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">{t.overviewSummary.cacPayback}</p>
                      <p className="font-mono font-semibold text-slate-900 text-sm tabular-nums mt-0.5">
                        {summary.unitEconomics.cacPaybackMonths.toFixed(1)} {t.overviewSummary.monthsWord}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">{t.overviewSummary.burnMultiple12m}</p>
                      <p className="font-mono font-semibold text-slate-900 text-sm tabular-nums mt-0.5">
                        {summary.unitEconomics.burnMultiple !== null
                          ? `${summary.unitEconomics.burnMultiple.toFixed(2)}x`
                          : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">{t.overviewSummary.monthArr(inputs.horizonMonths)}</p>
                      <p className="font-mono font-semibold text-slate-900 text-sm tabular-nums mt-0.5">
                        {formatCurrency(summary.endingMrrAtHorizon * 12, true)}
                      </p>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}

          {activeTab === 'hiring' && (
            <HiringPlanPanel
              inputs={inputs}
              summary={summary}
              onChangeHires={handleChangeHires}
            />
          )}

          {activeTab === 'economics' && (
            <UnitEconomicsPanel
              inputs={inputs}
              summary={summary}
              onApplyGrowthChurn={handleApplyGrowthChurn}
            />
          )}

          {activeTab === 'ledger' && (
            <CashLedgerTable summary={summary} onExportCsv={handleExportCsv} />
          )}
        </main>
      </div>

      {/* Side-by-Side Scenario Comparison Drawer */}
      <ScenarioComparisonDrawer
        isOpen={isCompareOpen}
        currentInputs={inputs}
        currentLabel={activeScenarioLabel}
        onClose={() => setIsCompareOpen(false)}
        onAdoptScenario={(nextInputs, presetId) => {
          setInputs(normalizeInputs(nextInputs));
          setActivePresetId(presetId);
        }}
      />
    </div>
  );
}
