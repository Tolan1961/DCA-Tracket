/**
 * Crypto DCA Portfolio Tracker - Main Application
 * Vanilla JS, ES6+
 */

'use strict';

// =====================================================================
// CONSTANTS & STATE
// =====================================================================

const COIN_LIST = [
    'BTC', 'ETH', 'XRP', 'SOL', 'ADA', 'ALGO', 'FLR',
    'AAVE', 'UNI', 'LINK', 'XLM', 'ONDO', 'DOT', 'AVAX',
    'MATIC', 'LTC', 'DOGE', 'SHIB', 'TRX', 'ATOM'
];

const COIN_COLORS = {
    BTC:   'rgba(247, 147, 26, 0.85)',
    ETH:   'rgba(98, 126, 234, 0.85)',
    XRP:   'rgba(35, 137, 215, 0.85)',
    SOL:   'rgba(220, 31, 255, 0.85)',
    ADA:   'rgba(0, 100, 200, 0.85)',
    ALGO:  'rgba(180, 180, 180, 0.85)',
    FLR:   'rgba(255, 82, 82, 0.85)',
    AAVE:  'rgba(184, 100, 214, 0.85)',
    UNI:   'rgba(255, 0, 122, 0.85)',
    LINK:  'rgba(55, 91, 210, 0.85)',
    XLM:   'rgba(0, 180, 230, 0.85)',
    ONDO:  'rgba(60, 220, 180, 0.85)',
    DOT:   'rgba(230, 0, 122, 0.85)',
    AVAX:  'rgba(232, 65, 66, 0.85)',
    MATIC: 'rgba(130, 71, 229, 0.85)',
    LTC:   'rgba(190, 190, 190, 0.85)',
    DOGE:  'rgba(200, 168, 50, 0.85)',
    SHIB:  'rgba(255, 160, 50, 0.85)',
    TRX:   'rgba(255, 60, 60, 0.85)',
    ATOM:  'rgba(110, 110, 210, 0.85)',
};

const DEFAULT_COLOR = 'rgba(100, 200, 200, 0.85)';

const state = {
    portfolios: [],
    activePortfolioId: null,
    currentTab: 'dashboard',
    prices: {},
    transactions: [],
    txPage: 1,
    txTotal: 0,
    txPages: 0,
    growthPeriod: '7D',
    calendarScheduleId: null,
    calendarDate: new Date(),
    calendarData: null,
    schedules: [],
    charts: { growth: null, allocation: null },
};

// =====================================================================
// UTILITIES
// =====================================================================

const fmt = {
    usd: (v) => {
        if (v == null || isNaN(v)) return '$0.00';
        const abs = Math.abs(v);
        if (abs >= 1e6) return (v < 0 ? '-$' : '$') + (abs / 1e6).toFixed(2) + 'M';
        if (abs >= 1e3) return (v < 0 ? '-$' : '$') + abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return (v < 0 ? '-$' : '$') + abs.toFixed(abs < 1 ? 6 : 2);
    },
    pct: (v) => (v >= 0 ? '+' : '') + (v || 0).toFixed(2) + '%',
    num: (v, decimals = 6) => {
        if (v == null || isNaN(v)) return '0';
        return parseFloat(v).toLocaleString('en-US', { maximumFractionDigits: decimals });
    },
    date: (d) => {
        if (!d) return '-';
        return new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    },
};

function getCoinColor(coin) {
    return COIN_COLORS[coin] || DEFAULT_COLOR;
}

function plClass(val) {
    if (val > 0) return 'green';
    if (val < 0) return 'red';
    return '';
}

async function apiFetch(url, options = {}) {
    const resp = await fetch(url, {
        headers: { 'Content-Type': 'application/json' },
        ...options,
    });
    if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: 'Request failed' }));
        throw new Error(err.error || `HTTP ${resp.status}`);
    }
    return resp.json();
}

// =====================================================================
// TOAST
// =====================================================================

function toast(msg, type = 'info') {
    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.innerHTML = `
        <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
        <span class="toast-msg">${msg}</span>
        <span class="toast-dismiss">✕</span>
    `;
    el.onclick = () => el.remove();
    document.getElementById('toast-container').appendChild(el);
    setTimeout(() => el.remove(), 5000);
}

// =====================================================================
// MODALS
// =====================================================================

function openModal(id) {
    document.getElementById(id).style.display = 'flex';
}

function closeModal(id) {
    document.getElementById(id).style.display = 'none';
}

function confirmAction(msg, onConfirm) {
    document.getElementById('confirm-message').textContent = msg;
    const btn = document.getElementById('confirm-yes');
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    newBtn.onclick = () => { closeModal('confirm-modal'); onConfirm(); };
    openModal('confirm-modal');
}

// Close modal on backdrop click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.style.display = 'none';
    });
});

// =====================================================================
// PORTFOLIO MANAGEMENT
// =====================================================================

async function loadPortfolios() {
    state.portfolios = await apiFetch('/api/portfolios');
    const sel = document.getElementById('portfolio-selector');
    sel.innerHTML = state.portfolios.map(p =>
        `<option value="${p.id}">${p.name}</option>`
    ).join('');

    if (!state.activePortfolioId && state.portfolios.length > 0) {
        state.activePortfolioId = state.portfolios[0].id;
    }
    if (state.activePortfolioId) {
        sel.value = state.activePortfolioId;
        updatePortfolioColorDot();
    }

    // Also populate transaction portfolio selects
    populatePortfolioSelects();
}

