// Read-only import of a Ledger Live "operation history" CSV export.
//
// In Ledger Live: Settings → Accounts → Export operation history.
// The file never leaves the browser. We keep only dates, tickers, amounts and
// dollar values; the xpub and transaction hashes are dropped on purpose.
// No seed phrase, private key or device connection is ever needed.

import { differenceInCalendarDays, format, parseISO } from 'date-fns';

const STORAGE_KEY = 'dca-tracker:ledger-import:v1';

const COIN_NAMES = {
  BTC: 'Bitcoin', ETH: 'Ethereum', SOL: 'Solana', ADA: 'Cardano', BNB: 'BNB',
  DOT: 'Polkadot', AVAX: 'Avalanche', LINK: 'Chainlink', MATIC: 'Polygon',
  POL: 'Polygon', ATOM: 'Cosmos', XRP: 'XRP', LTC: 'Litecoin', DOGE: 'Dogecoin',
  XLM: 'Stellar', TRX: 'TRON', USDT: 'Tether', USDC: 'USD Coin',
};

const REQUIRED_COLUMNS = [
  'Operation Date', 'Status', 'Currency Ticker', 'Operation Type', 'Operation Amount',
];

// Minimal RFC 4180 CSV parser (handles quoted fields, commas and CRLF).
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some(v => v !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some(v => v !== '')) rows.push(row);
  return rows;
}

function toNumber(value) {
  if (value == null || value === '') return null;
  const n = Number(String(value).replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

function inferFrequency(dates) {
  if (dates.length < 2) return 'monthly';
  const gaps = [];
  for (let i = 1; i < dates.length; i++) {
    gaps.push(differenceInCalendarDays(parseISO(dates[i]), parseISO(dates[i - 1])));
  }
  gaps.sort((a, b) => a - b);
  const median = gaps[Math.floor(gaps.length / 2)];
  if (median <= 2) return 'daily';
  if (median <= 10) return 'weekly';
  if (median <= 20) return 'biweekly';
  return 'monthly';
}

/**
 * Turn Ledger Live CSV text into dashboard schedules.
 * Incoming (IN) confirmed operations count as purchases. Outgoing operations
 * are counted separately so the dashboard can tell the user they were skipped.
 */
export function buildSchedulesFromLedgerCsv(text) {
  const rows = parseCsv(text);
  if (rows.length === 0) throw new Error('The file is empty.');
  const header = rows[0].map(h => h.trim());
  const missing = REQUIRED_COLUMNS.filter(c => !header.includes(c));
  if (missing.length) {
    throw new Error(
      `This doesn't look like a Ledger Live export (missing: ${missing.join(', ')}). ` +
      'In Ledger Live go to Settings → Accounts → Export operation history.'
    );
  }
  const col = name => header.indexOf(name);
  const idx = {
    date: col('Operation Date'),
    status: col('Status'),
    ticker: col('Currency Ticker'),
    type: col('Operation Type'),
    amount: col('Operation Amount'),
    fees: col('Operation Fees'),
    cvTicker: col('Countervalue Ticker'),
    cvAtOp: col('Countervalue at Operation Date'),
    cvNow: col('Countervalue at CSV Export'),
  };

  const byTicker = {};
  let skippedOutgoing = 0;
  let skippedNoValue = 0;
  let countervalueTicker = '';

  for (const r of rows.slice(1)) {
    const status = r[idx.status];
    const type = (r[idx.type] || '').toUpperCase();
    const ticker = (r[idx.ticker] || '').trim().toUpperCase();
    const quantity = toNumber(r[idx.amount]);
    if (!ticker || !quantity || status === 'Failed') continue;

    if (idx.cvTicker >= 0 && r[idx.cvTicker]) countervalueTicker = r[idx.cvTicker];
    const entry = byTicker[ticker] ||= { purchases: [], currentPrice: null };

    const cvNow = idx.cvNow >= 0 ? toNumber(r[idx.cvNow]) : null;
    if (cvNow && quantity > 0) entry.currentPrice = cvNow / quantity;

    if (type !== 'IN') {
      if (type === 'OUT') skippedOutgoing++;
      continue;
    }
    const cvAtOp = idx.cvAtOp >= 0 ? toNumber(r[idx.cvAtOp]) : null;
    if (!cvAtOp) { skippedNoValue++; continue; }

    entry.purchases.push({
      date: format(parseISO(r[idx.date]), 'yyyy-MM-dd'),
      quantity,
      price: cvAtOp / quantity,
      // Incoming network fees are paid by the sender, so they are not the buyer's cost.
      fees: 0,
      amount: cvAtOp,
    });
  }

  const schedules = Object.entries(byTicker)
    .filter(([, e]) => e.purchases.length > 0)
    .map(([symbol, e], i) => {
      const purchases = e.purchases.sort((a, b) => a.date.localeCompare(b.date));
      const dates = purchases.map(p => p.date);
      const total = purchases.reduce((s, p) => s + p.amount, 0);
      const last = purchases[purchases.length - 1];
      const currentPrice = e.currentPrice ?? last.price;
      return {
        id: `ledger-${symbol}-${i}`,
        coin: COIN_NAMES[symbol] || symbol,
        symbol,
        amountUSD: total / purchases.length,
        frequency: inferFrequency(dates),
        startDate: dates[0],
        status: 'active',
        source: 'ledger',
        purchases,
        currentPrice,
        // Known prices: each purchase date plus today's price from the export.
        priceHistory: [
          ...purchases.map(p => ({ date: p.date, price: p.price })),
          { date: format(new Date(), 'yyyy-MM-dd'), price: currentPrice },
        ],
      };
    });

  if (schedules.length === 0) {
    throw new Error(
      'No incoming transactions with a dollar value were found. Make sure Ledger Live ' +
      'has a countervalue currency set (Settings → General) before exporting.'
    );
  }

  return {
    schedules,
    summary: {
      importedAt: new Date().toISOString(),
      countervalueTicker: countervalueTicker || 'USD',
      purchaseCount: schedules.reduce((s, x) => s + x.purchases.length, 0),
      skippedOutgoing,
      skippedNoValue,
    },
  };
}

export function saveLedgerImport(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* storage full or disabled */ }
}

export function loadLedgerImport() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearLedgerImport() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
}
