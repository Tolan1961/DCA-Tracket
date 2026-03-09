/* ═══════════════════════════════════════════════════════════
   CRYPTO DCA TRACKER — Main Application
   ═══════════════════════════════════════════════════════════ */

'use strict';

/* ─── State ─────────────────────────────────────────────────── */
const state = {
  portfolios: [],
  currentPortfolioId: null,
  currentPeriod: 'ALL',
  transactions: { data: [], total: 0, page: 1, pages: 1 },
  schedules: [],
  prices: {},
  holdings: [],
  growthChart: null,
  allocationChart: null,
  txnSortCol: 'date',
  txnSortDir: -1,
  holdingsSortCol: 'current_value',
  holdingsSortDir: -1,
  calendarScheduleId: null,
  calendarYear: new Date().getFullYear(),
  calendarMonth: new Date().getMonth() + 1,
  txnFilters: { portfolio_id: '', coin: '', from: '', to: '' },
  txnPage: 1,
};

/* ─── Coin Colors ───────────────────────────────────────────── */
const COIN_COLORS = {
  BTC:  'rgba(247,147,26,0.85)',
  ETH:  'rgba(98,126,234,0.85)',
  XRP:  'rgba(35,137,215,0.85)',
  SOL:  'rgba(220,31,255,0.85)',
  ADA:  'rgba(0,51,173,0.85)',
  ALGO: 'rgba(0,180,160,0.85)',
  FLR:  'rgba(255,82,82,0.85)',
  AAVE: 'rgba(178,75,255,0.85)',
  UNI:  'rgba(255,0,122,0.85)',
  LINK: 'rgba(55,91,210,0.85)',
  XLM:  'rgba(0,130,255,0.85)',
  ONDO: 'rgba(50,200,150,0.85)',
  DOT:  'rgba(230,0,122,0.85)',
  AVAX: 'rgba(232,65,66,0.85)',
  MATIC:'rgba(130,71,229,0.85)',
  LTC:  'rgba(191,191,191,0.85)',
  BCH:  'rgba(139,195,74,0.85)',
  ATOM: 'rgba(110,139,255,0.85)',
  NEAR: 'rgba(0,213,220,0.85)',
};

function getCoinColor(symbol) {
  return COIN_COLORS[symbol] || `hsl(${Math.abs(symbol.split('').reduce((a,c)=>a+c.charCodeAt(0),0))%360},70%,60%)`;
}

/* ─── Utilities ─────────────────────────────────────────────── */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

function fmt(n, dec = 2) {
  if (n === null || n === undefined || isNaN(n)) return '—';
  return Number(n).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

function fmtUSD(n) {
  if (n === null || n === undefined || isNaN(n)) return '$—';
  const abs = Math.abs(n);
  if (abs >= 1e6) return (n >= 0 ? '' : '-') + '$' + fmt(abs / 1e6) + 'M';
  return '$' + fmt(n);
}

function fmtPct(n) {
  if (n === null || n === undefined || isNaN(n)) return '—';
  const sign = n >= 0 ? '+' : '';
  return sign + fmt(n, 2) + '%';
}

function colorClass(n) { return n >= 0 ? 'profit' : 'loss'; }

function plSpan(val, pct) {
  const cls = colorClass(val);
  return `<span class="${cls}">${fmtUSD(val)}</span> <span class="${cls} muted">${fmtPct(pct)}</span>`;
}

async function api(path, opts = {}) {
  try {
    const resp = await fetch('/api' + path, {
      headers: { 'Content-Type': 'application/json' },
      ...opts,
    });
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(err.error || `HTTP ${resp.status}`);
    }
    return resp.json();
  } catch (e) {
    console.error('API error:', path, e.message);
    throw e;
  }
}

/* ─── Toast ─────────────────────────────────────────────────── */
function toast(msg, type = 'info') {
  const wrap = $('#toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${msg}</span><button class="toast-close">✕</button>`;

  const dismiss = () => {
    el.style.animation = 'toastOut 0.3s ease forwards';
    setTimeout(() => el.remove(), 300);
  };

  el.querySelector('.toast-close').addEventListener('click', dismiss);
  el.addEventListener('click', dismiss);
  wrap.appendChild(el);
  setTimeout(dismiss, 5000);
}

/* ─── Confirm ───────────────────────────────────────────────── */
function confirm(msg) {
  return new Promise(resolve => {
    $('#confirm-message').textContent = msg;
    openModal('confirm-modal');
    const ok = $('#confirm-ok');
    const cancel = $('#confirm-cancel');
    const done = (val) => {
      closeModal('confirm-modal');
      ok.replaceWith(ok.cloneNode(true));
      cancel.replaceWith(cancel.cloneNode(true));
      resolve(val);
    };
    $('#confirm-ok').addEventListener('click', () => done(true), { once: true });
    $('#confirm-cancel').addEventListener('click', () => done(false), { once: true });
  });
}

/* ─── Modals ────────────────────────────────────────────────── */
function openModal(id) { $(`#${id}`).classList.add('open'); }
function closeModal(id) { $(`#${id}`).classList.remove('open'); }

document.addEventListener('click', e => {
  const close = e.target.closest('[data-close]');
  if (close) closeModal(close.dataset.close);
  if (e.target.classList.contains('modal-overlay')) closeModal(e.target.id);
});

/* ─── Tab Routing ───────────────────────────────────────────── */
$$('.nav-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('.nav-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    $$('.tab-content').forEach(c => c.classList.remove('active'));
    $(`#tab-${btn.dataset.tab}`).classList.add('active');

    if (btn.dataset.tab === 'transactions') loadTransactions();
    if (btn.dataset.tab === 'dca-schedules') loadSchedules();
  });
});