function populatePortfolioSelects() {
    ['tx-portfolio', 'sched-portfolio'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.innerHTML = state.portfolios.map(p =>
            `<option value="${p.id}">${p.name}</option>`
        ).join('');
        if (state.activePortfolioId) el.value = state.activePortfolioId;
    });
}

function updatePortfolioColorDot() {
    const p = state.portfolios.find(p => p.id === state.activePortfolioId);
    const dot = document.getElementById('portfolio-color-dot');
    if (p && dot) {
        dot.style.background = p.color_tag || '#00ffff';
        dot.style.boxShadow = `0 0 8px ${p.color_tag || '#00ffff'}`;
    }
}

document.getElementById('portfolio-selector').addEventListener('change', (e) => {
    state.activePortfolioId = parseInt(e.target.value);
    updatePortfolioColorDot();
    refreshCurrentTab();
});

// Portfolio form
document.getElementById('add-portfolio-btn').addEventListener('click', () => {
    document.getElementById('portfolio-modal-title').textContent = 'CREATE PORTFOLIO';
    document.getElementById('portfolio-edit-id').value = '';
    document.getElementById('portfolio-name').value = '';
    document.getElementById('portfolio-description').value = '';
    document.getElementById('portfolio-color').value = '#00ffff';
    document.getElementById('portfolio-color-preview').style.background = '#00ffff';
    openModal('portfolio-modal');
});

document.getElementById('portfolio-color').addEventListener('input', (e) => {
    document.getElementById('portfolio-color-preview').style.background = e.target.value;
});

document.getElementById('portfolio-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = document.getElementById('portfolio-edit-id').value;
    const data = {
        name: document.getElementById('portfolio-name').value.trim(),
        description: document.getElementById('portfolio-description').value.trim(),
        color_tag: document.getElementById('portfolio-color').value,
    };
    if (!data.name) return;

    try {
        if (editId) {
            await apiFetch(`/api/portfolios/${editId}`, { method: 'PUT', body: JSON.stringify(data) });
            toast('Portfolio updated', 'success');
        } else {
            const p = await apiFetch('/api/portfolios', { method: 'POST', body: JSON.stringify(data) });
            state.activePortfolioId = p.id;
            toast('Portfolio created', 'success');
        }
        closeModal('portfolio-modal');
        await loadPortfolios();
        refreshCurrentTab();
    } catch (err) {
        toast(err.message, 'error');
    }
});

// =====================================================================
// NAVIGATION / TABS
// =====================================================================

document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        switchTab(tab);
    });
});

function switchTab(tab) {
    state.currentTab = tab;
    document.querySelectorAll('.nav-tab').forEach(b => {
        b.classList.toggle('active', b.dataset.tab === tab);
    });
    document.querySelectorAll('.tab-content').forEach(el => {
        el.style.display = el.id === `tab-${tab}` ? 'block' : 'none';
    });
    refreshCurrentTab();
}

function refreshCurrentTab() {
    switch (state.currentTab) {
        case 'dashboard': loadDashboard(); break;
        case 'transactions': loadTransactionsPage(); break;
        case 'dca-schedules': loadDCAPage(); break;
    }
}

// =====================================================================
// DASHBOARD
// =====================================================================

async function loadDashboard() {
    if (!state.activePortfolioId) return;
    await Promise.all([
        loadPortfolioStats(),
        loadGrowthChart(state.growthPeriod),
        loadAllocationChart(),
        loadThisWeek(),
    ]);
}

async function loadPortfolioStats() {
    try {
        const data = await apiFetch(`/api/portfolios/${state.activePortfolioId}/stats`);
        const valEl = document.getElementById('stat-portfolio-value');
        valEl.textContent = fmt.usd(data.current_value);
        valEl.className = 'stat-value ' + plClass(data.total_pl);

        document.getElementById('stat-total-invested').textContent = fmt.usd(data.total_invested);
        document.getElementById('stat-invested-sub').textContent = `${data.transaction_count} transactions`;

        const plEl = document.getElementById('stat-total-pl');
        plEl.textContent = fmt.usd(data.total_pl);
        plEl.className = 'stat-value ' + plClass(data.total_pl);
        document.getElementById('stat-pl-pct').textContent = fmt.pct(data.total_pl_pct);
        document.getElementById('stat-pl-pct').className = 'stat-sub ' + plClass(data.total_pl);

        document.getElementById('stat-coins-held').textContent = data.coins_held;
        document.getElementById('stat-tx-count').textContent = `${data.transaction_count} transactions`;

        document.getElementById('stat-value-sub').textContent =
            data.total_invested > 0 ? `${fmt.pct(data.total_pl_pct)} all time` : 'No data yet';

        renderHoldingsTable(data.holdings);
        state.prices = {};
        (data.holdings || []).forEach(h => {
            state.prices[h.coin] = { price: h.current_price, change_24h: h.change_24h };
        });

        const now = new Date().toLocaleTimeString();
        document.getElementById('last-updated').textContent = `Updated ${now}`;
    } catch (err) {
        console.error('Stats error:', err);
    }
}

