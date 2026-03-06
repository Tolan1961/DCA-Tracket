import { TrendingUp, TrendingDown, DollarSign, Calendar, Target, Zap } from 'lucide-react';
import { formatUSD, formatPct, formatDate } from '../../utils/formatters';
import { computeScheduleStats, getNextPurchaseDate, getCoinColor } from '../../data/mockData';

function StatCard({ icon: Icon, label, value, sub, valueColor, iconColor }) {
  return (
    <div className="rounded-xl p-5 flex flex-col gap-2" style={{ background: '#111827', border: '1px solid #1f2937' }}>
      <div className="flex items-center gap-2">
        <div className="p-2 rounded-lg" style={{ background: iconColor + '22' }}>
          <Icon size={16} style={{ color: iconColor }} />
        </div>
        <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">{label}</span>
      </div>
      <div className={`text-2xl font-bold ${valueColor || 'text-white'}`}>{value}</div>
      {sub && <div className="text-xs text-gray-500">{sub}</div>}
    </div>
  );
}

export default function OverviewCards({ schedules }) {
  const allStats = schedules.map(s => computeScheduleStats(s));

  const totalInvested = allStats.reduce((sum, s) => sum + s.totalInvested, 0);
  const totalValue = allStats.reduce((sum, s) => sum + s.currentValue, 0);
  const totalPnL = totalValue - totalInvested;
  const totalPnLPct = totalInvested > 0 ? (totalPnL / totalInvested) * 100 : 0;
  const activeCount = schedules.filter(s => s.status === 'active').length;

  // Next purchase
  const nextPurchases = schedules
    .filter(s => s.status === 'active')
    .map(s => ({ schedule: s, next: getNextPurchaseDate(s) }))
    .filter(x => x.next)
    .sort((a, b) => a.next.localeCompare(b.next));
  const nextPurchase = nextPurchases[0];

  // Consistency score: avg adherence across schedules
  // (purchased / expected based on time elapsed and frequency)
  function consistencyScore(schedule) {
    const { purchases, frequency, startDate } = schedule;
    const start = new Date(startDate);
    const now = new Date();
    const daysDiff = Math.max(1, Math.floor((now - start) / 86400000));
    let expected = 0;
    if (frequency === 'daily') expected = daysDiff;
    else if (frequency === 'weekly') expected = Math.floor(daysDiff / 7);
    else if (frequency === 'biweekly') expected = Math.floor(daysDiff / 14);
    else expected = Math.floor(daysDiff / 30);
    return Math.min(100, Math.round((purchases.length / Math.max(expected, 1)) * 100));
  }
  const avgConsistency = Math.round(
    schedules.reduce((s, sch) => s + consistencyScore(sch), 0) / schedules.length
  );

  const pnlPositive = totalPnL >= 0;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
      <StatCard
        icon={DollarSign}
        iconColor="#6366f1"
        label="Total Invested"
        value={formatUSD(totalInvested, 0)}
        sub="All DCA schedules"
      />
      <StatCard
        icon={TrendingUp}
        iconColor="#10b981"
        label="Current Value"
        value={formatUSD(totalValue, 0)}
        sub="Mark to market"
      />
      <StatCard
        icon={pnlPositive ? TrendingUp : TrendingDown}
        iconColor={pnlPositive ? '#10b981' : '#ef4444'}
        label="Total P&L"
        value={formatUSD(totalPnL, 0)}
        valueColor={pnlPositive ? 'text-emerald-400' : 'text-red-400'}
        sub={formatPct(totalPnLPct)}
      />
      <StatCard
        icon={Target}
        iconColor="#f59e0b"
        label="Active Schedules"
        value={activeCount}
        sub={`${schedules.length} total`}
      />
      <StatCard
        icon={Calendar}
        iconColor="#8b5cf6"
        label="Next Purchase"
        value={nextPurchase ? formatDate(nextPurchase.next) : 'N/A'}
        sub={nextPurchase ? nextPurchase.schedule.coin : ''}
      />
      <StatCard
        icon={Zap}
        iconColor="#f97316"
        label="Consistency Score"
        value={`${avgConsistency}/100`}
        valueColor={avgConsistency >= 80 ? 'text-emerald-400' : avgConsistency >= 60 ? 'text-yellow-400' : 'text-red-400'}
        sub="Adherence to schedule"
      />
    </div>
  );
}