/* ═══════════════════════════════════════════════════════════
   PORTFOLIOS
   ═══════════════════════════════════════════════════════════ */
async function loadPortfolios() {
  state.portfolios = await api('/portfolios');
  renderPortfolioSelector();
  if (state.portfolios.length > 0 && !state.currentPortfolioId) {
    state.currentPortfolioId = state.portfolios[0].id;
  }
  updatePortfolioDropdowns();
  loadDashboard();
}

function renderPortfolioSelector() {
  const sel = $('#portfolio-selector');
  sel.innerHTML = state.portfolios.map(p =>
    `<option value="${p.id}" ${p.id === state.currentPortfolioId ? 'selected' : ''}>${p.name}</option>`
  ).join('') || '<option value="">No portfolios</option>';

  const p = state.portfolios.find(p => p.id === state.currentPortfolioId);
  if (p) {
    $('#portfolio-color-dot').style.background = p.color_tag || '#00ffff';
  }
}

function updatePortfolioDropdowns() {
  const options = state.portfolios.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
  ['txn-portfolio', 'sched-portfolio', 'filter-portfolio'].forEach(id => {
    const el = $(`#${id}`);
    if (!el) return;
    const first = el.options[0];
    el.innerHTML = (first ? `<option value="${first.value}">${first.textContent}</option>` : '') + options;
    if (state.currentPortfolioId) el.value = state.currentPortfolioId;
  });
}

$('#portfolio-selector').addEventListener('change', e => {
  state.currentPortfolioId = parseInt(e.target.value);
  const p = state.portfolios.find(p => p.id === state.currentPortfolioId);
  if (p) $('#portfolio-color-dot').style.background = p.color_tag || '#00ffff';
  updatePortfolioDropdowns();
  loadDashboard();
});

/* Add Portfolio */
$('#add-portfolio-btn').addEventListener('click', () => {
  $('#portfolio-modal-title').textContent = 'ADD PORTFOLIO';
  $('#portfolio-id').value = '';
  $('#portfolio-name').value = '';
  $('#portfolio-desc').value = '';
  $('#portfolio-color').value = '#00ffff';
  $('#portfolio-color-preview').style.background = '#00ffff';
  openModal('portfolio-modal');
});

$('#portfolio-color').addEventListener('input', e => {
  $('#portfolio-color-preview').style.background = e.target.value;
});

$('#portfolio-form').addEventListener('submit', async e => {
  e.preventDefault();
  const id = $('#portfolio-id').value;
  const data = {
    name: $('#portfolio-name').value,
    description: $('#portfolio-desc').value,
    color_tag: $('#portfolio-color').value,
  };
  try {
    if (id) {
      await api(`/portfolios/${id}`, { method: 'PUT', body: JSON.stringify(data) });
      toast('Portfolio updated', 'success');
    } else {
      const p = await api('/portfolios', { method: 'POST', body: JSON.stringify(data) });
      state.currentPortfolioId = p.id;
      toast('Portfolio created', 'success');
    }
    closeModal('portfolio-modal');
    await loadPortfolios();
  } catch (err) {
    toast(err.message, 'error');
  }
});

/* ═══════════════════════════════════════════════════════════
   DASHBOARD
   ═══════════════════════════════════════════════════════════ */
async function loadDashboard() {
  if (!state.currentPortfolioId) return;
  await Promise.all([
    loadPortfolioStats(),
    loadGrowthChart(),
    loadAllocationChart(),
    loadThisWeek(),
  ]);
}