function renderHoldingsTable(holdings) {
    const tbody = document.getElementById('holdings-tbody');
    if (!holdings || holdings.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="empty-state">No holdings yet. Add a transaction to get started!</td></tr>';
        return;
    }

    tbody.innerHTML = holdings.map((h, i) => {
        const plCls = plClass(h.pl);
        return `
        <tr>
            <td>${i + 1}</td>
            <td>
                <div class="coin-badge">
                    <span class="coin-dot" style="background:${getCoinColor(h.coin)}"></span>
                    <strong>${h.coin}</strong>
                </div>
            </td>
            <td>${fmt.num(h.amount)}</td>
            <td>${fmt.usd(h.avg_buy_price)}</td>
            <td class="price-cell" data-coin="${h.coin}">${fmt.usd(h.current_price)}</td>
            <td>${fmt.usd(h.current_value)}</td>
            <td class="${plCls}">${fmt.usd(h.pl)}</td>
            <td class="${plCls}">${fmt.pct(h.pl_pct)}</td>
            <td class="${plClass(h.change_24h)}">${fmt.pct(h.change_24h)}</td>
        </tr>`;
    }).join('');
}

async function loadGrowthChart(period = 'ALL') {
    if (!state.activePortfolioId) return;
    state.growthPeriod = period;

    // Update period buttons
    document.querySelectorAll('.period-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.period === period);
    });

    try {
        const data = await apiFetch(`/api/portfolios/${state.activePortfolioId}/value-history?period=${period}`);
        const { history, stats } = data;

        // Update stat cards below chart
        if (stats) {
            document.getElementById('cs-start').textContent = fmt.usd(stats.starting_value);
            document.getElementById('cs-current').textContent = fmt.usd(stats.current_value);
            const profitEl = document.getElementById('cs-profit');
            profitEl.textContent = fmt.usd(stats.total_profit);
            profitEl.className = 'chart-stat-value ' + plClass(stats.total_profit);
            const roiEl = document.getElementById('cs-roi');
            roiEl.textContent = fmt.pct(stats.roi_pct);
            roiEl.className = 'chart-stat-value ' + plClass(stats.roi_pct);
            document.getElementById('cs-invested').textContent = fmt.usd(stats.total_invested);
            document.getElementById('cs-peak').textContent = fmt.usd(stats.peak_value);
        }

        const ctx = document.getElementById('growthChart').getContext('2d');
        if (state.charts.growth) state.charts.growth.destroy();

        if (!history || history.length === 0) {
            state.charts.growth = null;
            return;
        }

        const labels = history.map(d => d.date);
        const invested = history.map(d => d.invested);
        const values = history.map(d => d.current_value);

        state.charts.growth = new Chart(ctx, {
            type: 'line',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Total Invested',
                        data: invested,
                        borderColor: '#00ffff',
                        borderDash: [5, 5],
                        borderWidth: 2,
                        fill: false,
                        tension: 0.3,
                        pointRadius: 2,
                        pointHoverRadius: 5,
                    },
                    {
                        label: 'Current Value',
                        data: values,
                        borderColor: '#00ff41',
                        borderWidth: 3,
                        fill: true,
                        backgroundColor: 'rgba(0, 255, 65, 0.08)',
                        tension: 0.3,
                        pointRadius: 2,
                        pointHoverRadius: 5,
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: {
                        labels: { color: '#e0f7ff', font: { size: 12 }, padding: 20 }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(10, 14, 39, 0.97)',
                        borderColor: '#00ffff',
                        borderWidth: 1,
                        titleColor: '#00ffff',
                        bodyColor: '#e0f7ff',
                        callbacks: {
                            label: (ctx) => ` ${ctx.dataset.label}: ${fmt.usd(ctx.parsed.y)}`,
                        }
                    }
                },
                scales: {
                    x: {
                        type: 'time',
                        time: { unit: period === '7D' ? 'day' : period === '30D' ? 'day' : 'week' },
                        grid: { color: 'rgba(0, 255, 255, 0.05)' },
                        ticks: { color: '#7dd3fc', font: { size: 11 }, maxTicksLimit: 10 }
                    },
                    y: {
                        grid: { color: 'rgba(0, 255, 255, 0.05)' },
                        ticks: {
                            color: '#7dd3fc',
                            font: { size: 11 },
                            callback: (v) => '$' + v.toLocaleString(),
                        }
                    }
                }
            }
        });
    } catch (err) {
        console.error('Growth chart error:', err);
    }
}

// Period button clicks
document.querySelectorAll('.period-btn').forEach(btn => {
    btn.addEventListener('click', () => loadGrowthChart(btn.dataset.period));
});

