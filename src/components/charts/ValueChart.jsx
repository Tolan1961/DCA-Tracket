import { useState, useMemo } from 'react';
import {
  ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import { getCoinColor, computeScheduleStats } from '../../data/mockData';
import { formatUSD, formatShortDate, formatPct } from '../../utils/formatters';
import { subMonths, subYears, isAfter, parseISO } from 'date-fns';

const RANGES = ['1M', '3M', '6M', '1Y', 'All'];

function filterByRange(data, range) {
  if (range === 'All') return data;
  const now = new Date();
  let cutoff;
  if (range === '1M') cutoff = subMonths(now, 1);
  else if (range === '3M') cutoff = subMonths(now, 3);
  else if (range === '6M') cutoff = subMonths(now, 6);
  else cutoff = subYears(now, 1);
  return data.filter(d => isAfter(parseISO(d.date), cutoff));
}

function CustomTooltip({ active, payload, label, schedules }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-lg p-3 shadow-xl text-xs" style={{ background: '#1f2937', border: '1px solid #374151', minWidth: 210 }}>
      <div className="font-semibold text-gray-300 mb-2">{formatShortDate(label)}</div>
      {payload
        .filter(e => e.dataKey.endsWith('_value') && !e.dataKey.startsWith('_'))
        .map(entry => {
          const symbol = entry.dataKey.replace('_value', '');
          const schedule = schedules.find(s => s.symbol === symbol);
          const invested = entry.payload[`${symbol}_invested`] || 0;
          const value = entry.value || 0;
          const pnl = value - invested;
          const pnlPct = invested > 0 ? (pnl / invested) * 100 : 0;
          return (
            <div key={entry.dataKey} className="mb-2 last:mb-0">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full" style={{ background: entry.stroke }} />
                <span className="text-gray-300">{schedule?.coin}</span>
                <span className="ml-auto text-white font-semibold">{formatUSD(value)}</span>
              </div>
              <div className="pl-4 space-y-0.5 mt-0.5">
                <div className="flex justify-between gap-4">
                  <span className="text-gray-500">Cost Basis</span>
                  <span className="text-gray-400">{formatUSD(invested)}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-gray-500">Unrealized P&L</span>
                  <span className={pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                    {formatUSD(pnl)} ({formatPct(pnlPct)})
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      {payload.find(e => e.dataKey === '_total') && (
        <div className="border-t border-gray-700 pt-2 mt-1">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-white" />
            <span className="text-gray-300">Total Portfolio</span>
            <span className="ml-auto text-white font-bold">
              {formatUSD(payload.find(e => e.dataKey === '_total')?.value)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ValueChart({ schedules, timelineData }) {
  const [range, setRange] = useState('All');
  const [hidden, setHidden] = useState({});

  const symbols = schedules.map(s => s.symbol);
  const filtered = useMemo(() => filterByRange(timelineData, range), [timelineData, range]);

  // Add total value column and per-coin profit status (for fill color)
  const enriched = useMemo(() => filtered.map(row => {
    const total = schedules.reduce((sum, s) => sum + (row[`${s.symbol}_value`] || 0), 0);
    return { ...row, _total: parseFloat(total.toFixed(2)) };
  }), [filtered, schedules]);

  const displayData = useMemo(() => {
    if (enriched.length <= 200) return enriched;
    const step = Math.ceil(enriched.length / 200);
    return enriched.filter((_, i) => i % step === 0 || i === enriched.length - 1);
  }, [enriched]);

  // Determine if each coin is currently in profit (for fill color)
  const profitStatus = useMemo(() => {
    const last = displayData[displayData.length - 1];
    if (!last) return {};
    const status = {};
    schedules.forEach(s => {
      const value = last[`${s.symbol}_value`] || 0;
      const invested = last[`${s.symbol}_invested`] || 0;
      status[s.symbol] = value >= invested;
    });
    return status;
  }, [displayData, schedules]);

  function toggleCoin(symbol) {
    setHidden(prev => ({ ...prev, [symbol]: !prev[symbol] }));
  }

  return (
    <div className="rounded-xl p-6" style={{ background: '#111827', border: '1px solid #1f2937' }}>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">DCA Value Over Time</h2>
          <p className="text-xs text-gray-500 mt-1">USD value vs cost basis · Green fill = profit · Red fill = loss</p>
        </div>
        <div className="flex gap-1">
          {RANGES.map(r => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className="px-3 py-1 text-xs font-medium rounded-lg transition-all"
              style={range === r ? { background: '#374151', color: '#fff' } : { color: '#6b7280' }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 mb-4">
        {schedules.map(s => {
          const color = getCoinColor(s.symbol, symbols);
          const isHidden = hidden[s.symbol];
          const inProfit = profitStatus[s.symbol];
          return (
            <button
              key={s.symbol}
              onClick={() => toggleCoin(s.symbol)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={{
                background: isHidden ? '#1f2937' : color + '22',
                border: `1px solid ${isHidden ? '#374151' : color + '66'}`,
                color: isHidden ? '#6b7280' : color,
                opacity: isHidden ? 0.5 : 1,
              }}
            >
              <span className="w-2 h-2 rounded-full" style={{ background: isHidden ? '#6b7280' : color }} />
              {s.coin}
              {!isHidden && (
                <span
                  className="text-xs ml-0.5"
                  style={{ color: inProfit ? '#10b981' : '#ef4444', fontSize: 9 }}
                >
                  {inProfit ? '▲' : '▼'}
                </span>
              )}
            </button>
          );
        })}
        <button
          onClick={() => toggleCoin('_total')}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
          style={{
            background: hidden['_total'] ? '#1f2937' : '#ffffff11',
            border: `1px solid ${hidden['_total'] ? '#374151' : '#ffffff44'}`,
            color: hidden['_total'] ? '#6b7280' : '#ffffff',
            opacity: hidden['_total'] ? 0.5 : 1,
          }}
        >
          <span className="w-2 h-2 rounded-full bg-white" />
          Total
        </button>
      </div>

      {/* Legend note */}
      <div className="flex gap-4 mb-4 text-xs text-gray-600">
        <div className="flex items-center gap-1.5">
          <span className="w-6 border-t-2 border-dashed inline-block" style={{ borderColor: '#6b7280' }} />
          Cost basis
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-6 border-t-2 inline-block" style={{ borderColor: '#6b7280' }} />
          Current value
        </div>
      </div>

      <ResponsiveContainer width="100%" height={340}>
        <ComposedChart data={displayData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
          <defs>
            {schedules.map(s => {
              const color = getCoinColor(s.symbol, symbols);
              const inProfit = profitStatus[s.symbol];
              const fillColor = inProfit ? '#10b981' : '#ef4444';
              return (
                <linearGradient key={s.symbol} id={`fill-${s.symbol}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={fillColor} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={fillColor} stopOpacity={0.03} />
                </linearGradient>
              );
            })}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
          <XAxis
            dataKey="date"
            tickFormatter={formatShortDate}
            tick={{ fill: '#6b7280', fontSize: 11 }}
            axisLine={{ stroke: '#374151' }}
            tickLine={false}
            minTickGap={40}
          />
          <YAxis
            tickFormatter={v => `$${v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v.toFixed(0)}`}
            tick={{ fill: '#6b7280', fontSize: 11 }}
            axisLine={{ stroke: '#374151' }}
            tickLine={false}
            width={60}
          />
          <Tooltip content={<CustomTooltip schedules={schedules} />} />

          {/* Value areas (filled) */}
          {schedules.map(s => {
            const color = getCoinColor(s.symbol, symbols);
            return (
              <Area
                key={`area-${s.symbol}`}
                type="monotone"
                dataKey={`${s.symbol}_value`}
                stroke={color}
                strokeWidth={2}
                fill={`url(#fill-${s.symbol})`}
                dot={false}
                activeDot={{ r: 4, fill: color, stroke: '#111827', strokeWidth: 2 }}
                hide={hidden[s.symbol]}
              />
            );
          })}

          {/* Cost basis lines (dashed) */}
          {schedules.map(s => {
            const color = getCoinColor(s.symbol, symbols);
            return (
              <Line
                key={`basis-${s.symbol}`}
                type="monotone"
                dataKey={`${s.symbol}_invested`}
                stroke={color}
                strokeWidth={1}
                strokeDasharray="4 3"
                strokeOpacity={0.45}
                dot={false}
                hide={hidden[s.symbol]}
                legendType="none"
              />
            );
          })}

          {/* Total portfolio line */}
          <Line
            type="monotone"
            dataKey="_total"
            stroke="#ffffff"
            strokeWidth={2.5}
            strokeDasharray="6 3"
            dot={false}
            activeDot={{ r: 5, fill: '#ffffff', stroke: '#111827', strokeWidth: 2 }}
            hide={hidden['_total']}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