async function loadPortfolioStats() {
  try {
    const data = await api(`/portfolios/${state.currentPortfolioId}/stats`);
    state.holdings = data.holdings || [];
    state.prices = {};
    data.holdings.forEach(h => { state.prices[h.coin] = h.current_price; });

    // Update stat cards
    const pl = data.total_pl;
    $('#stat-value').textContent = fmtUSD(data.total_value);
    $('#stat-value').className = 'stat-value ' + colorClass(pl);
    $('#stat-invested').textContent = fmtUSD(data.total_invested);
    $('#stat-pl').textContent = fmtUSD(pl);
    $('#stat-pl').className = 'stat-value ' + colorClass(pl);
    $('#stat-pl-pct').textContent = fmtPct(data.total_pl_pct);
    $('#stat-pl-pct').className = 'stat-sub ' + colorClass(pl);
    $('#stat-coins').textContent = data.coins_held;
    $('#stat-last-updated').textContent = 'Updated ' + new Date().toLocaleTimeString();

    const txnCount = data.holdings.reduce((a, h) => a + h.transactions, 0);
    $('#stat-txn-count').textContent = txnCount + ' transaction' + (txnCount !== 1 ? 's' : '');

    renderHoldingsTable(data.holdings);
  } catch (err) {
    toast('Failed to load portfolio stats: ' + err.message, 'error');
  }
}

function renderHoldingsTable(holdings) {
  const tbody = $('#holdings-tbody');
  if (!holdings.length) {
    tbody.innerHTML = '<tr><td colspan="9" class="empty-state">No holdings yet. Add a transaction!</td></tr>';
    return;
  }

  tbody.innerHTML = holdings.map((h, i) => `
    <tr>
      <td class="muted">${i + 1}</td>
      <td><span class="coin-symbol">${h.coin}</span></td>
      <td>${fmt(h.amount, 6)}</td>
      <td>${fmtUSD(h.avg_buy_price)}</td>
      <td class="price-cell" data-coin="${h.coin}">${fmtUSD(h.current_price)}</td>
      <td>${fmtUSD(h.current_value)}</td>
      <td class="${colorClass(h.pl)}">${fmtUSD(h.pl)}</td>
      <td class="${colorClass(h.pl_pct)}">${fmtPct(h.pl_pct)}</td>
      <td class="${colorClass(h.change_24h)}">${fmtPct(h.change_24h)}</td>
    </tr>
  `).join('');
}

/* ─── Growth Chart ──────────────────────────────────────────── */
async function loadGrowthChart() {
  try {
    const data = await api(`/portfolios/${state.currentPortfolioId}/value-history?period=${state.currentPeriod}`);

    if (state.growthChart) {
      state.growthChart.destroy();
      state.growthChart = null;
    }

    const ctx = $('#growth-chart').getContext('2d');

    if (!data.labels || data.labels.length === 0) {
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      return;
    }

    state.growthChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: data.labels,
        datasets: [
          {
            label: 'Total Invested',
            data: data.invested,
            borderColor: '#00ffff',
            borderDash: [5, 5],
            borderWidth: 2,
            pointRadius: 0,
            fill: false,
            tension: 0.2,
          },
          {
            label: 'Current Value',
            data: data.value,
            borderColor: '#00ff41',
            borderWidth: 2.5,
            pointRadius: 0,
            fill: true,
            backgroundColor: 'rgba(0,255,65,0.08)',
            tension: 0.2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { labels: { color: '#e0f7ff', font: { size: 12 }, boxWidth: 20 } },
          tooltip: {
            backgroundColor: 'rgba(10,14,39,0.95)',
            borderColor: '#00ffff',
            borderWidth: 1,
            titleColor: '#00ffff',
            bodyColor: '#e0f7ff',
            callbacks: {
              label: ctx => ` ${ctx.dataset.label}: ${fmtUSD(ctx.parsed.y)}`,
            },
          },
        },
        scales: {
          x: {
            type: 'time',
            time: { unit: data.labels.length > 90 ? 'month' : 'day', displayFormats: { day: 'MMM d', month: 'MMM yyyy' } },
            grid: { color: 'rgba(0,255,255,0.05)' },
            ticks: { color: '#7dd3fc', font: { size: 11 }, maxRotation: 0 },
          },
          y: {
            grid: { color: 'rgba(0,255,255,0.05)' },
            ticks: { color: '#7dd3fc', font: { size: 11 }, callback: v => fmtUSD(v) },
          },
        },
      },
    });

    // Stats panel
    const s = data.stats || {};
    $('#cs-start').textContent = fmtUSD(s.starting_value);
    $('#cs-current').textContent = fmtUSD(s.current_value);

    const profit = s.total_profit || 0;
    const roi = s.roi_pct || 0;
    const cs_profit = $('#cs-profit');
    cs_profit.textContent = fmtUSD(profit);
    cs_profit.className = 'cs-val ' + colorClass(profit);

    const cs_roi = $('#cs-roi');
    cs_roi.textContent = fmtPct(roi);
    cs_roi.className = 'cs-val ' + colorClass(roi);

    $('#cs-invested').textContent = fmtUSD(s.total_invested);
    $('#cs-peak').textContent = fmtUSD(s.peak_value);

  } catch (err) {
    console.error('Growth chart error:', err);
  }
}

$$('.period-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('.period-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.currentPeriod = btn.dataset.period;
    loadGrowthChart();
  });
});