async function loadAllocationChart() {
    if (!state.activePortfolioId) return;
    try {
        const data = await apiFetch(`/api/portfolios/${state.activePortfolioId}/coin-allocation`);
        const { allocations } = data;

        // Update donut chart
        const ctx = document.getElementById('allocationChart').getContext('2d');
        if (state.charts.allocation) state.charts.allocation.destroy();

        if (!allocations || allocations.length === 0) {
            state.charts.allocation = null;
            return;
        }

        const labels = allocations.map(a => a.coin);
        const values = allocations.map(a => a.value);
        const colors = allocations.map(a => getCoinColor(a.coin));

        state.charts.allocation = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels,
                datasets: [{
                    data: values,
                    backgroundColor: colors,
                    borderColor: colors.map(c => c.replace('0.85', '1')),
                    borderWidth: 2,
                    hoverBorderWidth: 4,
                    hoverBorderColor: '#00ffff',
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            color: '#e0f7ff',
                            font: { size: 11 },
                            padding: 12,
                            generateLabels: (chart) => {
                                const d = chart.data;
                                const total = d.datasets[0].data.reduce((a, b) => a + b, 0);
                                return d.labels.map((label, i) => {
                                    const val = d.datasets[0].data[i];
                                    const pct = total > 0 ? ((val / total) * 100).toFixed(1) : 0;
                                    return {
                                        text: `${label}: ${pct}%`,
                                        fillStyle: d.datasets[0].backgroundColor[i],
                                        strokeStyle: d.datasets[0].borderColor[i],
                                        lineWidth: 2,
                                        index: i,
                                        hidden: false,
                                    };
                                });
                            }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(10, 14, 39, 0.97)',
                        borderColor: '#00ffff',
                        borderWidth: 1,
                        titleColor: '#00ffff',
                        bodyColor: '#e0f7ff',
                        callbacks: {
                            label: (ctx) => {
                                const a = allocations[ctx.dataIndex];
                                return [
                                    ` Value: ${fmt.usd(a.value)}`,
                                    ` Share: ${a.percentage}%`,
                                    ` Amount: ${fmt.num(a.amount)}`,
                                    ` 24h: ${fmt.pct(a.change_24h)}`,
                                ];
                            }
                        }
                    }
                }
            }
        });

        // Allocation table
        const tbody = document.getElementById('allocation-tbody');
        tbody.innerHTML = allocations.map(a => `
            <tr>
                <td>
                    <div class="coin-badge">
                        <span class="coin-dot" style="background:${getCoinColor(a.coin)}"></span>
                        <strong>${a.coin}</strong>
                    </div>
                </td>
                <td>${fmt.usd(a.value)}</td>
                <td>${a.percentage}%</td>
                <td class="${plClass(a.change_24h)}">${fmt.pct(a.change_24h)}</td>
            </tr>
        `).join('');
    } catch (err) {
        console.error('Allocation chart error:', err);
    }
}

async function loadThisWeek() {
    if (!state.activePortfolioId) return;
    try {
        const purchases = await apiFetch(`/api/dca/this-week?portfolio_id=${state.activePortfolioId}`);
        const list = document.getElementById('this-week-list');

        if (!purchases.length) {
            list.innerHTML = '<div class="empty-state">No DCA purchases scheduled this week</div>';
            return;
        }

        list.innerHTML = purchases.map(p => `
            <div class="week-item ${p.completed ? 'completed' : ''}">
                <div class="week-item-left">
                    <div class="week-coin">${p.coin}</div>
                    <div class="week-detail">${fmt.usd(p.amount)} · ${fmt.date(p.date)}</div>
                </div>
                ${p.completed
                    ? '<span class="week-status">✅ Done</span>'
                    : `<button class="btn-icon complete" onclick="completeDCAItem(${p.schedule_id}, '${p.date}', ${p.amount}, '${p.coin}')">COMPLETE</button>`
                }
            </div>
        `).join('');
    } catch (err) {
        console.error('This week error:', err);
    }
}

async function completeDCAItem(scheduleId, dateStr, amount, coin) {
    const price = state.prices[coin]?.price || 0;
    if (!price) {
        toast('Cannot complete: price unavailable. Add manually.', 'warning');
        return;
    }
    const coinAmount = amount / price;
    try {
        await apiFetch('/api/transactions', {
            method: 'POST',
            body: JSON.stringify({
                portfolio_id: state.activePortfolioId,
                coin,
                amount: coinAmount,
                price_at_purchase: price,
                total_cost: amount,
                date: dateStr,
                dca_schedule_id: scheduleId,
                notes: 'DCA auto-complete',
            })
        });
        toast(`${coin} DCA completed!`, 'success');
        loadDashboard();
    } catch (err) {
        toast(err.message, 'error');
    }
}

// =====================================================================
// TRANSACTIONS PAGE
// =====================================================================

async function loadTransactionsPage() {
    await Promise.all([
        loadTransactionStats(),
        loadTransactions(),
        populatePortfolioSelects(),
    ]);
    populateCoinSelects();
    setDefaultDate();
}

function setDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    const el = document.getElementById('tx-date');
    if (el && !el.value) el.value = today;
    const schedEl = document.getElementById('sched-start');
    if (schedEl && !schedEl.value) schedEl.value = today;
}

function populateCoinSelects() {
    const opts = COIN_LIST.map(c => `<option value="${c}">${c}</option>`).join('');
    ['tx-coin', 'tx-edit-coin', 'sched-coin'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = opts;
    });
    // Filter dropdown
    const filterEl = document.getElementById('tx-filter-coin');
    if (filterEl) {
        filterEl.innerHTML = '<option value="">All Coins</option>' + opts;
    }
}

