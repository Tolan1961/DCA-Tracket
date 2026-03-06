import { Trophy, TrendingUp, Flame, CheckCircle, BarChart2, Hash, ArrowRight } from 'lucide-react';
import { computeScheduleStats } from '../../data/mockData';
import { formatUSD, formatPct, formatNumber } from '../../utils/formatters';

function StatItem({ icon: Icon, iconColor, label, value, sub }) {
  return (
    <div className="flex items-start gap-3 p-4 rounded-xl" style={{ background: '#1a2235' }}>
      <div className="p-2 rounded-lg mt-0.5" style={{ background: iconColor + '22' }}>
        <Icon size={15} style={{ color: iconColor }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs text-gray-500 mb-1">{label}</div>
        <div className="font-bold text-white text-sm truncate">{value}</div>
        {sub && <div className="text-xs text-gray-500 mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

export default function StatsSummary({ schedules }) {
  const statsMap = schedules.map(s => ({ schedule: s, stats: computeScheduleStats(s) }));

  const mostProfitable = statsMap.reduce((best, cur) =>
    cur.stats.pnl > best.stats.pnl ? cur : best, statsMap[0]);

  const bestROI = statsMap.reduce((best, cur) =>
    cur.stats.pnlPct > best.stats.pnlPct ? cur : best, statsMap[0]);

  const longest = schedules.reduce((best, s) => {
    const start = new Date(s.startDate);
    const bestStart = new Date(best.startDate);
    return start < bestStart ? s : best;
  }, schedules[0]);

  const mostConsistent = statsMap.reduce((best, cur) =>
    cur.stats.purchaseCount > best.stats.purchaseCount ? cur : best, statsMap[0]);

  const totalPurchases = statsMap.reduce((sum, s) => sum + s.stats.purchaseCount, 0);
  const totalInvested = statsMap.reduce((sum, s) => sum + s.stats.totalInvested, 0);
  const avgPerPurchase = totalPurchases > 0 ? totalInvested / totalPurchases : 0;

  // Projected 1-year accumulation: current monthly rate * 12
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 3600000);
  const recentInvested = schedules.reduce((sum, s) => {
    return sum + s.purchases.filter(p => new Date(p.date) >= thirtyDaysAgo).reduce((s2, p) => s2 + p.amount, 0);
  }, 0);
  const projectedYear = recentInvested * 12;

  return (
    <div className="rounded-xl p-6" style={{ background: '#111827', border: '1px solid #1f2937' }}>
      <div className="mb-5">
        <h2 className="text-lg font-bold text-white">DCA Statistics Summary</h2>
        <p className="text-xs text-gray-500 mt-1">Aggregate performance across all schedules</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <StatItem
          icon={Trophy}
          iconColor="#f59e0b"
          label="Most Profitable"
          value={mostProfitable?.schedule.coin || '—'}
          sub={formatUSD(mostProfitable?.stats.pnl || 0) + ' total profit'}
        />
        <StatItem
          icon={TrendingUp}
          iconColor="#10b981"
          label="Best ROI"
          value={bestROI?.schedule.coin || '—'}
          sub={formatPct(bestROI?.stats.pnlPct || 0) + ' return'}
        />
        <StatItem
          icon={Flame}
          iconColor="#ef4444"
          label="Longest Running DCA"
          value={longest?.coin || '—'}
          sub={`Since ${new Date(longest?.startDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`}
        />
        <StatItem
          icon={CheckCircle}
          iconColor="#6366f1"
          label="Most Consistent"
          value={mostConsistent?.schedule.coin || '—'}
          sub={`${mostConsistent?.stats.purchaseCount || 0} purchases made`}
        />
        <StatItem
          icon={BarChart2}
          iconColor="#8b5cf6"
          label="Avg Per Purchase"
          value={formatUSD(avgPerPurchase)}
          sub="Across all schedules"
        />
        <StatItem
          icon={Hash}
          iconColor="#06b6d4"
          label="Total Transactions"
          value={formatNumber(totalPurchases, 0)}
          sub="DCA purchases executed"
        />
        <StatItem
          icon={ArrowRight}
          iconColor="#f97316"
          label="Projected 1-Year"
          value={formatUSD(projectedYear, 0)}
          sub="At current DCA rate"
        />
        <StatItem
          icon={TrendingUp}
          iconColor="#14f195"
          label="Total DCA Invested"
          value={formatUSD(totalInvested, 0)}
          sub="All time, all schedules"
        />
      </div>
    </div>
  );
}