/* ─── Allocation Chart ──────────────────────────────────────── */
async function loadAllocationChart() {
  try {
    const data = await api(`/portfolios/${state.currentPortfolioId}/coin-allocation`);
    const alloc = data.allocation || [];
    const p = state.portfolios.find(p => p.id === state.currentPortfolioId);
    if (p) $('#allocation-title').textContent = `COIN ALLOCATION — ${p.name.toUpperCase()}`;

    if (state.allocationChart) {
      state.allocationChart.destroy();
      state.allocationChart = null;
    }

    const ctx = $('#allocation-chart').getContext('2d');

    if (!alloc.length) {
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      $('#allocation-legend').innerHTML = '<div class="empty-state">No holdings</div>';
      return;
    }

    const colors = alloc.map(a => getCoinColor(a.coin));

    state.allocationChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: alloc.map(a => a.coin),
        datasets: [{
          data: alloc.map(a => a.percentage),
          backgroundColor: colors,
          borderColor: colors.map(c => c.replace('0.85', '1')),
          borderWidth: 2,
          hoverBorderWidth: 4,
          hoverBorderColor: '#00ffff',
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(10,14,39,0.95)',
            borderColor: '#00ffff',
            borderWidth: 1,
            titleColor: '#00ffff',
            bodyColor: '#e0f7ff',
            callbacks: {
              label: ctx => {
                const a = alloc[ctx.dataIndex];
                return [
                  ` Value: ${fmtUSD(a.value)}`,
                  ` Share: ${fmt(a.percentage)}%`,
                  ` 24h: ${fmtPct(a.change_24h)}`,
                  ` Amount: ${fmt(a.amount, 4)}`,
                ];
              },
            },
          },
        },
      },
    });

    // Legend
    $('#allocation-legend').innerHTML = alloc.map(a => `
      <div class="legend-item">
        <div class="legend-left">
          <div class="legend-dot" style="background:${getCoinColor(a.coin)}"></div>
          <span class="legend-coin">${a.coin}</span>
        </div>
        <span class="legend-pct">${fmt(a.percentage)}% &nbsp; ${fmtUSD(a.value)}</span>
      </div>
    `).join('');

  } catch (err) {
    console.error('Allocation chart error:', err);
  }
}

/* ─── This Week ─────────────────────────────────────────────── */
async function loadThisWeek() {
  try {
    const items = await api(`/dca/this-week?portfolio_id=${state.currentPortfolioId}`);
    const wrap = $('#this-week-list');

    if (!items.length) {
      wrap.innerHTML = '<div class="empty-state">No DCA purchases this week</div>';
      return;
    }

    wrap.innerHTML = items.map(item => `
      <div class="week-item ${item.completed ? 'completed' : ''}">
        <div>
          <div class="week-coin">${item.coin}</div>
          <div class="week-date">${item.date}</div>
        </div>
        <div class="week-amount">${fmtUSD(item.amount)}</div>
        ${!item.completed
          ? `<button class="btn-complete" data-sched="${item.schedule_id}" data-coin="${item.coin}" data-amount="${item.amount}" data-date="${item.date}">COMPLETE</button>`
          : '<span class="green">✓ DONE</span>'
        }
      </div>
    `).join('');

    wrap.querySelectorAll('.btn-complete').forEach(btn => {
      btn.addEventListener('click', () => quickCompleteDCA(btn));
    });

  } catch (err) {
    console.error('This week error:', err);
  }
}

async function quickCompleteDCA(btn) {
  const schedId = parseInt(btn.dataset.sched);
  const coin = btn.dataset.coin;
  const amount = parseFloat(btn.dataset.amount);
  const date = btn.dataset.date;

  // Fetch current price
  let price = state.prices[coin] || 0;
  if (!price) {
    try {
      const priceData = await api(`/prices/${coin}`);
      price = priceData.price || 0;
    } catch (e) { price = 0; }
  }

  const coinAmount = price > 0 ? amount / price : 0;

  try {
    await api('/transactions', {
      method: 'POST',
      body: JSON.stringify({
        portfolio_id: state.currentPortfolioId,
        coin,
        amount: parseFloat(coinAmount.toFixed(8)),
        price_at_purchase: price,
        total_cost: amount,
        date,
        notes: 'DCA auto-complete',
        dca_schedule_id: schedId,
      }),
    });
    toast(`DCA purchase recorded: ${fmtUSD(amount)} ${coin}`, 'success');
    loadDashboard();
  } catch (err) {
    toast(err.message, 'error');
  }
}

/* Price auto-refresh */
setInterval(async () => {
  if (!state.currentPortfolioId) return;
  try {
    const priceData = await api(`/prices/current?portfolio_id=${state.currentPortfolioId}`);
    state.prices = priceData;

    $$('.price-cell').forEach(cell => {
      const coin = cell.dataset.coin;
      const info = priceData[coin];
      if (info) {
        const newText = fmtUSD(info.price);
        if (cell.textContent !== newText) {
          cell.textContent = newText;
          cell.classList.add('price-flash');
          setTimeout(() => cell.classList.remove('price-flash'), 500);
        }
      }
    });

    $('#price-update-time').textContent = 'Updated ' + new Date().toLocaleTimeString();
    $('#stat-last-updated').textContent = 'Updated ' + new Date().toLocaleTimeString();
  } catch (e) {
    console.warn('Price refresh failed:', e.message);
  }
}, 60000);