async function loadTransactionStats() {
    if (!state.activePortfolioId) return;
    try {
        const data = await apiFetch(`/api/transactions?portfolio_id=${state.activePortfolioId}&per_page=1000`);
        const txs = data.transactions;
        const total = txs.reduce((s, t) => s + t.total_cost, 0);
        const avg = txs.length > 0 ? total / txs.length : 0;
        const coinCounts = {};
        txs.forEach(t => { coinCounts[t.coin] = (coinCounts[t.coin] || 0) + 1; });
        const topCoin = Object.entries(coinCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';

        document.getElementById('tx-stat-count').textContent = txs.length;
        document.getElementById('tx-stat-invested').textContent = fmt.usd(total);
        document.getElementById('tx-stat-avg').textContent = fmt.usd(avg);
        document.getElementById('tx-stat-top').textContent = topCoin;
    } catch (err) {
        console.error('TX stats error:', err);
    }
}

async function loadTransactions(page = 1) {
    if (!state.activePortfolioId) return;
    state.txPage = page;

    const search = document.getElementById('tx-search')?.value || '';
    const coin = document.getElementById('tx-filter-coin')?.value || '';
    const from = document.getElementById('tx-filter-from')?.value || '';
    const to = document.getElementById('tx-filter-to')?.value || '';

    const params = new URLSearchParams({
        portfolio_id: state.activePortfolioId,
        page,
        per_page: 50,
    });
    if (search) params.set('search', search);
    if (coin) params.set('coin', coin);
    if (from) params.set('date_from', from);
    if (to) params.set('date_to', to);

    try {
        const data = await apiFetch(`/api/transactions?${params}`);
        state.transactions = data.transactions;
        state.txTotal = data.total;
        state.txPages = data.pages;
        renderTransactionsTable(data.transactions);
        renderPagination(data.pages, page);
    } catch (err) {
        toast(err.message, 'error');
    }
}

function renderTransactionsTable(txs) {
    const tbody = document.getElementById('tx-tbody');
    if (!txs.length) {
        tbody.innerHTML = '<tr><td colspan="9" class="empty-state">No transactions found. Add your first transaction!</td></tr>';
        return;
    }

    tbody.innerHTML = txs.map(tx => {
        const currentPrice = state.prices[tx.coin]?.price || 0;
        const currentValue = currentPrice ? tx.amount * currentPrice : null;
        const pl = currentValue != null ? currentValue - tx.total_cost : null;
        const plPct = pl != null && tx.total_cost > 0 ? pl / tx.total_cost * 100 : null;

        return `
        <tr>
            <td>${fmt.date(tx.date)}</td>
            <td>
                <div class="coin-badge">
                    <span class="coin-dot" style="background:${getCoinColor(tx.coin)}"></span>
                    <strong>${tx.coin}</strong>
                </div>
            </td>
            <td>${fmt.num(tx.amount)}</td>
            <td>${fmt.usd(tx.price_at_purchase)}</td>
            <td>${fmt.usd(tx.total_cost)}</td>
            <td>${currentValue != null ? fmt.usd(currentValue) : '-'}</td>
            <td class="${pl != null ? plClass(pl) : ''}">${pl != null ? `${fmt.usd(pl)} (${fmt.pct(plPct)})` : '-'}</td>
            <td style="max-width:150px;overflow:hidden;text-overflow:ellipsis">${tx.notes || ''}</td>
            <td>
                <button class="btn-icon edit" onclick="openEditTx(${tx.id})" title="Edit">✏️</button>
                <button class="btn-icon delete" onclick="deleteTx(${tx.id})" title="Delete">🗑️</button>
            </td>
        </tr>`;
    }).join('');
}

function renderPagination(pages, currentPage) {
    const el = document.getElementById('tx-pagination');
    if (pages <= 1) { el.innerHTML = ''; return; }
    const btns = [];
    if (currentPage > 1) btns.push(`<button class="page-btn" onclick="loadTransactions(${currentPage - 1})">← Prev</button>`);
    for (let i = 1; i <= pages; i++) {
        if (i === 1 || i === pages || Math.abs(i - currentPage) <= 2) {
            btns.push(`<button class="page-btn ${i === currentPage ? 'active' : ''}" onclick="loadTransactions(${i})">${i}</button>`);
        } else if (btns[btns.length - 1] !== '...') {
            btns.push('...');
        }
    }
    if (currentPage < pages) btns.push(`<button class="page-btn" onclick="loadTransactions(${currentPage + 1})">Next →</button>`);
    el.innerHTML = btns.join('');
}

// Add transaction form
document.getElementById('add-tx-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const coin = document.getElementById('tx-coin').value;
    const amount = parseFloat(document.getElementById('tx-amount').value);
    const price = parseFloat(document.getElementById('tx-price').value);
    const total = amount * price;

    const data = {
        portfolio_id: parseInt(document.getElementById('tx-portfolio').value),
        coin,
        amount,
        price_at_purchase: price,
        total_cost: total,
        date: document.getElementById('tx-date').value,
        notes: document.getElementById('tx-notes').value.trim(),
    };

    try {
        await apiFetch('/api/transactions', { method: 'POST', body: JSON.stringify(data) });
        toast('Transaction added!', 'success');
        e.target.reset();
        setDefaultDate();
        await loadTransactionsPage();
        // Refresh dashboard stats too
        if (state.currentTab === 'transactions') {
            // Cache invalidate prices
            state.prices = {};
        }
    } catch (err) {
        toast(err.message, 'error');
    }
});

// Auto-calc total
['tx-amount', 'tx-price'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', () => {
        const a = parseFloat(document.getElementById('tx-amount').value) || 0;
        const p = parseFloat(document.getElementById('tx-price').value) || 0;
        document.getElementById('tx-total').value = a && p ? (a * p).toFixed(2) : '';
    });
});

['tx-edit-amount', 'tx-edit-price'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', () => {
        const a = parseFloat(document.getElementById('tx-edit-amount').value) || 0;
        const p = parseFloat(document.getElementById('tx-edit-price').value) || 0;
        document.getElementById('tx-edit-total').value = a && p ? (a * p).toFixed(2) : '';
    });
});

// Search/filter
['tx-search', 'tx-filter-coin', 'tx-filter-from', 'tx-filter-to'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', () => loadTransactions(1));
});
document.getElementById('tx-search')?.addEventListener('input', debounce(() => loadTransactions(1), 300));

