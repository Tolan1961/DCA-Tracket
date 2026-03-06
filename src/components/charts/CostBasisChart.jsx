import { useMemo } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { getCoinColor } from '../../data/mockData';
import { formatUSD, formatShortDate } from '../../utils/formatters';

function CustomTooltip({ active, payload, label, schedules }) {
  if (!active || !payload || !payload.length) return null;
  const total = payload.reduce((sum, e) => sum + (e.value || 0), 0);
  return (
    <div className="rounded-lg p-3 shadow-xl text-xs" style={{ background: '#1f2937', border: '1px solid #374151', minWidth: 180 }}>
      <div className="font-semibold text-gray-300 mb-2">{formatShortDate(label)}</div>
      {payload.slice().reverse().map(entry => {
        const symbol = entry.dataKey.replace('_invested', '');
        const schedule = schedules.find(s => s.symbol === symbol);
        return (
          <div key={entry.dataKey} className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full" style={{ background: entry.fill }} />
            <span className="text-gray-400">{schedule?.coin}</span>
            <span className="ml-auto text-white">{formatUSD(entry.value)}</span>
          </div>
        );
      })}
      <div className="border-t border-gray-700 pt-1 mt-1 flex justify-between">
        <span className="text-gray-400">Total</span>
        <span className="text-white font-bold">{formatUSD(total)}</span>
      </div>
    </div>
  );
}

export default function CostBasisChart({ schedules, timelineData }) {
  const symbols = schedules.map(s => s.symbol);

  const displayData = useMemo(() => {
    if (timelineData.length <= 150) return timelineData;
    const step = Math.ceil(timelineData.length / 150);
    return timelineData.filter((_, i) => i % step === 0 || i === timelineData.length - 1);
  }, [timelineData]);

  return (
    <div className="rounded-xl p-6" style={{ background: '#111827', border: '1px solid #1f2937' }}>
      <div className="mb-6">
        <h2 className="text-lg font-bold text-white">Cost Basis Distribution</h2>
        <p className="text-xs text-gray-500 mt-1">Stacked area showing cumulative investment per coin</p>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 mb-4">
        {schedules.map(s => {
          const color = getCoinColor(s.symbol, symbols);
          return (
            <div key={s.symbol} className="flex items-center gap-2 text-xs" style={{ color }}>
              <span className="w-3 h-3 rounded-sm" style={{ background: color + '88' }} />
              {s.coin}
            </div>
          );
        })}
      </div>

      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={displayData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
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
            tickFormatter={v => `$${v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v}`}
            tick={{ fill: '#6b7280', fontSize: 11 }}
            axisLine={{ stroke: '#374151' }}
            tickLine={false}
            width={60}
          />
          <Tooltip content={<CustomTooltip schedules={schedules} />} />
          {schedules.map(s => {
            const color = getCoinColor(s.symbol, symbols);
            return (
              <Area
                key={s.symbol}
                type="monotone"
                dataKey={`${s.symbol}_invested`}
                stackId="1"
                stroke={color}
                fill={color + '55'}
                strokeWidth={1.5}
              />
            );
          })}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