/* ═══════════════════════════════════════════════════════════
   TRANSACTIONS
   ═══════════════════════════════════════════════════════════ */

/* Auto-calculate total cost */
['txn-amount', 'txn-price'].forEach(id => {
  $(`#${id}`).addEventListener('input', () => {
    const amt = parseFloat($('#txn-amount').value) || 0;
    const price = parseFloat($('#txn-price').value) || 0;
    if (amt && price) $('#txn-total-cost').value = (amt * price).toFixed(2);
  });
});

/* Add transaction */
$('#add-txn-form').addEventListener('submit', async e => {
  e.preventDefault();
  const data = {
    portfolio_id: $('#txn-portfolio').value,
    coin: $('#txn-coin').value,
    amount: $('#txn-amount').value,
    price_at_purchase: $('#txn-price').value,
    total_cost: $('#txn-total-cost').value || (parseFloat($('#txn-amount').value) * parseFloat($('#txn-price').value)),
    date: $('#txn-date').value,
    notes: $('#txn-notes').value,
  };

  try {
    await api('/transactions', { method: 'POST', body: JSON.stringify(data) });
    toast('Transaction added successfully', 'success');
    e.target.reset();
    // Set today's date
    $('#txn-date').value = new Date().toISOString().split('T')[0];
    loadTransactions();
    loadDashboard();
  } catch (err) {
    toast(err.message, 'error');
  }
});

/* Load transactions */
async function loadTransactions() {
  updatePortfolioDropdowns();
  const params = new URLSearchParams({
    page: state.txnPage,
    per_page: 50,
    ...(state.txnFilters.portfolio_id ? { portfolio_id: state.txnFilters.portfolio_id } : {}),
    ...(state.txnFilters.coin ? { coin: state.txnFilters.coin } : {}),
  });

  try {
    const data = await api(`/transactions?${params}`);
    state.transactions = data;

    renderTransactionStats(data.transactions);
    renderTransactionTable(data.transactions);
    renderPagination(data);
  } catch (err) {
    toast('Failed to load transactions: ' + err.message, 'error');
  }
}

function renderTransactionStats(txns) {
  const total = txns.length;
  const totalInvested = txns.reduce((a, t) => a + t.total_cost, 0);
  const avgSize = total ? totalInvested / total : 0;

  const coinCount = {};
  txns.forEach(t => { coinCount[t.coin] = (coinCount[t.coin] || 0) + 1; });
  const topCoin = Object.entries(coinCount).sort((a, b) => b[1] - a[1])[0];

  $('#txn-count').textContent = state.transactions.total || total;
  $('#txn-total-invested').textContent = fmtUSD(totalInvested);
  $('#txn-avg-size').textContent = fmtUSD(avgSize);
  $('#txn-top-coin').textContent = topCoin ? topCoin[0] : '—';
}

function renderTransactionTable(txns) {
  const tbody = $('#txn-tbody');
  if (!txns.length) {
    tbody.innerHTML = '<tr><td colspan="10" class="empty-state">No transactions found</td></tr>';
    return;
  }

  tbody.innerHTML = txns.map(t => {
    const pName = (state.portfolios.find(p => p.id === t.portfolio_id) || {}).name || '—';
    const currentPrice = state.prices[t.coin] || 0;
    const currentValue = t.amount * currentPrice;
    const pl = currentValue - t.total_cost;
    const plPct = t.total_cost ? (pl / t.total_cost * 100) : 0;

    return `
      <tr>
        <td>${t.date}</td>
        <td class="muted">${pName}</td>
        <td><span class="coin-symbol">${t.coin}</span></td>
        <td>${fmt(t.amount, 6)}</td>
        <td>${fmtUSD(t.price_at_purchase)}</td>
        <td>${fmtUSD(t.total_cost)}</td>
        <td>${currentPrice > 0 ? fmtUSD(currentValue) : '—'}</td>
        <td class="${colorClass(pl)}">${currentPrice > 0 ? plSpan(pl, plPct) : '—'}</td>
        <td class="muted" style="max-width:150px;overflow:hidden;text-overflow:ellipsis;" title="${t.notes || ''}">${t.notes || ''}</td>
        <td>
          <button class="btn-secondary btn-small" onclick="editTransaction(${t.id})">✏</button>
          <button class="btn-danger btn-small" onclick="deleteTransaction(${t.id})">✕</button>
        </td>
      </tr>
    `;
  }).join('');
}

