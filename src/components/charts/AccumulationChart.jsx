import { useState, useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, Dot,
} from 'recharts';
import { getCoinColor } from '../../data/mockData';
import { formatShortDate, formatUSD } from '../../utils/formatters';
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
    <div className="rounded-lg p-3 shadow-xl text-xs" style={{ background: '#1f2937', border: '1px solid #374151', minWidth: 200 }}>
      <div className="font-semibold text-gray-300 mb-2">{formatShortDate(label)}</div>
      {payload.map(entry => {
        const symbol = entry.dataKey.replace('_qty', '');
        const schedule = schedules.find(s => s.symbol === symbol);
        const invested = entry.payload[`${symbol}_invested`] || 0;
        const qty = entry.value || 0;
        const avgPrice = qty > 0 ? invested / qty : 0;
        const decimals = ['BTC', 'ETH'].includes(symbol) ? 6 : 2;
        return (
          <div key={entry.dataKey} className="mb-2 last:mb-0">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="w-2 h-2 rounded-full inline-block flex-shrink-0" style={{ background: entry.color }} />
              <span className="text-gray-300 font-medium">{schedule?.coin}</span>
              <span className="ml-auto text-white font-semibold">
                {qty.toFixed(decimals)} {symbol}
              </span>
            </div>
            <div className="pl-4 space-y-0.5">
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Invested</span>
                <span className="text-gray-300">{formatUSD(invested)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Avg Price</span>
                <span className="text-gray-300">{formatUSD(avgPrice)}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function AccumulationChart({ schedules, timelineData }) {
  const [range, setRange] = useState('All');
  const [hidden, setHidden] = useState({});

  const symbols = schedules.map(s => s.symbol);
  const filtered = useMemo(() => filterByRange(timelineData, range), [timelineData, range]);

  // Sample down for performance if too many points
  const displayData = useMemo(() => {
    if (filtered.length <= 200) return filtered;
    const step = Math.ceil(filtered.length / 200);
    return filtered.filter((_, i) => i % step === 0 || i === filtered.length - 1);
  }, [filtered]);

  function toggleCoin(symbol) {
    setHidden(prev => ({ ...prev, [symbol]: !prev[symbol] }));
  }

  function formatYAxis(value) {
    if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
    if (value >= 1) return value.toFixed(2);
    return value.toFixed(4);
  }

  return (
    <div className="rounded-xl p-6" style={{ background: '#111827', border: '1px solid #1f2937' }}>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">DCA Accumulation Over Time</h2>
          <p className="text-xs text-gray-500 mt-1">Cumulative quantity accumulated per coin</p>
        </div>
        <div className="flex gap-1">
          {RANGES.map(r => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1 text-xs font-medium rounded-lg transition-all ${
                range === r
                  ? 'text-white'
                  : 'text-gray-500 hover:text-gray-300'
              }`}
              style={range === r ? { background: '#374151' } : {}}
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
            </button>
          );
        })}
      </div>

      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={displayData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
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
            tickFormatter={formatYAxis}
            tick={{ fill: '#6b7280', fontSize: 11 }}
            axisLine={{ stroke: '#374151' }}
            tickLine={false}
            width={55}
          />
          <Tooltip content={<CustomTooltip schedules={schedules} />} />
          {schedules.map(s => {
            const color = getCoinColor(s.symbol, symbols);
            return (
              <Line
                key={s.symbol}
                type="monotone"
                dataKey={`${s.symbol}_qty`}
                stroke={color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: color, stroke: '#111827', strokeWidth: 2 }}
                hide={hidden[s.symbol]}
              />
            );
          })}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