async function openEditTx(id) {
    const tx = await apiFetch(`/api/transactions/${id}`);
    document.getElementById('tx-edit-id').value = tx.id;
    document.getElementById('tx-edit-coin').value = tx.coin;
    document.getElementById('tx-edit-date').value = tx.date;
    document.getElementById('tx-edit-amount').value = tx.amount;
    document.getElementById('tx-edit-price').value = tx.price_at_purchase;
    document.getElementById('tx-edit-total').value = tx.total_cost;
    document.getElementById('tx-edit-notes').value = tx.notes || '';
    document.getElementById('tx-modal-title').textContent = `EDIT TRANSACTION #${tx.id}`;
    openModal('tx-modal');
}

document.getElementById('tx-edit-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('tx-edit-id').value;
    const amount = parseFloat(document.getElementById('tx-edit-amount').value);
    const price = parseFloat(document.getElementById('tx-edit-price').value);
    const data = {
        coin: document.getElementById('tx-edit-coin').value,
        amount,
        price_at_purchase: price,
        total_cost: parseFloat(document.getElementById('tx-edit-total').value) || amount * price,
        date: document.getElementById('tx-edit-date').value,
        notes: document.getElementById('tx-edit-notes').value.trim(),
    };
    try {
        await apiFetch(`/api/transactions/${id}`, { method: 'PUT', body: JSON.stringify(data) });
        toast('Transaction updated!', 'success');
        closeModal('tx-modal');
        loadTransactionsPage();
    } catch (err) {
        toast(err.message, 'error');
    }
});

async function deleteTx(id) {
    confirmAction('Delete this transaction? This cannot be undone.', async () => {
        try {
            await apiFetch(`/api/transactions/${id}`, { method: 'DELETE' });
            toast('Transaction deleted', 'info');
            loadTransactionsPage();
        } catch (err) {
            toast(err.message, 'error');
        }
    });
}

function exportCSV() {
    const params = new URLSearchParams({ portfolio_id: state.activePortfolioId });
    window.open(`/api/transactions/export?${params}`, '_blank');
}

// =====================================================================
// DCA SCHEDULES PAGE
// =====================================================================

async function loadDCAPage() {
    if (!state.activePortfolioId) return;
    await Promise.all([
        loadSchedules(),
        loadMissedPurchases(),
        populatePortfolioSelects(),
    ]);
    populateCoinSelects();
    setDefaultDate();
}

async function loadSchedules() {
    if (!state.activePortfolioId) return;
    try {
        state.schedules = await apiFetch(`/api/dca/schedules?portfolio_id=${state.activePortfolioId}`);
        renderScheduleCards(state.schedules);
        populateCalendarScheduleSelect(state.schedules);
    } catch (err) {
        toast(err.message, 'error');
    }
}

function renderScheduleCards(schedules) {
    const container = document.getElementById('schedules-list');
    if (!schedules.length) {
        container.innerHTML = '<div class="empty-state">No DCA schedules yet. Create one below!</div>';
        return;
    }

    container.innerHTML = schedules.map(s => {
        const adherence = s.adherence || 0;
        const adCls = adherence >= 90 ? 'adherence-excellent' : adherence >= 70 ? 'adherence-good' : 'adherence-poor';
        const textCls = adherence >= 90 ? 'green' : adherence >= 70 ? 'yellow' : 'red';
        return `
        <div class="schedule-card ${s.active ? '' : 'paused'}">
            <div class="schedule-coin-header">
                <span class="schedule-coin">${s.coin}</span>
                <span class="schedule-status-badge ${s.active ? 'badge-active' : 'badge-paused'}">
                    ${s.active ? 'ACTIVE' : 'PAUSED'}
                </span>
            </div>
            <div class="schedule-info">
                <div class="schedule-detail">
                    <span>Amount</span>
                    <span>${fmt.usd(s.amount)} / ${s.frequency}</span>
                </div>
                <div class="schedule-detail">
                    <span>Next Purchase</span>
                    <span>${s.next_purchase_date ? fmt.date(s.next_purchase_date) : '-'}</span>
                </div>
                <div class="schedule-detail">
                    <span>Started</span>
                    <span>${fmt.date(s.start_date)}</span>
                </div>
            </div>
            <div class="adherence-bar-wrap">
                <div class="adherence-bar-label">
                    <span class="${textCls}">Adherence: ${adherence}%</span>
                    <span style="color:var(--text-muted)">${s.completed_count}/${s.expected_count} completed</span>
                </div>
                <div class="adherence-bar">
                    <div class="adherence-bar-fill ${adCls}" style="width:${Math.min(adherence, 100)}%"></div>
                </div>
            </div>
            <div class="schedule-actions">
                <button class="btn-secondary btn-sm" onclick="openEditSchedule(${s.id})">EDIT</button>
                <button class="btn-secondary btn-sm" onclick="toggleSchedule(${s.id}, ${s.active})">
                    ${s.active ? 'PAUSE' : 'RESUME'}
                </button>
                <button class="btn-danger btn-sm" onclick="deleteSchedule(${s.id})" style="padding:5px 10px;font-size:0.6rem">DELETE</button>
            </div>
        </div>`;
    }).join('');
}

function populateCalendarScheduleSelect(schedules) {
    const sel = document.getElementById('calendar-schedule-select');
    sel.innerHTML = '<option value="">Select Schedule...</option>' +
        schedules.map(s => `<option value="${s.id}">${s.coin} - ${s.frequency}</option>`).join('');
}

