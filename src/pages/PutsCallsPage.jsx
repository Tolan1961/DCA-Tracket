import { useState, useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ReferenceLine, Area, AreaChart, Legend
} from 'recharts';
import {
  TrendingUp, TrendingDown, BookOpen, BarChart2, Calculator,
  CheckCircle, XCircle, ChevronRight, Info, Award, RefreshCw
} from 'lucide-react';

// ── helpers ───────────────────────────────────────────────────────────────────
const fmt = (n) => `$${n.toFixed(2)}`;

function callPayoff(stockPrice, strike, premium) {
  return Math.max(0, stockPrice - strike) - premium;
}
function putPayoff(stockPrice, strike, premium) {
  return Math.max(0, strike - stockPrice) - premium;
}

// ── Payoff chart data ─────────────────────────────────────────────────────────
function usePayoffData(strike, premium, type) {
  return useMemo(() => {
    const points = [];
    for (let price = Math.max(1, strike - 30); price <= strike + 30; price += 1) {
      const pnl = type === 'call'
        ? callPayoff(price, strike, premium)
        : putPayoff(price, strike, premium);
      points.push({ price, pnl: parseFloat(pnl.toFixed(2)) });
    }
    return points;
  }, [strike, premium, type]);
}

// ── Components ────────────────────────────────────────────────────────────────

