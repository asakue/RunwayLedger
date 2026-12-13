import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { RunwaySummary, formatCurrency } from '../lib/finance';
import { useI18n } from '../lib/i18n';

interface CashLedgerTableProps {
  summary: RunwaySummary;
  onExportCsv: () => void;
}

type LedgerFilter = 'all' | 'burning' | 'profitable' | 'hiring' | 'fundraising';

export function CashLedgerTable({ summary, onExportCsv }: CashLedgerTableProps) {
  const { t } = useI18n();
  const [filter, setFilter] = useState<LedgerFilter>('all');
  const [query, setQuery] = useState('');

  const filteredMonths = useMemo(() => {
    return summary.months.filter((row) => {
      if (filter === 'burning' && row.netCashFlow >= 0) return false;
      if (filter === 'profitable' && row.netCashFlow < 0) return false;
      if (filter === 'hiring' && row.newHiresCount === 0) return false;
      if (filter === 'fundraising' && row.fundraisingInflow <= 0) return false;

      if (query.trim()) {
        const q = query.toLowerCase();
        const matchesDate = row.fullDateLabel.toLowerCase().includes(q);
        const matchesMonth = `month ${row.monthIndex}`.includes(q) || `m${row.monthIndex}` === q || `${row.monthIndex}` === q;
        const matchesRole = row.newHireRoles.some((r) => r.toLowerCase().includes(q));
        const matchesRaise = row.fundraisingRoundNames.some((r) => r.toLowerCase().includes(q));
        if (!matchesDate && !matchesMonth && !matchesRole && !matchesRaise) return false;
      }

      return true;
    });
  }, [summary.months, filter, query]);

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 tracking-tight">
            {t.ledger.title}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">{t.ledger.subtitle(summary.months.length)}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.ledger.searchPlaceholder}
              aria-label={t.ledger.searchPlaceholder}
              className="h-8 pl-8 pr-3 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white w-44"
            />
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'all', label: t.ledger.filterAll },
                { id: 'burning', label: t.ledger.filterBurning },
                { id: 'profitable', label: t.ledger.filterProfitable },
                { id: 'hiring', label: t.ledger.filterHiring },
                { id: 'fundraising', label: t.ledger.filterFundraising },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filter === item.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.ledger.downloadCsv}</span>
          </button>
        </div>
      </div>

      {filteredMonths.length === 0 ? (
        <div className="py-12 px-4 text-center">
          <p className="text-sm font-medium text-slate-900">{t.ledger.emptyTitle}</p>
          <p className="text-xs text-slate-500 mt-1">{t.ledger.emptyDesc}</p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setQuery('');
            }}
            className="mt-4 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {t.ledger.resetFilter}
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <th className="py-2.5 px-4 whitespace-nowrap">{t.ledger.colMonth}</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">{t.ledger.colTeam}</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">{t.ledger.colEndingMrr}</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">{t.ledger.colGrossProfit}</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">{t.ledger.colPayroll}</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">{t.ledger.colOtherOpex}</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">{t.ledger.colNetCashFlow}</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">{t.ledger.colFundraising}</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">{t.ledger.colEndingCash}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs font-mono tabular-nums">
              {filteredMonths.map((row) => {
                const rowHighlight = row.isZeroCashMonth
                  ? 'bg-red-50/70'
                  : row.isBreakEvenMonth
                  ? 'bg-emerald-50/70'
                  : row.fundraisingInflow > 0
                  ? 'bg-indigo-50/50'
                  : 'hover:bg-slate-50/80';

                return (
                  <tr key={row.monthIndex} className={`${rowHighlight} transition-colors`}>
                    <td className="py-2.5 px-4 font-sans whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-slate-400 w-7">
                          M{row.monthIndex}
                        </span>
                        <span className="font-medium text-slate-900">{row.fullDateLabel}</span>
                        {row.isBreakEvenMonth && (
                          <span className="text-[11px] font-medium text-emerald-700">
                            · {t.charts.breakEvenTag}
                          </span>
                        )}
                        {row.isZeroCashMonth && (
                          <span className="text-[11px] font-medium text-red-700">
                            · {t.charts.zeroCashTag}
                          </span>
                        )}
                        {row.fundraisingRoundNames.length > 0 && (
                          <span className="text-[11px] font-medium text-indigo-700">
                            · {row.fundraisingRoundNames.join(', ')}
                          </span>
                        )}
                      </div>
                      {row.newHireRoles.length > 0 && (
                        <div className="text-[11px] text-blue-700 pl-9 truncate max-w-[260px]">
                          +{row.newHireRoles.join(', ')}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-700 whitespace-nowrap">
                      {row.headcount}
                      {row.newHiresCount > 0 && (
                        <span className="text-blue-700 ml-1">(+{row.newHiresCount})</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-900 whitespace-nowrap">
                      {formatCurrency(row.endingMrr)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-700 whitespace-nowrap">
                      {formatCurrency(row.grossProfit)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-700 whitespace-nowrap">
                      {formatCurrency(row.totalPayroll)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-600 whitespace-nowrap">
                      {formatCurrency(row.nonPayrollOpex + row.variableCacSpend)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-medium whitespace-nowrap ${
                        row.netCashFlow >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {row.netCashFlow >= 0 ? '+' : ''}
                      {formatCurrency(row.netCashFlow)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right whitespace-nowrap ${
                        row.fundraisingInflow > 0 ? 'text-indigo-700 font-semibold' : 'text-slate-300'
                      }`}
                    >
                      {row.fundraisingInflow > 0 ? `+${formatCurrency(row.fundraisingInflow)}` : '—'}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right font-semibold whitespace-nowrap ${
                        row.endingCash <= 0 ? 'text-red-700' : 'text-slate-900'
                      }`}
                    >
                      {formatCurrency(row.endingCash)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