function renderPagination(data) {
  const wrap = $('#txn-pagination');
  if (data.pages <= 1) { wrap.innerHTML = ''; return; }

  let html = '';
  if (data.page > 1) html += `<button class="page-btn" onclick="goPage(${data.page - 1})">←</button>`;

  for (let i = 1; i <= data.pages; i++) {
    if (i === 1 || i === data.pages || Math.abs(i - data.page) <= 2) {
      html += `<button class="page-btn ${i === data.page ? 'active' : ''}" onclick="goPage(${i})">${i}</button>`;
    } else if (Math.abs(i - data.page) === 3) {
      html += '<span class="muted">…</span>';
    }
  }

  if (data.page < data.pages) html += `<button class="page-btn" onclick="goPage(${data.page + 1})">→</button>`;
  wrap.innerHTML = html;
}

function goPage(page) {
  state.txnPage = page;
  loadTransactions();
}

window.goPage = goPage;

/* Filters */
$('#apply-filters-btn').addEventListener('click', () => {
  state.txnFilters.portfolio_id = $('#filter-portfolio').value;
  state.txnFilters.coin = $('#filter-coin').value;
  state.txnPage = 1;
  loadTransactions();
});

$('#reset-filters-btn').addEventListener('click', () => {
  $('#filter-portfolio').value = '';
  $('#filter-coin').value = '';
  $('#filter-from').value = '';
  $('#filter-to').value = '';
  state.txnFilters = { portfolio_id: '', coin: '', from: '', to: '' };
  state.txnPage = 1;
  loadTransactions();
});

/* Export CSV */
$('#export-csv-btn').addEventListener('click', () => {
  const pid = state.currentPortfolioId;
  window.location.href = `/api/transactions/export${pid ? '?portfolio_id=' + pid : ''}`;
});

/* Edit transaction */
window.editTransaction = async function(id) {
  try {
    const t = await api(`/transactions/${id}`);
    $('#edit-txn-id').value = t.id;
    $('#edit-txn-coin').value = t.coin;
    $('#edit-txn-amount').value = t.amount;
    $('#edit-txn-price').value = t.price_at_purchase;
    $('#edit-txn-cost').value = t.total_cost;
    $('#edit-txn-date').value = t.date;
    $('#edit-txn-notes').value = t.notes || '';
    openModal('edit-txn-modal');
  } catch (err) {
    toast(err.message, 'error');
  }
};

$('#edit-txn-form').addEventListener('submit', async e => {
  e.preventDefault();
  const id = $('#edit-txn-id').value;
  const data = {
    coin: $('#edit-txn-coin').value,
    amount: parseFloat($('#edit-txn-amount').value),
    price_at_purchase: parseFloat($('#edit-txn-price').value),
    total_cost: parseFloat($('#edit-txn-cost').value),
    date: $('#edit-txn-date').value,
    notes: $('#edit-txn-notes').value,
  };
  try {
    await api(`/transactions/${id}`, { method: 'PUT', body: JSON.stringify(data) });
    toast('Transaction updated', 'success');
    closeModal('edit-txn-modal');
    loadTransactions();
    loadDashboard();
  } catch (err) {
    toast(err.message, 'error');
  }
});

/* Delete transaction */
window.deleteTransaction = async function(id) {
  const ok = await confirm('Delete this transaction? This cannot be undone.');
  if (!ok) return;
  try {
    await api(`/transactions/${id}`, { method: 'DELETE' });
    toast('Transaction deleted', 'success');
    loadTransactions();
    loadDashboard();
  } catch (err) {
    toast(err.message, 'error');
  }
};

/* ═══════════════════════════════════════════════════════════
   DCA SCHEDULES
   ═══════════════════════════════════════════════════════════ */
async function loadSchedules() {
  updatePortfolioDropdowns();
  try {
    const q = state.currentPortfolioId ? `?portfolio_id=${state.currentPortfolioId}` : '';
    state.schedules = await api(`/dca/schedules${q}`);
    renderScheduleCards();
    renderCalendarScheduleSelector();
    loadMissedPurchases();
  } catch (err) {
    toast('Failed to load schedules: ' + err.message, 'error');
  }
}