function SectionHeader({ icon: Icon, title, subtitle, color }) {
  return (
    <div className="flex items-start gap-4 mb-6">
      <div className={`p-3 rounded-xl ${color}`}>
        <Icon size={22} />
      </div>
      <div>
        <h2 className="text-xl font-bold text-white">{title}</h2>
        {subtitle && <p className="text-gray-400 text-sm mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

function Pill({ label, color }) {
  return (
    <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${color}`}>
      {label}
    </span>
  );
}

// ── Tab: Basics ───────────────────────────────────────────────────────────────
function BasicsTab() {
  const [flipped, setFlipped] = useState({ call: false, put: false });
  const toggle = (k) => setFlipped((p) => ({ ...p, [k]: !p[k] }));

  return (
    <div className="space-y-8">
      <SectionHeader
        icon={BookOpen}
        title="What Are Options?"
        subtitle="Options are contracts that give you the RIGHT — but not the obligation — to buy or sell a stock at a set price."
        color="bg-indigo-900 text-indigo-300"
      />

      {/* Analogy cards */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* CALL card */}
        <div
          className="card-dark p-6 cursor-pointer select-none hover:border-emerald-700 transition-colors"
          onClick={() => toggle('call')}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-900 text-emerald-300">
                <TrendingUp size={20} />
              </div>
              <h3 className="text-lg font-bold text-emerald-400">CALL Option</h3>
            </div>
            <Pill label="Right to BUY" color="bg-emerald-900 text-emerald-300" />
          </div>

          {!flipped.call ? (
            <div className="space-y-3">
              <p className="text-gray-300 text-sm">
                A <strong className="text-emerald-400">call option</strong> gives you the right to
                <strong> buy</strong> a stock at a specific price (the <em>strike price</em>) before
                a set date (the <em>expiration</em>).
              </p>
              <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
                <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-2">Real-world analogy</p>
                <p className="text-sm text-gray-300">
                  Imagine you find a house for sale at <strong className="text-white">$300,000</strong>.
                  You pay the seller <strong className="text-emerald-400">$5,000</strong> to lock in
                  that price for 3 months. If the house rises to $350,000, you can still buy it at $300,000.
                  That $5,000 fee? That's the <strong className="text-yellow-400">premium</strong>.
                </p>
              </div>
              <p className="text-xs text-gray-500 flex items-center gap-1 mt-2">
                <Info size={12} /> Click to see profit/loss example
              </p>
            </div>
          ) : (
            <div className="space-y-2 text-sm">
              <p className="text-gray-400 mb-3">You buy a call: strike <strong className="text-white">$100</strong>, premium <strong className="text-yellow-400">$5</strong></p>
              <div className="space-y-1.5">
                {[
                  { price: 80, emoji: '📉' },
                  { price: 100, emoji: '😐' },
                  { price: 110, emoji: '🙂' },
                  { price: 130, emoji: '🚀' },
                ].map(({ price, emoji }) => {
                  const pnl = callPayoff(price, 100, 5);
                  return (
                    <div key={price} className="flex justify-between items-center bg-gray-900 rounded-lg px-3 py-2">
                      <span className="text-gray-400">{emoji} Stock @ <strong className="text-white">${price}</strong></span>
                      <span className={pnl >= 0 ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                        {pnl >= 0 ? '+' : ''}{fmt(pnl)}
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-gray-500 mt-2">Max loss = premium paid (${5}). Profit is unlimited as stock rises.</p>
            </div>
          )}
        </div>

        {/* PUT card */}
        <div
          className="card-dark p-6 cursor-pointer select-none hover:border-rose-700 transition-colors"
          onClick={() => toggle('put')}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-rose-900 text-rose-300">
                <TrendingDown size={20} />
              </div>
              <h3 className="text-lg font-bold text-rose-400">PUT Option</h3>
            </div>
            <Pill label="Right to SELL" color="bg-rose-900 text-rose-300" />
          </div>

          {!flipped.put ? (
            <div className="space-y-3">
              <p className="text-gray-300 text-sm">
                A <strong className="text-rose-400">put option</strong> gives you the right to
                <strong> sell</strong> a stock at a specific price before expiration. It's used to
                profit from falling prices, or to <em>protect</em> a stock you already own.
              </p>
              <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
                <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-2">Real-world analogy</p>
                <p className="text-sm text-gray-300">
                  You own a car worth <strong className="text-white">$20,000</strong>. You pay
                  <strong className="text-rose-400"> $1,000</strong> for insurance. If the car gets
                  totalled, you still receive $20,000. The insurance premium is just like an option
                  <strong className="text-yellow-400"> premium</strong>.
                </p>
              </div>
              <p className="text-xs text-gray-500 flex items-center gap-1 mt-2">
                <Info size={12} /> Click to see profit/loss example
              </p>
            </div>
          ) : (
            <div className="space-y-2 text-sm">
              <p className="text-gray-400 mb-3">You buy a put: strike <strong className="text-white">$100</strong>, premium <strong className="text-yellow-400">$5</strong></p>
              <div className="space-y-1.5">
                {[
                  { price: 70, emoji: '🚀' },
                  { price: 90, emoji: '🙂' },
                  { price: 100, emoji: '😐' },
                  { price: 120, emoji: '📉' },
                ].map(({ price, emoji }) => {
                  const pnl = putPayoff(price, 100, 5);
                  return (
                    <div key={price} className="flex justify-between items-center bg-gray-900 rounded-lg px-3 py-2">
                      <span className="text-gray-400">{emoji} Stock @ <strong className="text-white">${price}</strong></span>
                      <span className={pnl >= 0 ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                        {pnl >= 0 ? '+' : ''}{fmt(pnl)}
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-gray-500 mt-2">Max loss = premium paid (${5}). Profit rises as stock falls.</p>
            </div>
          )}
        </div>
      </div>

      {/* Key terms table */}
      <div className="card-dark p-6">
        <h3 className="text-base font-bold text-white mb-4">Key Terms — Quick Reference</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            { term: 'Strike Price', def: 'The agreed price at which you can buy (call) or sell (put) the stock.' },
            { term: 'Premium', def: 'The cost you pay upfront to buy the option. This is your maximum loss as a buyer.' },
            { term: 'Expiration Date', def: 'The deadline by which you must exercise or let the option expire worthless.' },
            { term: 'In the Money (ITM)', def: 'When exercising the option right now would be profitable.' },
            { term: 'Out of the Money (OTM)', def: 'When exercising the option right now would NOT be profitable.' },
            { term: 'Break-Even', def: 'The stock price at which you neither gain nor lose money (strike ± premium).' },
          ].map(({ term, def }) => (
            <div key={term} className="bg-gray-900 rounded-xl p-4 border border-gray-800">
              <p className="text-yellow-400 font-semibold text-sm mb-1">{term}</p>
              <p className="text-gray-400 text-xs leading-relaxed">{def}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Buyer vs Seller */}
      <div className="card-dark p-6">
        <h3 className="text-base font-bold text-white mb-4">Buyer vs. Seller — Who Has the Risk?</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-400 border-b border-gray-800">
                <th className="text-left py-2 pr-4">Role</th>
                <th className="text-left py-2 pr-4">Action</th>
                <th className="text-left py-2 pr-4">Max Loss</th>
                <th className="text-left py-2">Max Gain</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {[
                { role: 'Call Buyer', action: 'Pays premium', loss: 'Premium paid', gain: 'Unlimited' },
                { role: 'Call Seller', action: 'Collects premium', loss: 'Unlimited', gain: 'Premium received' },
                { role: 'Put Buyer', action: 'Pays premium', loss: 'Premium paid', gain: 'Strike − Premium' },
                { role: 'Put Seller', action: 'Collects premium', loss: 'Strike − Premium', gain: 'Premium received' },
              ].map((row) => (
                <tr key={row.role} className="text-gray-300">
                  <td className="py-3 pr-4 font-semibold text-white">{row.role}</td>
                  <td className="py-3 pr-4">{row.action}</td>
                  <td className={`py-3 pr-4 font-medium ${row.loss === 'Unlimited' ? 'text-red-400' : 'text-orange-400'}`}>{row.loss}</td>
                  <td className={`py-3 font-medium ${row.gain === 'Unlimited' ? 'text-emerald-400' : 'text-blue-400'}`}>{row.gain}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Tab: Charts ───────────────────────────────────────────────────────────────

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const pnl = payload[0].value;
    return (
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-3 text-sm">
        <p className="text-gray-400">Stock Price: <strong className="text-white">${label}</strong></p>
        <p className={pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}>
          P&L: <strong>{pnl >= 0 ? '+' : ''}{fmt(pnl)}</strong>
        </p>
      </div>
    );
  }
  return null;
};

function PayoffChartSection({ type }) {
  const [strike, setStrike] = useState(100);
  const [premium, setPremium] = useState(5);
  const data = usePayoffData(strike, premium, type);
  const breakEven = type === 'call' ? strike + premium : strike - premium;
  const color = type === 'call' ? '#10b981' : '#f43f5e';
  const label = type === 'call' ? 'Call' : 'Put';

  return (
    <div className="card-dark p-6 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${type === 'call' ? 'bg-emerald-900 text-emerald-300' : 'bg-rose-900 text-rose-300'}`}>
            {type === 'call' ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
          </div>
          <h3 className="text-base font-bold text-white">Long {label} Payoff Diagram</h3>
        </div>
        <div className="text-sm text-gray-400">
          Break-even: <strong className="text-yellow-400">${breakEven}</strong>
        </div>
      </div>

      {/* Controls */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-gray-400 block mb-1">Strike Price: <strong className="text-white">${strike}</strong></label>
          <input type="range" min={70} max={130} value={strike}
            onChange={(e) => setStrike(Number(e.target.value))}
            className="w-full accent-indigo-500" />
        </div>
        <div>
          <label className="text-xs text-gray-400 block mb-1">Premium Paid: <strong className="text-white">${premium}</strong></label>
          <input type="range" min={1} max={20} value={premium}
            onChange={(e) => setPremium(Number(e.target.value))}
            className="w-full accent-yellow-500" />
        </div>
      </div>

      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={data} margin={{ top: 10, right: 10, bottom: 0, left: 10 }}>
          <defs>
            <linearGradient id={`grad-${type}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
          <XAxis dataKey="price" tick={{ fill: '#6b7280', fontSize: 11 }}
            tickFormatter={(v) => `$${v}`} />
          <YAxis tick={{ fill: '#6b7280', fontSize: 11 }}
            tickFormatter={(v) => `$${v}`} />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine y={0} stroke="#374151" strokeWidth={1.5} />
          <ReferenceLine x={breakEven} stroke="#eab308" strokeDasharray="4 4"
            label={{ value: 'Break-even', position: 'top', fill: '#eab308', fontSize: 10 }} />
          <Area type="monotone" dataKey="pnl" stroke={color} strokeWidth={2.5}
            fill={`url(#grad-${type})`} dot={false} activeDot={{ r: 5, fill: color }} />
        </AreaChart>
      </ResponsiveContainer>

      <div className="grid grid-cols-3 gap-3 text-center text-xs">
        <div className="bg-gray-900 rounded-lg p-3 border border-gray-800">
          <p className="text-gray-500 mb-1">Max Loss</p>
          <p className="text-red-400 font-bold">${premium}</p>
        </div>
        <div className="bg-gray-900 rounded-lg p-3 border border-gray-800">
          <p className="text-gray-500 mb-1">Break-Even</p>
          <p className="text-yellow-400 font-bold">${breakEven}</p>
        </div>
        <div className="bg-gray-900 rounded-lg p-3 border border-gray-800">
          <p className="text-gray-500 mb-1">Max Gain</p>
          <p className="text-emerald-400 font-bold">{type === 'call' ? 'Unlimited' : `$${strike - premium}`}</p>
        </div>
      </div>
    </div>
  );
}

function ChartsTab() {
  return (
    <div className="space-y-8">
      <SectionHeader
        icon={BarChart2}
        title="Payoff Diagrams"
        subtitle="Drag the sliders to see how strike price and premium affect your profit or loss."
        color="bg-violet-900 text-violet-300"
      />
      <PayoffChartSection type="call" />
      <PayoffChartSection type="put" />

      {/* Comparison chart */}
      <div className="card-dark p-6">
        <h3 className="text-base font-bold text-white mb-1">Side-by-Side Comparison</h3>
        <p className="text-gray-400 text-xs mb-4">Both with strike $100, premium $5</p>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart
            data={Array.from({ length: 61 }, (_, i) => {
              const price = 70 + i;
              return {
                price,
                call: callPayoff(price, 100, 5),
                put: putPayoff(price, 100, 5),
              };
            })}
            margin={{ top: 10, right: 10, bottom: 0, left: 10 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
            <XAxis dataKey="price" tick={{ fill: '#6b7280', fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
            <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
            <Tooltip content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              return (
                <div className="bg-gray-900 border border-gray-700 rounded-xl p-3 text-xs">
                  <p className="text-gray-400 mb-1">Stock @ <strong className="text-white">${label}</strong></p>
                  <p className="text-emerald-400">Call P&L: <strong>{payload[0]?.value >= 0 ? '+' : ''}{fmt(payload[0]?.value ?? 0)}</strong></p>
                  <p className="text-rose-400">Put P&L: <strong>{payload[1]?.value >= 0 ? '+' : ''}{fmt(payload[1]?.value ?? 0)}</strong></p>
                </div>
              );
            }} />
            <ReferenceLine y={0} stroke="#374151" />
            <Legend formatter={(v) => <span className="text-xs text-gray-400 capitalize">{v} Option</span>} />
            <Line type="monotone" dataKey="call" stroke="#10b981" strokeWidth={2} dot={false} name="Call" />
            <Line type="monotone" dataKey="put" stroke="#f43f5e" strokeWidth={2} dot={false} name="Put" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// ── Tab: Calculator ───────────────────────────────────────────────────────────
function CalculatorTab() {
  const [type, setType] = useState('call');
  const [strike, setStrike] = useState(100);
  const [premium, setPremium] = useState(5);
  const [contracts, setContracts] = useState(1);
  const [currentPrice, setCurrentPrice] = useState(110);

  const multiplier = contracts * 100;
  const rawPnl = type === 'call'
    ? callPayoff(currentPrice, strike, premium)
    : putPayoff(currentPrice, strike, premium);
  const totalPnl = rawPnl * multiplier;
  const totalCost = premium * multiplier;
  const breakEven = type === 'call' ? strike + premium : strike - premium;
  const isITM = type === 'call' ? currentPrice > strike : currentPrice < strike;
  const isProfit = totalPnl > 0;

  return (
    <div className="space-y-6">
      <SectionHeader
        icon={Calculator}
        title="P&L Calculator"
        subtitle="Model a real options trade and see your profit or loss."
        color="bg-cyan-900 text-cyan-300"
      />

      <div className="card-dark p-6 space-y-5">
        {/* Type toggle */}
        <div>
          <label className="text-xs text-gray-400 block mb-2">Option Type</label>
          <div className="flex gap-2">
            {['call', 'put'].map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={`flex-1 py-2.5 rounded-xl font-semibold text-sm capitalize transition-all ${
                  type === t
                    ? t === 'call' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                    : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                }`}
              >
                {t === 'call' ? '📈' : '📉'} {t}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          {[
            { label: 'Strike Price', value: strike, setter: setStrike, min: 50, max: 200, step: 1, prefix: '$' },
            { label: 'Premium per Share', value: premium, setter: setPremium, min: 0.5, max: 30, step: 0.5, prefix: '$' },
            { label: 'Number of Contracts', value: contracts, setter: setContracts, min: 1, max: 20, step: 1, prefix: '' },
            { label: 'Current Stock Price', value: currentPrice, setter: setCurrentPrice, min: 20, max: 300, step: 1, prefix: '$' },
          ].map(({ label, value, setter, min, max, step, prefix }) => (
            <div key={label}>
              <label className="text-xs text-gray-400 block mb-1">
                {label}: <strong className="text-white">{prefix}{value}</strong>
              </label>
              <input
                type="range" min={min} max={max} step={step} value={value}
                onChange={(e) => setter(Number(e.target.value))}
                className="w-full accent-indigo-500"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Results */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className={`card-dark p-6 border-2 ${isProfit ? 'border-emerald-700' : 'border-red-900'}`}>
          <p className="text-gray-400 text-xs mb-1">Total P&L ({contracts} contract{contracts > 1 ? 's' : ''})</p>
          <p className={`text-3xl font-bold ${isProfit ? 'text-emerald-400' : 'text-red-400'}`}>
            {totalPnl >= 0 ? '+' : ''}{fmt(totalPnl)}
          </p>
          <p className="text-gray-500 text-xs mt-1">{fmt(rawPnl)} per share × {multiplier} shares</p>
        </div>
        <div className="card-dark p-6 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Total Cost (premium)</span>
            <span className="text-white font-medium">{fmt(totalCost)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Break-Even Price</span>
            <span className="text-yellow-400 font-medium">${breakEven}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Option Status</span>
            <span className={isITM ? 'text-emerald-400 font-medium' : 'text-gray-500 font-medium'}>
              {isITM ? '✅ In the Money' : '❌ Out of the Money'}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Return on Premium</span>
            <span className={totalPnl >= 0 ? 'text-emerald-400 font-medium' : 'text-red-400 font-medium'}>
              {((totalPnl / totalCost) * 100).toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      {/* Insight banner */}
      <div className={`rounded-xl p-4 border text-sm ${isProfit ? 'bg-emerald-950 border-emerald-800 text-emerald-300' : 'bg-red-950 border-red-900 text-red-300'}`}>
        <strong>What this means: </strong>
        {type === 'call'
          ? currentPrice > strike
            ? `The stock rose above your strike price. You can buy at $${strike} and the market price is $${currentPrice} — that's a $${currentPrice - strike} intrinsic value per share.`
            : `The stock hasn't reached your strike price yet. You'd let the option expire and your only loss is the $${totalCost} premium.`
          : currentPrice < strike
          ? `The stock fell below your strike price. You can sell at $${strike} when the market is only $${currentPrice} — that's $${strike - currentPrice} intrinsic value per share.`
          : `The stock is above your strike price. A put profits when the stock falls. Your only loss is the $${totalCost} premium.`
        }
      </div>
    </div>
  );
}

// ── Tab: Quiz ─────────────────────────────────────────────────────────────────
const quizQuestions = [
  {
    q: 'A call option gives you the right to _____ a stock.',
    options: ['Sell', 'Buy', 'Short', 'Borrow'],
    answer: 1,
    explain: 'A CALL option gives the buyer the right to BUY shares at the strike price. Think "call the shares to you."',
  },
  {
    q: 'You pay $8 for a put option with a $50 strike. The stock drops to $30. What is your profit per share?',
    options: ['$12', '$20', '$30', '-$8'],
    answer: 0,
    explain: 'Put payoff = max(0, strike − price) − premium = max(0, 50−30) − 8 = 20 − 8 = $12.',
  },
  {
    q: 'What is the maximum loss for a call option BUYER?',
    options: ['Unlimited', 'The strike price', 'The premium paid', 'The stock price'],
    answer: 2,
    explain: 'If the stock never reaches the strike price, the option expires worthless. You only lose what you paid for it — the premium.',
  },
  {
    q: 'You own 100 shares of stock at $60. You buy a put with a $55 strike for $3. This strategy is called a ___.',
    options: ['Covered Call', 'Protective Put', 'Straddle', 'Bull Spread'],
    answer: 1,
    explain: 'Buying a put to protect shares you already own is a "Protective Put" — it acts like insurance against a large drop.',
  },
  {
    q: 'A call option with a strike of $100 and the stock trading at $115 is ___.',
    options: ['Out of the Money', 'At the Money', 'In the Money', 'Expired'],
    answer: 2,
    explain: 'A call is "In the Money" when the stock price is ABOVE the strike price. Here $115 > $100, so it\'s ITM.',
  },
  {
    q: 'You buy a call: strike $80, premium $4. At what stock price do you break even?',
    options: ['$80', '$76', '$84', '$88'],
    answer: 2,
    explain: 'Break-even for a long call = strike + premium = $80 + $4 = $84. At $84 your gain exactly covers the cost.',
  },
];

function QuizTab() {
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [answers, setAnswers] = useState([]);

  const q = quizQuestions[current];
  const isCorrect = selected === q.answer;

  const handleSelect = (idx) => {
    if (selected !== null) return;
    setSelected(idx);
    if (idx === q.answer) setScore((s) => s + 1);
    setAnswers((a) => [...a, idx]);
  };

  const next = () => {
    if (current + 1 >= quizQuestions.length) {
      setDone(true);
    } else {
      setCurrent((c) => c + 1);
      setSelected(null);
    }
  };

  const reset = () => {
    setCurrent(0);
    setSelected(null);
    setScore(0);
    setDone(false);
    setAnswers([]);
  };

  if (done) {
    const pct = Math.round((score / quizQuestions.length) * 100);
    return (
      <div className="space-y-6">
        <SectionHeader
          icon={Award}
          title="Quiz Complete!"
          subtitle="Here's how you did."
          color="bg-yellow-900 text-yellow-300"
        />
        <div className="card-dark p-8 text-center space-y-4">
          <div className={`text-6xl font-bold ${pct >= 80 ? 'text-emerald-400' : pct >= 50 ? 'text-yellow-400' : 'text-red-400'}`}>
            {pct}%
          </div>
          <p className="text-white text-lg font-semibold">{score} / {quizQuestions.length} correct</p>
          <p className="text-gray-400 text-sm">
            {pct === 100 ? 'Perfect score! You really know your options.' :
             pct >= 80 ? 'Great job! You have a solid grasp of the basics.' :
             pct >= 50 ? 'Not bad — review the Basics and Charts tabs to fill in the gaps.' :
             'Keep learning! Go back through the Basics and Diagrams tabs.'}
          </p>
          <button onClick={reset}
            className="mt-4 flex items-center gap-2 mx-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-white text-sm font-semibold transition-colors">
            <RefreshCw size={15} /> Try Again
          </button>
        </div>
        {/* Review */}
        <div className="card-dark p-6">
          <h3 className="text-white font-bold mb-4">Review Answers</h3>
          <div className="space-y-3">
            {quizQuestions.map((qItem, i) => {
              const userAns = answers[i];
              const correct = userAns === qItem.answer;
              return (
                <div key={i} className={`rounded-xl p-4 border ${correct ? 'border-emerald-800 bg-emerald-950' : 'border-red-900 bg-red-950'}`}>
                  <div className="flex items-start gap-2 mb-2">
                    {correct ? <CheckCircle size={16} className="text-emerald-400 mt-0.5 shrink-0" /> : <XCircle size={16} className="text-red-400 mt-0.5 shrink-0" />}
                    <p className="text-white text-sm font-medium">{qItem.q}</p>
                  </div>
                  {!correct && <p className="text-xs text-gray-400 ml-6">Your answer: <span className="text-red-400">{qItem.options[userAns]}</span></p>}
                  <p className="text-xs text-gray-400 ml-6 mt-1">{qItem.explain}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        icon={Award}
        title="Test Your Knowledge"
        subtitle="6 questions covering puts, calls, and key concepts."
        color="bg-yellow-900 text-yellow-300"
      />

      <div className="card-dark p-6 space-y-6">
        {/* Progress */}
        <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
          <span>Question {current + 1} of {quizQuestions.length}</span>
          <span>{score} correct</span>
        </div>
        <div className="h-1.5 bg-gray-800 rounded-full">
          <div
            className="h-1.5 bg-indigo-500 rounded-full transition-all"
            style={{ width: `${((current) / quizQuestions.length) * 100}%` }}
          />
        </div>

        <p className="text-white font-semibold text-base leading-snug">{q.q}</p>

        <div className="space-y-2">
          {q.options.map((opt, idx) => {
            let cls = 'bg-gray-900 border-gray-700 text-gray-300 hover:border-indigo-500 cursor-pointer';
            if (selected !== null) {
              if (idx === q.answer) cls = 'bg-emerald-950 border-emerald-600 text-emerald-300';
              else if (idx === selected) cls = 'bg-red-950 border-red-700 text-red-400';
              else cls = 'bg-gray-900 border-gray-800 text-gray-600 cursor-default';
            }
            return (
              <button
                key={idx}
                onClick={() => handleSelect(idx)}
                className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all ${cls}`}
              >
                <span className="font-semibold text-gray-500 mr-2">{String.fromCharCode(65 + idx)}.</span> {opt}
              </button>
            );
          })}
        </div>

        {selected !== null && (
          <div className={`rounded-xl p-4 border text-sm ${isCorrect ? 'bg-emerald-950 border-emerald-800 text-emerald-300' : 'bg-red-950 border-red-900 text-red-300'}`}>
            <strong>{isCorrect ? '✅ Correct!' : '❌ Not quite.'}</strong> {q.explain}
          </div>
        )}

        {selected !== null && (
          <button onClick={next}
            className="flex items-center gap-1.5 ml-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-white text-sm font-semibold transition-colors">
            {current + 1 >= quizQuestions.length ? 'See Results' : 'Next Question'}
            <ChevronRight size={15} />
          </button>
        )}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
const TABS = [
  { id: 'basics', label: 'The Basics', icon: BookOpen },
  { id: 'charts', label: 'Payoff Diagrams', icon: BarChart2 },
  { id: 'calculator', label: 'P&L Calculator', icon: Calculator },
  { id: 'quiz', label: 'Quiz', icon: Award },
];

export default function PutsCallsPage() {
  const [tab, setTab] = useState('basics');

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <div className="bg-gray-900 border-b border-gray-800 px-4 py-5">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-1">
            <div className="flex gap-1">
              <span className="inline-block w-3 h-3 rounded-full bg-emerald-500" />
              <span className="inline-block w-3 h-3 rounded-full bg-rose-500" />
            </div>
            <h1 className="text-2xl font-bold text-white">Puts &amp; Calls</h1>
            <span className="text-xs bg-indigo-900 text-indigo-300 px-2 py-0.5 rounded-full font-medium">Beginner Guide</span>
          </div>
          <p className="text-gray-400 text-sm">
            Learn how stock options work — no Wall Street jargon required.
          </p>
        </div>
      </div>

      {/* Tab bar */}
      <div className="bg-gray-900 border-b border-gray-800 px-4">
        <div className="max-w-3xl mx-auto flex overflow-x-auto gap-1 py-2 scrollbar-hide">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                tab === id
                  ? 'bg-indigo-700 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-3xl mx-auto px-4 py-8">
        {tab === 'basics' && <BasicsTab />}
        {tab === 'charts' && <ChartsTab />}
        {tab === 'calculator' && <CalculatorTab />}
        {tab === 'quiz' && <QuizTab />}
      </div>
    </div>
  );
}
