import { useMemo } from 'react';
import { LayoutDashboard, RefreshCw, PlusCircle } from 'lucide-react';
import {
  SCHEDULES_WITH_PURCHASES,
  buildTimelineData,
  buildCalendarData,
} from '../data/mockData';
import OverviewCards from '../components/dashboard/OverviewCards';
import AccumulationChart from '../components/charts/AccumulationChart';
import ValueChart from '../components/charts/ValueChart';
import CostBasisChart from '../components/charts/CostBasisChart';
import CoinDetailCard from '../components/dashboard/CoinDetailCard';
import CalendarHeatmap from '../components/dashboard/CalendarHeatmap';
import ComparisonTable from '../components/dashboard/ComparisonTable';
import StatsSummary from '../components/dashboard/StatsSummary';

export default function DCADashboard() {
  const schedules = SCHEDULES_WITH_PURCHASES;
  const allSymbols = schedules.map(s => s.symbol);

  const timelineData = useMemo(() => buildTimelineData(schedules), []);
  const calendarData = useMemo(() => buildCalendarData(schedules), []);

  return (
    <div className="min-h-screen" style={{ background: '#0a0e1a' }}>
      {/* Nav */}
      <header className="sticky top-0 z-50 px-6 py-4 flex items-center justify-between" style={{ background: '#0a0e1a', borderBottom: '1px solid #1f2937' }}>
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl" style={{ background: '#6366f122', border: '1px solid #6366f144' }}>
            <LayoutDashboard size={20} style={{ color: '#818cf8' }} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white leading-tight">DCA Tracker</h1>
            <p className="text-xs text-gray-500 leading-tight">Dollar Cost Averaging Dashboard</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-xs text-gray-500 hidden sm:block">
            Last updated: {new Date().toLocaleString()}
          </div>
          <button
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
            style={{ background: '#1f2937', color: '#9ca3af', border: '1px solid #374151' }}
          >
            <RefreshCw size={12} />
            Refresh
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {schedules.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 text-center">
            <div className="p-5 rounded-2xl mb-5" style={{ background: '#6366f122', border: '1px solid #6366f133' }}>
              <PlusCircle size={40} style={{ color: '#818cf8' }} />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">No DCA Schedules Yet</h2>
            <p className="text-gray-500 max-w-sm mb-6">
              Create your first DCA schedule to start tracking your dollar cost averaging strategy.
            </p>
            <button
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-white transition-all"
              style={{ background: '#6366f1' }}
            >
              <PlusCircle size={16} />
              Create your first DCA schedule!
            </button>
          </div>
        ) : (
          <>
        {/* 1. Overview cards */}
        <OverviewCards schedules={schedules} />

        {/* 2. Accumulation chart */}
        <AccumulationChart schedules={schedules} timelineData={timelineData} />

        {/* 3. Value chart */}
        <ValueChart schedules={schedules} timelineData={timelineData} />

        {/* 4. Cost basis stacked area */}
        <CostBasisChart schedules={schedules} timelineData={timelineData} />

        {/* 5. Per-coin detail cards */}
        <div>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-white">Per-Coin Detail</h2>
            <p className="text-xs text-gray-500 mt-1">Click any card to expand purchase history and charts</p>
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {schedules.map(s => (
              <CoinDetailCard key={s.id} schedule={s} allSymbols={allSymbols} />
            ))}
          </div>
        </div>

        {/* 6. Calendar heatmap */}
        <CalendarHeatmap calendarData={calendarData} schedules={schedules} />

        {/* 7. Stats Summary */}
        <StatsSummary schedules={schedules} />

        {/* 8. Comparison table */}
        <ComparisonTable schedules={schedules} />

        {/* Footer */}
        <div className="text-center text-xs text-gray-600 pb-6">
          DCA Tracker · Built with React & Recharts · Data is simulated for demonstration
        </div>
          </>
        )}
      </main>
    </div>
  );
}
