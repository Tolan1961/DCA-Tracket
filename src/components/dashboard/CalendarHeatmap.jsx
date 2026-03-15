import { useMemo, useState } from 'react';
import { format, eachDayOfInterval, subMonths, startOfWeek, getDay } from 'date-fns';
import { formatUSD, formatDate } from '../../utils/formatters';
import { getCoinColor } from '../../data/mockData';

function getIntensity(amount, max) {
  if (amount === 0) return 0;
  return Math.ceil((amount / max) * 4);
}

const INTENSITY_COLORS = [
  'transparent',       // 0 - no purchase
  '#14532d',           // 1 - low
  '#166534',           // 2
  '#15803d',           // 3
  '#16a34a',           // 4 - high
];

export default function CalendarHeatmap({ calendarData, schedules }) {
  const allSymbols = schedules.map(s => s.symbol);
  const now = new Date();
  const startDate = subMonths(now, 11);

  const days = useMemo(() =>
    eachDayOfInterval({ start: startDate, end: now }),
    [startDate, now]
  );

  const maxAmount = useMemo(() => {
    return Math.max(1, ...Object.values(calendarData).map(d => d.total));
  }, [calendarData]);

  // Group by week columns
  const weeks = useMemo(() => {
    const result = [];
    let week = [];
    // Pad start of first week
    const firstDay = getDay(days[0]);
    for (let i = 0; i < firstDay; i++) week.push(null);

    days.forEach(day => {
      if (week.length === 7) {
        result.push(week);
        week = [];
      }
      week.push(day);
    });
    while (week.length < 7) week.push(null);
    result.push(week);
    return result;
  }, [days]);

  const monthLabels = useMemo(() => {
    const labels = [];
    let lastMonth = null;
    weeks.forEach((week, wIdx) => {
      const firstValid = week.find(Boolean);
      if (firstValid) {
        const m = format(firstValid, 'MMM');
        if (m !== lastMonth) {
          labels.push({ week: wIdx, label: m });
          lastMonth = m;
        }
      }
    });
    return labels;
  }, [weeks]);

  const [tooltip, setTooltip] = useState(null);

  return (
    <div className="rounded-xl p-6" style={{ background: '#111827', border: '1px solid #1f2937' }}>
      <div className="mb-5">
        <h2 className="text-lg font-bold text-white">DCA Purchase Calendar</h2>
        <p className="text-xs text-gray-500 mt-1">Last 12 months of DCA activity</p>
      </div>

      <div className="overflow-x-auto">
        <div className="inline-block">
          {/* Month labels */}
          <div className="flex mb-1 ml-6">
            {monthLabels.map(({ week, label }) => (
              <div
                key={`${week}-${label}`}
                className="text-xs text-gray-500"
                style={{ position: 'relative', left: week * 14, marginRight: 0, minWidth: 0, width: 14 }}
              >
                {label}
              </div>
            ))}
          </div>
          <div className="flex gap-0.5">
            {/* Day of week labels */}
            <div className="flex flex-col gap-0.5 mr-1">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <div key={i} className="text-xs text-gray-600 h-3 w-3 flex items-center justify-center leading-none" style={{ fontSize: 9 }}>{d}</div>
              ))}
            </div>
            {/* Calendar grid */}
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-0.5">
                {week.map((day, dIdx) => {
                  if (!day) return <div key={dIdx} className="w-3 h-3" />;
                  const dateStr = format(day, 'yyyy-MM-dd');
                  const entry = calendarData[dateStr];
                  const intensity = entry ? getIntensity(entry.total, maxAmount) : 0;
                  const isToday = dateStr === format(now, 'yyyy-MM-dd');

                  return (
                    <div
                      key={dIdx}
                      className="w-3 h-3 rounded-sm cursor-pointer"
                      style={{
                        background: intensity > 0 ? INTENSITY_COLORS[intensity] : '#1f2937',
                        border: isToday ? '1px solid #10b981' : 'none',
                      }}
                      onMouseEnter={e => setTooltip({ dateStr, entry, x: e.clientX, y: e.clientY })}
                      onMouseMove={e => setTooltip(prev => prev ? { ...prev, x: e.clientX, y: e.clientY } : null)}
                      onMouseLeave={() => setTooltip(null)}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-2 mt-4">
        <span className="text-xs text-gray-500">Less</span>
        {INTENSITY_COLORS.map((color, i) => (
          <div key={i} className="w-3 h-3 rounded-sm" style={{ background: i === 0 ? '#1f2937' : color }} />
        ))}
        <span className="text-xs text-gray-500">More</span>

        <div className="ml-auto flex flex-wrap gap-3">
          {schedules.map(s => (
            <div key={s.symbol} className="flex items-center gap-1.5 text-xs text-gray-500">
              <span className="w-2 h-2 rounded-full" style={{ background: getCoinColor(s.symbol, schedules.map(x => x.symbol)) }} />
              {s.coin}
            </div>
          ))}
        </div>
      </div>

      {/* Streak info */}
      <div className="mt-4 pt-4 border-t grid grid-cols-2 md:grid-cols-4 gap-3" style={{ borderColor: '#1f2937' }}>
        {schedules.map(s => {
          const streak = s.purchases.length;
          return (
            <div key={s.symbol} className="rounded-lg p-3" style={{ background: '#1a2235' }}>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="w-2 h-2 rounded-full" style={{ background: getCoinColor(s.symbol, allSymbols) }} />
                <span className="text-xs text-gray-400">{s.coin}</span>
              </div>
              <div className="text-lg font-bold text-white">{streak}</div>
              <div className="text-xs text-gray-500">total purchases</div>
            </div>
          );
        })}
      </div>

      {/* Floating tooltip */}
      {tooltip && (
        <div
          className="fixed z-50 pointer-events-none rounded-lg p-3 text-xs shadow-xl"
          style={{
            left: tooltip.x + 14,
            top: tooltip.y - 10,
            background: '#1f2937',
            border: '1px solid #374151',
            minWidth: 160,
            transform: tooltip.x > window.innerWidth - 200 ? 'translateX(-110%)' : 'none',
          }}
        >
          <div className="font-semibold text-gray-200 mb-1.5">{formatDate(tooltip.dateStr)}</div>
          {tooltip.entry ? (
            <>
              {tooltip.entry.coins.map(c => (
                <div key={c.symbol} className="flex items-center gap-1.5 mb-1">
                  <span className="w-2 h-2 rounded-full" style={{ background: getCoinColor(c.symbol, allSymbols) }} />
                  <span className="text-gray-400">{c.symbol}</span>
                  <span className="ml-auto text-white">{formatUSD(c.amount)}</span>
                </div>
              ))}
              <div className="border-t border-gray-700 pt-1 mt-1 flex justify-between">
                <span className="text-gray-500">Total</span>
                <span className="text-white font-semibold">{formatUSD(tooltip.entry.total)}</span>
              </div>
            </>
          ) : (
            <div className="text-gray-500">No purchases</div>
          )}
        </div>
      )}
    </div>
  );
}
