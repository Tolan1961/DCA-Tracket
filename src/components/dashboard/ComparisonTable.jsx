import { useState, useMemo } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, Download } from 'lucide-react';
import { computeScheduleStats, getNextPurchaseDate, getCoinColor } from '../../data/mockData';
import { formatUSD, formatPct, formatDate, formatNumber } from '../../utils/formatters';

function exportCSV(rows) {
  const headers = ['Coin', 'Symbol', 'Invested', 'Value', 'PnL $', 'PnL %', 'Avg Price', 'Current Price', 'Quantity', '# Purchases', 'Next Purchase', 'Status'];
  const lines = [
    headers.join(','),
    ...rows.map(r => [
      r.schedule.coin,
      r.schedule.symbol,
      r.stats.totalInvested.toFixed(2),
      r.stats.currentValue.toFixed(2),
      r.stats.pnl.toFixed(2),
      r.stats.pnlPct.toFixed(2),
      r.stats.avgPrice.toFixed(2),
      r.stats.currentPrice.toFixed(2),
      r.stats.totalQuantity.toFixed(8),
      r.stats.purchaseCount,
      r.nextDate || '',
      r.schedule.status,
    ].join(','))
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'dca-comparison.csv';
  a.click();
  URL.revokeObjectURL(url);
}

const COLUMNS = [
  { key: 'coin', label: 'Coin', numeric: false },
  { key: 'totalInvested', label: 'Invested', numeric: true },
  { key: 'currentValue', label: 'Value', numeric: true },
  { key: 'pnl', label: 'P&L ($)', numeric: true },
  { key: 'pnlPct', label: 'P&L (%)', numeric: true },
  { key: 'avgPrice', label: 'Avg Price', numeric: true },
  { key: 'currentPrice', label: 'Current', numeric: true },
  { key: 'totalQuantity', label: 'Quantity', numeric: true },
  { key: 'purchaseCount', label: '# Buys', numeric: true },
  { key: 'nextDate', label: 'Next Buy', numeric: false },
  { key: 'status', label: 'Status', numeric: false },
];

export default function ComparisonTable({ schedules }) {
  const [sortKey, setSortKey] = useState('totalInvested');
  const [sortDir, setSortDir] = useState('desc');
  const allSymbols = schedules.map(s => s.symbol);

  const rows = useMemo(() => schedules.map(s => ({
    schedule: s,
    stats: computeScheduleStats(s),
    nextDate: getNextPurchaseDate(s),
  })), [schedules]);

  const sorted = useMemo(() => {
    return [...rows].sort((a, b) => {
      let aVal, bVal;
      if (sortKey === 'coin') { aVal = a.schedule.coin; bVal = b.schedule.coin; }
      else if (sortKey === 'nextDate') { aVal = a.nextDate || ''; bVal = b.nextDate || ''; }
      else if (sortKey === 'status') { aVal = a.schedule.status; bVal = b.schedule.status; }
      else { aVal = a.stats[sortKey] || 0; bVal = b.stats[sortKey] || 0; }

      if (typeof aVal === 'string') return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
    });
  }, [rows, sortKey, sortDir]);

  function handleSort(key) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
  }

  function SortIcon({ col }) {
    if (sortKey !== col) return <ArrowUpDown size={12} className="text-gray-600" />;
    return sortDir === 'asc' ? <ArrowUp size={12} className="text-blue-400" /> : <ArrowDown size={12} className="text-blue-400" />;
  }

  return (
    <div className="rounded-xl p-6" style={{ background: '#111827', border: '1px solid #1f2937' }}>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-bold text-white">DCA Comparison</h2>
          <p className="text-xs text-gray-500 mt-1">Sort by any column · Click row to view details</p>
        </div>
        <button
          onClick={() => exportCSV(sorted)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
          style={{ background: '#1f2937', color: '#9ca3af', border: '1px solid #374151' }}
          onMouseEnter={e => e.target.style.color = '#fff'}
          onMouseLeave={e => e.target.style.color = '#9ca3af'}
        >
          <Download size={13} />
          Export CSV
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom: '1px solid #1f2937' }}>
              {COLUMNS.map(col => (
                <th
                  key={col.key}
                  className="pb-3 text-xs font-medium text-gray-500 cursor-pointer select-none whitespace-nowrap"
                  style={{ textAlign: col.numeric ? 'right' : 'left', paddingRight: col.numeric ? 8 : 0, paddingLeft: col.key === 'coin' ? 0 : 8 }}
                  onClick={() => handleSort(col.key)}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.label} <SortIcon col={col.key} />
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map(({ schedule, stats, nextDate }) => {
              const color = getCoinColor(schedule.symbol, allSymbols);
              const pnlPos = stats.pnl >= 0;
              return (
                <tr
                  key={schedule.id}
                  className="transition-colors cursor-pointer"
                  style={{ borderBottom: '1px solid #1a2235' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#1a2235'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-6 rounded-full" style={{ background: color }} />
                      <div>
                        <div className="font-semibold text-white">{schedule.coin}</div>
                        <div className="text-xs text-gray-500">{schedule.symbol}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 text-right text-gray-300 px-2">{formatUSD(stats.totalInvested)}</td>
                  <td className="py-3 text-right text-white font-medium px-2">{formatUSD(stats.currentValue)}</td>
                  <td className={`py-3 text-right font-medium px-2 ${pnlPos ? 'text-emerald-400' : 'text-red-400'}`}>{formatUSD(stats.pnl)}</td>
                  <td className={`py-3 text-right font-medium px-2 ${pnlPos ? 'text-emerald-400' : 'text-red-400'}`}>{formatPct(stats.pnlPct)}</td>
                  <td className="py-3 text-right text-gray-400 px-2">{formatUSD(stats.avgPrice)}</td>
                  <td className="py-3 text-right text-gray-300 px-2">{formatUSD(stats.currentPrice)}</td>
                  <td className="py-3 text-right text-gray-400 px-2 text-xs">{stats.totalQuantity.toFixed(['BTC','ETH'].includes(schedule.symbol) ? 4 : 2)}</td>
                  <td className="py-3 text-right text-gray-400 px-2">{stats.purchaseCount}</td>
                  <td className="py-3 text-right text-gray-500 px-2 text-xs whitespace-nowrap">{nextDate ? formatDate(nextDate) : '—'}</td>
                  <td className="py-3 text-right px-2">
                    <span
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{
                        background: schedule.status === 'active' ? '#10b98122' : '#6b728022',
                        color: schedule.status === 'active' ? '#10b981' : '#6b7280',
                      }}
                    >
                      {schedule.status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