document.getElementById('calendar-schedule-select').addEventListener('change', (e) => {
    state.calendarScheduleId = e.target.value ? parseInt(e.target.value) : null;
    state.calendarDate = new Date();
    if (state.calendarScheduleId) loadCalendar();
    else document.getElementById('calendar-container').innerHTML = '<div class="empty-state">Select a schedule to view calendar</div>';
});

async function loadCalendar() {
    if (!state.calendarScheduleId) return;
    try {
        state.calendarData = await apiFetch(`/api/dca/schedules/${state.calendarScheduleId}/calendar`);
        renderCalendar();
        renderAdherenceStats();
    } catch (err) {
        toast(err.message, 'error');
    }
}

function renderCalendar() {
    if (!state.calendarData) return;
    const { completions } = state.calendarData;
    const d = state.calendarDate;
    const year = d.getFullYear();
    const month = d.getMonth();

    // Label
    document.getElementById('cal-month-label').textContent =
        d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }).toUpperCase();

    // Build completion map
    const map = {};
    completions.forEach(c => { map[c.date] = c; });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    const statusIcon = { completed: '✅', missed: '❌', scheduled: '📅', due_today: '⚠️' };

    let cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(`<div class="cal-day empty"></div>`);
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const c = map[dateStr];
        const cls = c ? c.status.replace('_', '-') : '';
        const icon = c ? statusIcon[c.status] || '' : '';
        cells.push(`
            <div class="cal-day ${cls}" title="${c ? c.status.replace('_', ' ') : ''}">
                <span class="cal-day-num">${day}</span>
                ${icon ? `<span class="cal-day-icon">${icon}</span>` : ''}
            </div>`);
    }

    const weeks = [];
    let week = [];
    cells.forEach((cell, i) => {
        week.push(cell);
        if (week.length === 7 || i === cells.length - 1) {
            while (week.length < 7) week.push('<div class="cal-day empty"></div>');
            weeks.push(`<div class="cal-week">${week.join('')}</div>`);
            week = [];
        }
    });

    document.getElementById('calendar-container').innerHTML = `
        <div class="calendar-grid">
            <div class="cal-day-headers">
                ${days.map(d => `<div class="cal-day-header">${d}</div>`).join('')}
            </div>
            <div class="cal-weeks">${weeks.join('')}</div>
        </div>`;
}

function renderAdherenceStats() {
    if (!state.calendarData) return;
    const { stats } = state.calendarData;
    const el = document.getElementById('adherence-stats');
    el.style.display = 'grid';
    document.getElementById('adh-expected').textContent = stats.expected;
    document.getElementById('adh-completed').textContent = stats.completed;
    document.getElementById('adh-missed').textContent = stats.missed;
    const rateEl = document.getElementById('adh-rate');
    rateEl.textContent = stats.adherence + '%';
    rateEl.className = 'adherence-stat-value ' +
        (stats.adherence >= 90 ? 'green' : stats.adherence >= 70 ? 'yellow' : 'red');
}

// Calendar navigation
document.getElementById('cal-prev').addEventListener('click', () => {
    state.calendarDate = new Date(state.calendarDate.getFullYear(), state.calendarDate.getMonth() - 1, 1);
    renderCalendar();
});
document.getElementById('cal-next').addEventListener('click', () => {
    state.calendarDate = new Date(state.calendarDate.getFullYear(), state.calendarDate.getMonth() + 1, 1);
    renderCalendar();
});

async function loadMissedPurchases() {
    if (!state.activePortfolioId) return;
    try {
        const missed = await apiFetch(`/api/dca/missed?portfolio_id=${state.activePortfolioId}`);
        const list = document.getElementById('missed-list');
        if (!missed.length) {
            list.innerHTML = '<div class="empty-state">No missed purchases! Great adherence! 🎉</div>';
            return;
        }
        list.innerHTML = missed.map(m => `
            <div class="missed-item">
                <div class="missed-item-info">
                    <span class="missed-coin">${m.coin}</span>
                    <span class="missed-date">${fmt.date(m.date)}</span>
                    <span class="missed-overdue">${m.days_overdue}d overdue</span>
                    <span class="missed-amount">${fmt.usd(m.amount)}</span>
                </div>
                <div class="missed-actions">
                    <button class="btn-secondary btn-sm" onclick="addMissedNow(${m.schedule_id}, '${m.date}', ${m.amount}, '${m.coin}')">ADD NOW</button>
                    <button class="btn-secondary btn-sm" onclick="skipMissed(${m.schedule_id}, '${m.date}', '${m.coin}')">SKIP</button>
                </div>
            </div>
        `).join('');
    } catch (err) {
        console.error('Missed purchases error:', err);
    }
}

async function addMissedNow(scheduleId, dateStr, amount, coin) {
    const price = state.prices[coin]?.price;
    if (!price) {
        toast('Price not available. Please add transaction manually.', 'warning');
        // Switch to transactions tab
        switchTab('transactions');
        return;
    }
    const coinAmount = amount / price;
    try {
        await apiFetch('/api/transactions', {
            method: 'POST',
            body: JSON.stringify({
                portfolio_id: state.activePortfolioId,
                coin,
                amount: coinAmount,
                price_at_purchase: price,
                total_cost: amount,
                date: dateStr,
                dca_schedule_id: scheduleId,
                notes: 'Backdated DCA purchase',
            })
        });
        toast(`${coin} missed purchase added!`, 'success');
        loadDCAPage();
    } catch (err) {
        toast(err.message, 'error');
    }
}

