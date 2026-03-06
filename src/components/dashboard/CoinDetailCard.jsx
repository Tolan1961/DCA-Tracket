import { useState } from 'react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { getCoinColor, computeScheduleStats, getNextPurchaseDate } from '../../data/mockData';
import { formatUSD, formatCrypto, formatPct, formatDate, formatShortDate } from '../../utils/formatters';

function PurchaseBarChart({ purchases, symbol, color }) {
  const data = purchases.map(p => ({
    date: p.date,
    quantity: parseFloat(p.quantity.toFixed(['BTC', 'ETH'].includes(symbol) ? 6 : 4)),
    price: parseFloat(p.price.toFixed(2)),
    fees: parseFloat(p.fees.toFixed(4)),
  }));

  function CustomTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null;
    const d = payload[0]?.payload;
    return (
      <div className="rounded-lg p-3 text-xs shadow-xl" style={{ background: '#1f2937', border: '1px solid #374151' }}>
        <div className="text-gray-400 mb-1">{formatDate(label)}</div>
        <div className="text-white">Qty: {d?.quantity} {symbol}</div>
        <div className="text-gray-300">Price: {formatUSD(d?.price)}</div>
        <div className="text-gray-500">Fees: {formatUSD(d?.fees)}</div>
      </div>
    );
  }

  return (
    <div>
      <h4 className="text-sm font-semibold text-gray-400 mb-3">Purchase History</h4>
      <ResponsiveContainer width="100%" height={150}>
        <BarChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
          <XAxis dataKey="date" hide />
          <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} width={40} tickFormatter={v => ['BTC','ETH'].includes(symbol) ? v.toFixed(4) : v.toFixed(2)} />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="quantity" fill={color} radius={[2, 2, 0, 0]} maxBarSize={12} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function AvgPriceTrendChart({ purchases, symbol, color, currentPrice }) {
  let runningQty = 0;
  let runningInvested = 0;
  const data = purchases.map(p => {
    runningQty += p.quantity;
    runningInvested += p.amount;
    const avgPrice = runningInvested / runningQty;
    return {
      date: p.date,
      avgPrice: parseFloat(avgPrice.toFixed(2)),
      purchasePrice: parseFloat(p.price.toFixed(2)),
    };
  });

  function CustomTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null;
    return (
      <div className="rounded-lg p-2 text-xs shadow-xl" style={{ background: '#1f2937', border: '1px solid #374151' }}>
        <div className="text-gray-400 mb-1">{formatDate(label)}</div>
        <div className="text-white">Avg: {formatUSD(payload.find(p => p.dataKey === 'avgPrice')?.value)}</div>
      </div>
    );
  }

  return (
    <div>
      <h4 className="text-sm font-semibold text-gray-400 mb-3">Average Price Trend</h4>
      <ResponsiveContainer width="100%" height={150}>
        <LineChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
          <XAxis dataKey="date" hide />
          <YAxis
            tick={{ fill: '#6b7280', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            width={60}
            tickFormatter={v => `$${v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v}`}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine y={currentPrice} stroke="#10b981" strokeDasharray="4 2" label={{ value: 'Current', fill: '#10b981', fontSize: 10, position: 'insideTopRight' }} />
          <Line type="monotone" dataKey="avgPrice" stroke={color} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
      <div className="flex gap-4 mt-2 text-xs">
        <div className="flex items-center gap-1"><span className="w-3 h-0.5 rounded" style={{ background: color, display: 'inline-block' }} /> Avg DCA Price</div>
        <div className="flex items-center gap-1"><span className="w-3 border-t-2 border-dashed border-emerald-400 inline-block" /> Current Price</div>
      </div>
    </div>
  );
}

export default function CoinDetailCard({ schedule, allSymbols }) {
  const [expanded, setExpanded] = useState(false);
  const stats = computeScheduleStats(schedule);
  const nextPurchase = getNextPurchaseDate(schedule);
  const color = getCoinColor(schedule.symbol, allSymbols);
  const pnlPos = stats.pnl >= 0;

  const freqLabel = { daily: 'Daily', weekly: 'Weekly', biweekly: 'Bi-weekly', monthly: 'Monthly' };

  return (
    <div
      className="rounded-xl overflow-hidden transition-all"
      style={{ background: '#111827', border: `1px solid ${expanded ? color + '44' : '#1f2937'}` }}
    >
      {/* Header */}
      <button
        className="w-full p-5 text-left"
        onClick={() => setExpanded(e => !e)}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-3 h-10 rounded-full" style={{ background: color }} />
            <div>
              <div className="font-bold text-white text-base">{schedule.coin}</div>
              <div className="text-xs text-gray-500">{schedule.symbol} · {freqLabel[schedule.frequency]} · {formatUSD(schedule.amountUSD)}/purchase</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span
              className="text-xs px-2 py-0.5 rounded-full font-medium"
              style={{ background: schedule.status === 'active' ? '#10b98122' : '#6b728022', color: schedule.status === 'active' ? '#10b981' : '#6b7280' }}
            >
              {schedule.status}
            </span>
            {expanded ? <ChevronUp size={16} className="text-gray-500" /> : <ChevronDown size={16} className="text-gray-500" />}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-gray-500 mb-1">Quantity Held</div>
            <div className="font-bold text-white text-sm">{formatCrypto(stats.totalQuantity, schedule.symbol)}</div>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">Total Invested</div>
            <div className="font-bold text-white text-sm">{formatUSD(stats.totalInvested)}</div>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">Current Value</div>
            <div className="font-bold text-white text-sm">{formatUSD(stats.currentValue)}</div>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">P&L</div>
            <div className={`font-bold text-sm ${pnlPos ? 'text-emerald-400' : 'text-red-400'}`}>
              {formatUSD(stats.pnl)} <span className="text-xs opacity-80">({formatPct(stats.pnlPct)})</span>
            </div>
          </div>
        </div>
      </button>

      {/* Expanded */}
      {expanded && (
        <div className="border-t px-5 pb-5 pt-4 space-y-6" style={{ borderColor: '#1f2937' }}>
          {/* Sub-charts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <PurchaseBarChart purchases={schedule.purchases} symbol={schedule.symbol} color={color} />
            <AvgPriceTrendChart purchases={schedule.purchases} symbol={schedule.symbol} color={color} currentPrice={stats.currentPrice} />
          </div>

          {/* Stats Table */}
          <div>
            <h4 className="text-sm font-semibold text-gray-400 mb-3">Key Statistics</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Purchases Made', value: stats.purchaseCount },
                { label: 'Avg Purchase Price', value: formatUSD(stats.avgPrice) },
                { label: 'Current Market Price', value: formatUSD(stats.currentPrice) },
                { label: 'Lowest Price Paid', value: formatUSD(stats.lowestPrice) },
                { label: 'Highest Price Paid', value: formatUSD(stats.highestPrice) },
                { label: 'Total Fees Paid', value: formatUSD(stats.totalFees) },
                { label: 'Next Purchase', value: nextPurchase ? formatDate(nextPurchase) : 'N/A' },
                { label: 'Purchase Frequency', value: freqLabel[schedule.frequency] },
              ].map(item => (
                <div key={item.label} className="rounded-lg p-3" style={{ background: '#1a2235' }}>
                  <div className="text-xs text-gray-500 mb-1">{item.label}</div>
                  <div className="text-sm font-semibold text-white">{item.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
