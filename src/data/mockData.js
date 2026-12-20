import { subDays, subWeeks, subMonths, format, addDays, addWeeks } from 'date-fns';

// ─── Coin Color Palette ───────────────────────────────────────────────────────
export const COIN_COLORS = {
  BTC: '#F7931A',
  ETH: '#627EEA',
  SOL: '#14F195',
  ADA: '#0033AD',
  BNB: '#F3BA2F',
  DOT: '#E6007A',
  AVAX: '#E84142',
  LINK: '#2A5ADA',
  MATIC: '#8247E5',
  ATOM: '#6F7390',
};

const FALLBACK_COLORS = [
  '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4',
  '#EC4899', '#84CC16', '#F97316', '#14B8A6', '#A78BFA',
];

export function getCoinColor(symbol, allSymbols = []) {
  if (COIN_COLORS[symbol]) return COIN_COLORS[symbol];
  const idx = allSymbols.indexOf(symbol);
  return FALLBACK_COLORS[idx >= 0 ? idx % FALLBACK_COLORS.length : 0];
}

// ─── Mock Price History ───────────────────────────────────────────────────────
function generatePriceHistory(basePrice, daysBack, volatility = 0.04) {
  const prices = [];
  let price = basePrice * (0.6 + Math.random() * 0.3);
  const now = new Date();
  for (let i = daysBack; i >= 0; i--) {
    const date = subDays(now, i);
    price = price * (1 + (Math.random() - 0.5) * volatility);
    prices.push({ date: format(date, 'yyyy-MM-dd'), price: Math.max(price, 0.01) });
  }
  return prices;
}

const BTC_PRICES = generatePriceHistory(95000, 365);
const ETH_PRICES = generatePriceHistory(3800, 365);
const SOL_PRICES = generatePriceHistory(200, 365);
const ADA_PRICES = generatePriceHistory(0.95, 365);

const PRICE_DATA = { BTC: BTC_PRICES, ETH: ETH_PRICES, SOL: SOL_PRICES, ADA: ADA_PRICES };

export function getPriceOnDate(symbol, dateStr) {
  const prices = PRICE_DATA[symbol];
  if (!prices) return 100;
  const found = prices.find(p => p.date === dateStr);
  if (found) return found.price;
  // interpolate
  const sorted = prices.slice().sort((a, b) => a.date.localeCompare(b.date));
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i].date <= dateStr && sorted[i + 1].date >= dateStr) {
      return (sorted[i].price + sorted[i + 1].price) / 2;
    }
  }
  return sorted[sorted.length - 1]?.price || 100;
}

// Price lookup for a schedule that carries its own prices (e.g. a Ledger import).
// Linear interpolation between known points; clamps at both ends.
export function priceFromHistory(history, dateStr) {
  if (!history || history.length === 0) return 0;
  const sorted = history.slice().sort((a, b) => a.date.localeCompare(b.date));
  if (dateStr <= sorted[0].date) return sorted[0].price;
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i], b = sorted[i + 1];
    if (a.date <= dateStr && b.date >= dateStr) {
      const span = new Date(b.date) - new Date(a.date);
      const t = span > 0 ? (new Date(dateStr) - new Date(a.date)) / span : 0;
      return a.price + (b.price - a.price) * t;
    }
  }
  return sorted[sorted.length - 1].price;
}

function schedulePriceOnDate(schedule, dateStr) {
  return schedule.priceHistory
    ? priceFromHistory(schedule.priceHistory, dateStr)
    : getPriceOnDate(schedule.symbol, dateStr);
}

export function getCurrentPrice(symbol) {
  const prices = PRICE_DATA[symbol];
  if (!prices || prices.length === 0) return 100;
  return prices[prices.length - 1].price;
}

// ─── Generate Purchases ───────────────────────────────────────────────────────
function generatePurchases(symbol, amountUSD, frequency, startDate, missRate = 0.05) {
  const purchases = [];
  const now = new Date();
  let date = new Date(startDate);

  while (date <= now) {
    const dateStr = format(date, 'yyyy-MM-dd');
    if (Math.random() > missRate) {
      const price = getPriceOnDate(symbol, dateStr);
      const fees = amountUSD * 0.001;
      const quantity = (amountUSD - fees) / price;
      purchases.push({ date: dateStr, quantity, price, fees, amount: amountUSD });
    }
    if (frequency === 'daily') date = addDays(date, 1);
    else if (frequency === 'weekly') date = addWeeks(date, 1);
    else if (frequency === 'biweekly') date = addWeeks(date, 2);
    else date = addDays(date, 30); // monthly
  }
  return purchases;
}