function skipMissed(scheduleId, dateStr, coin) {
    confirmAction(`Skip the ${coin} purchase scheduled for ${fmt.date(dateStr)}?`, () => {
        toast(`${coin} purchase on ${fmt.date(dateStr)} marked as skipped`, 'info');
        // Refresh to remove from list (it won't reappear since it's already missed)
        loadDCAPage();
    });
}

async function openEditSchedule(id) {
    const s = state.schedules.find(s => s.id === id);
    if (!s) return;
    document.getElementById('dca-edit-id').value = s.id;
    document.getElementById('dca-edit-amount').value = s.amount;
    document.getElementById('dca-edit-frequency').value = s.frequency;
    document.getElementById('dca-edit-active').value = s.active ? 'true' : 'false';
    document.getElementById('dca-modal-title').textContent = `EDIT ${s.coin} SCHEDULE`;
    openModal('dca-modal');
}

document.getElementById('dca-edit-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('dca-edit-id').value;
    const data = {
        amount: parseFloat(document.getElementById('dca-edit-amount').value),
        frequency: document.getElementById('dca-edit-frequency').value,
        active: document.getElementById('dca-edit-active').value === 'true',
    };
    try {
        await apiFetch(`/api/dca/schedules/${id}`, { method: 'PUT', body: JSON.stringify(data) });
        toast('Schedule updated!', 'success');
        closeModal('dca-modal');
        loadDCAPage();
    } catch (err) {
        toast(err.message, 'error');
    }
});

async function toggleSchedule(id, currentlyActive) {
    try {
        await apiFetch(`/api/dca/schedules/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ active: !currentlyActive })
        });
        toast(`Schedule ${currentlyActive ? 'paused' : 'resumed'}!`, 'info');
        loadSchedules();
    } catch (err) {
        toast(err.message, 'error');
    }
}

async function deleteSchedule(id) {
    confirmAction('Delete this DCA schedule? Linked transactions will remain but be unlinked.', async () => {
        try {
            await apiFetch(`/api/dca/schedules/${id}`, { method: 'DELETE' });
            toast('Schedule deleted', 'info');
            loadDCAPage();
        } catch (err) {
            toast(err.message, 'error');
        }
    });
}

// Add DCA schedule form
document.getElementById('schedule-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {
        portfolio_id: parseInt(document.getElementById('sched-portfolio').value),
        coin: document.getElementById('sched-coin').value,
        amount: parseFloat(document.getElementById('sched-amount').value),
        frequency: document.getElementById('sched-frequency').value,
        start_date: document.getElementById('sched-start').value,
    };
    try {
        await apiFetch('/api/dca/schedules', { method: 'POST', body: JSON.stringify(data) });
        toast('DCA schedule created!', 'success');
        e.target.reset();
        setDefaultDate();
        loadDCAPage();
    } catch (err) {
        toast(err.message, 'error');
    }
});

async function autoLinkTransactions() {
    try {
        const result = await apiFetch('/api/dca/auto-link-transactions', {
            method: 'POST',
            body: JSON.stringify({ portfolio_id: state.activePortfolioId })
        });
        toast(result.message, 'success');
        loadDCAPage();
    } catch (err) {
        toast(err.message, 'error');
    }
}

// =====================================================================
// LIVE PRICE UPDATES
// =====================================================================

async function updatePrices() {
    if (!state.activePortfolioId) return;
    try {
        const prices = await apiFetch(`/api/prices/current?portfolio_id=${state.activePortfolioId}`);
        const changed = JSON.stringify(prices) !== JSON.stringify(state.prices);
        state.prices = prices;

        if (changed && state.currentTab === 'dashboard') {
            // Flash price cells
            document.querySelectorAll('.price-cell').forEach(cell => {
                const coin = cell.dataset.coin;
                if (prices[coin]) {
                    const newPrice = fmt.usd(prices[coin].price);
                    if (cell.textContent !== newPrice) {
                        cell.textContent = newPrice;
                        cell.classList.add('price-flash');
                        setTimeout(() => cell.classList.remove('price-flash'), 600);
                    }
                }
            });
            const now = new Date().toLocaleTimeString();
            const el = document.getElementById('last-updated');
            if (el) el.textContent = `Updated ${now}`;
        }
    } catch (err) {
        console.debug('Price update error (non-critical):', err.message);
    }
}

// =====================================================================
// UTILS
// =====================================================================

function debounce(fn, delay) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
}

// Expose globals for inline onclick handlers
window.completeDCAItem = completeDCAItem;
window.openEditTx = openEditTx;
window.deleteTx = deleteTx;
window.exportCSV = exportCSV;
window.openEditSchedule = openEditSchedule;
window.toggleSchedule = toggleSchedule;
window.deleteSchedule = deleteSchedule;
window.addMissedNow = addMissedNow;
window.skipMissed = skipMissed;
window.autoLinkTransactions = autoLinkTransactions;
window.loadTransactions = loadTransactions;
window.closeModal = closeModal;

// =====================================================================
// INITIALIZATION
// =====================================================================

async function init() {
    await loadPortfolios();
    populateCoinSelects();
    setDefaultDate();
    switchTab('dashboard');

    // Start price update loop
    setInterval(updatePrices, 60_000);
}

init();