function renderScheduleCards() {
  const grid = $('#schedules-grid');
  if (!state.schedules.length) {
    grid.innerHTML = '<div class="empty-state">No DCA schedules yet. Create one below!</div>';
    return;
  }

  grid.innerHTML = state.schedules.map(s => {
    const adherence = s.adherence || 0;
    const adherenceCls = adherence >= 90 ? 'excellent' : adherence >= 70 ? 'good' : 'poor';
    const adherenceColor = adherence >= 90 ? 'var(--green)' : adherence >= 70 ? 'var(--yellow)' : 'var(--red)';

    return `
      <div class="schedule-card ${s.active ? '' : 'paused'}">
        <div class="sched-header">
          <span class="sched-coin">${s.coin}</span>
          <div class="sched-actions">
            <button class="btn-secondary btn-small" onclick="editSchedule(${s.id})">✏</button>
            <button class="btn-secondary btn-small" onclick="toggleSchedule(${s.id}, ${s.active})">${s.active ? '⏸' : '▶'}</button>
            <button class="btn-danger btn-small" onclick="deleteSchedule(${s.id})">✕</button>
          </div>
        </div>
        <div class="sched-info">
          <div class="sched-row">
            <span class="sched-row-label">Amount</span>
            <span class="sched-row-val">${fmtUSD(s.amount)} / ${s.frequency}</span>
          </div>
          <div class="sched-row">
            <span class="sched-row-label">Next Purchase</span>
            <span class="sched-row-val">${s.next_purchase_date || '—'}</span>
          </div>
          <div class="sched-row">
            <span class="sched-row-label">Started</span>
            <span class="sched-row-val">${s.start_date}</span>
          </div>
          <div class="sched-row">
            <span class="sched-row-label">Status</span>
            <span class="sched-row-val" style="color:${s.active ? 'var(--green)' : 'var(--text-muted)'}">${s.active ? 'ACTIVE' : 'PAUSED'}</span>
          </div>
        </div>
        <div class="adherence-bar-wrap">
          <div class="adherence-label">
            <span style="color:${adherenceColor}">Adherence: ${adherence}%</span>
            <span class="muted">${s.completed_count || 0}/${s.expected_count || 0}</span>
          </div>
          <div class="adherence-bar">
            <div class="adherence-fill ${adherenceCls}" style="width:${Math.min(adherence, 100)}%"></div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderCalendarScheduleSelector() {
  const sel = $('#calendar-schedule-selector');
  sel.innerHTML = '<option value="">Select schedule…</option>' +
    state.schedules.map(s =>
      `<option value="${s.id}">${s.coin} — ${s.frequency}</option>`
    ).join('');
}

/* Add Schedule */
$('#add-schedule-form').addEventListener('submit', async e => {
  e.preventDefault();
  const data = {
    portfolio_id: $('#sched-portfolio').value,
    coin: $('#sched-coin').value,
    amount: $('#sched-amount').value,
    frequency: $('#sched-frequency').value,
    start_date: $('#sched-start-date').value,
  };
  try {
    await api('/dca/schedules', { method: 'POST', body: JSON.stringify(data) });
    toast('DCA schedule created', 'success');
    e.target.reset();
    loadSchedules();
  } catch (err) {
    toast(err.message, 'error');
  }
});

/* Edit schedule */
window.editSchedule = async function(id) {
  const s = state.schedules.find(x => x.id === id);
  if (!s) return;
  $('#edit-sched-id').value = s.id;
  $('#edit-sched-amount').value = s.amount;
  $('#edit-sched-frequency').value = s.frequency;
  openModal('edit-sched-modal');
};

$('#edit-sched-form').addEventListener('submit', async e => {
  e.preventDefault();
  const id = $('#edit-sched-id').value;
  const data = {
    amount: parseFloat($('#edit-sched-amount').value),
    frequency: $('#edit-sched-frequency').value,
  };
  try {
    await api(`/dca/schedules/${id}`, { method: 'PUT', body: JSON.stringify(data) });
    toast('Schedule updated', 'success');
    closeModal('edit-sched-modal');
    loadSchedules();
  } catch (err) {
    toast(err.message, 'error');
  }
});

/* Toggle schedule */
window.toggleSchedule = async function(id, active) {
  try {
    await api(`/dca/schedules/${id}`, { method: 'PUT', body: JSON.stringify({ active: !active }) });
    toast(`Schedule ${active ? 'paused' : 'resumed'}`, 'info');
    loadSchedules();
  } catch (err) {
    toast(err.message, 'error');
  }
};

/* Delete schedule */
window.deleteSchedule = async function(id) {
  const ok = await confirm('Delete this DCA schedule? Linked transactions will remain but be unlinked.');
  if (!ok) return;
  try {
    await api(`/dca/schedules/${id}`, { method: 'DELETE' });
    toast('Schedule deleted', 'success');
    loadSchedules();
  } catch (err) {
    toast(err.message, 'error');
  }
};

/* Auto-link */
$('#auto-link-btn').addEventListener('click', async () => {
  try {
    const data = await api('/dca/auto-link-transactions', {
      method: 'POST',
      body: JSON.stringify({ portfolio_id: state.currentPortfolioId }),
    });
    toast(data.message, 'success');
    loadSchedules();
  } catch (err) {
    toast(err.message, 'error');
  }
});

/* ─── Calendar ──────────────────────────────────────────────── */
$('#calendar-schedule-selector').addEventListener('change', e => {
  state.calendarScheduleId = parseInt(e.target.value) || null;
  if (state.calendarScheduleId) renderCalendar();
});

$('#cal-prev').addEventListener('click', () => {
  state.calendarMonth--;
  if (state.calendarMonth < 1) { state.calendarMonth = 12; state.calendarYear--; }
  if (state.calendarScheduleId) renderCalendar();
  else updateCalendarMonthLabel();
});

$('#cal-next').addEventListener('click', () => {
  state.calendarMonth++;
  if (state.calendarMonth > 12) { state.calendarMonth = 1; state.calendarYear++; }
  if (state.calendarScheduleId) renderCalendar();
  else updateCalendarMonthLabel();
});

function updateCalendarMonthLabel() {
  const d = new Date(state.calendarYear, state.calendarMonth - 1, 1);
  $('#cal-month-label').textContent = d.toLocaleString('en-US', { month: 'long', year: 'numeric' }).toUpperCase();
}

async function renderCalendar() {
  if (!state.calendarScheduleId) return;
  updateCalendarMonthLabel();

  try {
    const data = await api(`/dca/schedules/${state.calendarScheduleId}/calendar?year=${state.calendarYear}&month=${state.calendarMonth}`);
    const completions = data.completions || {};
    const stats = data.stats || {};

    const year = state.calendarYear;
    const month = state.calendarMonth;
    const firstDay = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();

    const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

    let html = `<div class="calendar-grid">`;
    // Day headers
    DAYS.forEach(d => { html += `<div class="cal-day-header">${d}</div>`; });

    // Empty cells before first day
    for (let i = 0; i < firstDay; i++) {
      html += `<div class="cal-day other-month"></div>`;
    }

    // Days
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
      const status = completions[dateStr];
      const icons = { completed: '✅', missed: '❌', scheduled: '📅', due_today: '⚠️' };

      html += `
        <div class="cal-day ${status ? 'status-' + status : ''}">
          <span class="cal-day-num">${day}</span>
          ${status ? `<span class="cal-day-icon">${icons[status] || ''}</span>` : ''}
        </div>
      `;
    }

    html += `</div>`;
    $('#calendar-wrap').innerHTML = html;

    // Stats
    $('#calendar-stats').style.display = 'grid';
    $('#cal-expected').textContent = stats.expected || 0;
    $('#cal-completed').textContent = stats.completed || 0;
    $('#cal-missed').textContent = stats.missed || 0;
    const adh = stats.adherence || 0;
    const el = $('#cal-adherence');
    el.textContent = adh + '%';
    el.className = adh >= 90 ? 'green' : adh >= 70 ? 'yellow' : 'red';

  } catch (err) {
    $('#calendar-wrap').innerHTML = `<div class="empty-state">Failed to load calendar: ${err.message}</div>`;
  }
}

/* ─── Missed Purchases ──────────────────────────────────────── */
async function loadMissedPurchases() {
  try {
    const q = state.currentPortfolioId ? `?portfolio_id=${state.currentPortfolioId}` : '';
    const missed = await api(`/dca/missed${q}`);
    const wrap = $('#missed-list');

    if (!missed.length) {
      wrap.innerHTML = '<div class="empty-state">No missed purchases 🎉</div>';
      return;
    }

    wrap.innerHTML = missed.map(m => `
      <div class="missed-item">
        <div>
          <span class="missed-coin">${m.coin}</span>
          <span class="missed-date" style="margin-left:12px;">${m.scheduled_date}</span>
        </div>
        <span class="missed-overdue">${m.days_overdue}d overdue</span>
        <span class="missed-amount">${fmtUSD(m.amount)}</span>
        <div class="missed-actions">
          <button class="btn-complete btn-small"
            onclick="addMissedPurchase(${m.schedule_id}, '${m.coin}', ${m.amount}, '${m.scheduled_date}', ${m.portfolio_id})">
            ADD NOW
          </button>
          <button class="btn-secondary btn-small">SKIP</button>
        </div>
      </div>
    `).join('');

  } catch (err) {
    console.error('Missed purchases error:', err);
  }
}

window.addMissedPurchase = async function(schedId, coin, amount, date, portfolioId) {
  let price = 0;
  try {
    const priceData = await api(`/prices/${coin}`);
    price = priceData.price || 0;
  } catch (e) { price = 0; }

  const coinAmount = price > 0 ? amount / price : 0;

  try {
    await api('/transactions', {
      method: 'POST',
      body: JSON.stringify({
        portfolio_id: portfolioId,
        coin,
        amount: parseFloat(coinAmount.toFixed(8)),
        price_at_purchase: price,
        total_cost: amount,
        date,
        notes: 'Backdated DCA purchase',
        dca_schedule_id: schedId,
      }),
    });
    toast(`Backdated purchase recorded: ${fmtUSD(amount)} ${coin}`, 'success');
    loadSchedules();
    loadDashboard();
  } catch (err) {
    toast(err.message, 'error');
  }
};

/* ═══════════════════════════════════════════════════════════
   INIT
   ═══════════════════════════════════════════════════════════ */
function init() {
  // Set default dates
  const today = new Date().toISOString().split('T')[0];
  $('#txn-date').value = today;
  $('#sched-start-date').value = today;

  // Init calendar month label
  updateCalendarMonthLabel();

  // Load portfolios and dashboard
  loadPortfolios();
}

init();