// ─── DCA Schedules ───────────────────────────────────────────────────────────
export const DCA_SCHEDULES = [
  {
    id: 1,
    coin: 'Bitcoin',
    symbol: 'BTC',
    amountUSD: 200,
    frequency: 'weekly',
    startDate: format(subMonths(new Date(), 10), 'yyyy-MM-dd'),
    status: 'active',
  },
  {
    id: 2,
    coin: 'Ethereum',
    symbol: 'ETH',
    amountUSD: 150,
    frequency: 'weekly',
    startDate: format(subMonths(new Date(), 8), 'yyyy-MM-dd'),
    status: 'active',
  },
  {
    id: 3,
    coin: 'Solana',
    symbol: 'SOL',
    amountUSD: 100,
    frequency: 'biweekly',
    startDate: format(subMonths(new Date(), 6), 'yyyy-MM-dd'),
    status: 'active',
  },
  {
    id: 4,
    coin: 'Cardano',
    symbol: 'ADA',
    amountUSD: 75,
    frequency: 'monthly',
    startDate: format(subMonths(new Date(), 12), 'yyyy-MM-dd'),
    status: 'active',
  },
];

// Attach purchases to schedules
export const SCHEDULES_WITH_PURCHASES = DCA_SCHEDULES.map(s => ({
  ...s,
  purchases: generatePurchases(s.symbol, s.amountUSD, s.frequency, s.startDate),
}));

// ─── Derived Stats ────────────────────────────────────────────────────────────
export function computeScheduleStats(schedule) {
  const { purchases, symbol } = schedule;
  if (!purchases || purchases.length === 0) {
    return {
      totalInvested: 0, totalQuantity: 0, avgPrice: 0,
      currentValue: 0, pnl: 0, pnlPct: 0, currentPrice: 0,
      totalFees: 0, purchaseCount: 0, lowestPrice: 0, highestPrice: 0,
    };
  }
  const totalInvested = purchases.reduce((s, p) => s + p.amount, 0);
  const totalQuantity = purchases.reduce((s, p) => s + p.quantity, 0);
  const totalFees = purchases.reduce((s, p) => s + p.fees, 0);
  const avgPrice = totalInvested / totalQuantity;
  const currentPrice = schedule.currentPrice ?? getCurrentPrice(symbol);
  const currentValue = totalQuantity * currentPrice;
  const pnl = currentValue - totalInvested;
  const pnlPct = (pnl / totalInvested) * 100;
  const prices = purchases.map(p => p.price);
  return {
    totalInvested, totalQuantity, avgPrice, currentValue, pnl, pnlPct,
    currentPrice, totalFees, purchaseCount: purchases.length,
    lowestPrice: Math.min(...prices), highestPrice: Math.max(...prices),
  };
}

// ─── Timeline Data ────────────────────────────────────────────────────────────
export function buildTimelineData(schedules) {
  // Collect all dates across all schedules
  const allDates = new Set();
  schedules.forEach(s => s.purchases.forEach(p => allDates.add(p.date)));
  const sortedDates = Array.from(allDates).sort();

  // Running totals per coin
  const cumQty = {};
  const cumInvested = {};
  schedules.forEach(s => {
    cumQty[s.symbol] = 0;
    cumInvested[s.symbol] = 0;
  });

  return sortedDates.map(date => {
    schedules.forEach(s => {
      const daypurchases = s.purchases.filter(p => p.date === date);
      daypurchases.forEach(p => {
        cumQty[s.symbol] += p.quantity;
        cumInvested[s.symbol] += p.amount;
      });
    });

    const point = { date };
    schedules.forEach(s => {
      point[`${s.symbol}_qty`] = parseFloat(cumQty[s.symbol].toFixed(8));
      point[`${s.symbol}_invested`] = parseFloat(cumInvested[s.symbol].toFixed(2));
      const currentPrice = schedulePriceOnDate(s, date);
      point[`${s.symbol}_value`] = parseFloat((cumQty[s.symbol] * currentPrice).toFixed(2));
    });
    return point;
  });
}

// ─── Calendar Data ───────────────────────────────────────────────────────────
export function buildCalendarData(schedules) {
  const byDate = {};
  schedules.forEach(s => {
    s.purchases.forEach(p => {
      if (!byDate[p.date]) byDate[p.date] = { total: 0, coins: [] };
      byDate[p.date].total += p.amount;
      byDate[p.date].coins.push({ symbol: s.symbol, amount: p.amount, quantity: p.quantity });
    });
  });
  return byDate;
}

// ─── Next Purchase Dates ──────────────────────────────────────────────────────
export function getNextPurchaseDate(schedule) {
  const { purchases, frequency } = schedule;
  if (!purchases || purchases.length === 0) return null;
  const lastDate = new Date(purchases[purchases.length - 1].date);
  if (frequency === 'daily') return format(addDays(lastDate, 1), 'yyyy-MM-dd');
  if (frequency === 'weekly') return format(addWeeks(lastDate, 1), 'yyyy-MM-dd');
  if (frequency === 'biweekly') return format(addWeeks(lastDate, 2), 'yyyy-MM-dd');
  return format(addDays(lastDate, 30), 'yyyy-MM-dd');
}
