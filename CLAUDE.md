# CLAUDE.md — DCA-Tracket

This file provides AI assistants with a comprehensive map of the codebase, development workflows, and conventions to follow when contributing to this project.

---

## What This App Does

**DCA-Tracket** is a frontend-only React dashboard for tracking Dollar Cost Averaging (DCA) cryptocurrency investment strategies. It visualizes portfolio accumulation, value, profit/loss, purchase history, and comparative schedule statistics across multiple coins. All data is currently generated client-side from mock data — there is no backend or database.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| UI Framework | React 19 (functional components + hooks) |
| Build Tool | Vite 7 |
| Styling | Tailwind CSS 3 (dark theme, class-based) |
| Charts | Recharts 3 |
| Icons | Lucide React |
| Date Handling | date-fns 4 |
| Linting | ESLint 9 (flat config) |
| Language | JavaScript (JSX) — no TypeScript |
| Routing | React Router DOM 7 (installed but not yet used) |

---

## Project Structure

```
DCA-Tracket/
├── src/
│   ├── components/
│   │   ├── charts/            # Recharts-based data visualizations
│   │   │   ├── AccumulationChart.jsx   # Cumulative coin quantity over time
│   │   │   ├── CostBasisChart.jsx      # Stacked area: investment by coin
│   │   │   └── ValueChart.jsx          # Portfolio USD value vs cost basis
│   │   └── dashboard/         # Dashboard UI widgets
│   │       ├── CalendarHeatmap.jsx     # GitHub-style 12-month purchase calendar
│   │       ├── CoinDetailCard.jsx      # Expandable per-coin stats card
│   │       ├── ComparisonTable.jsx     # Sortable table with CSV export
│   │       ├── OverviewCards.jsx       # 6 top-level KPI cards
│   │       └── StatsSummary.jsx        # Aggregate portfolio statistics
│   ├── data/
│   │   └── mockData.js        # All data generation and business logic
│   ├── pages/
│   │   └── DCADashboard.jsx   # Root layout; composes all sections
│   ├── utils/
│   │   └── formatters.js      # Pure formatting functions (USD, %, dates)
│   ├── App.jsx                # Minimal wrapper rendering DCADashboard
│   ├── App.css                # App-level styles
│   ├── index.css              # Global styles + Tailwind directives
│   └── main.jsx               # React DOM entry point (StrictMode)
├── public/
│   └── vite.svg
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
└── eslint.config.js
```

---

## Development Commands

```bash
npm install        # Install all dependencies
npm run dev        # Start dev server with HMR (Vite)
npm run build      # Production build to dist/
npm run preview    # Serve production build locally
npm run lint       # Run ESLint across src/
```

There is no test runner configured. Do not add test scripts unless explicitly asked.

---

## Architecture & Data Flow

### Data Layer (`src/data/mockData.js`)

This is the core of the app. It contains all business logic and data generation:

- **`SCHEDULES_WITH_PURCHASES`** — Array of 4 hardcoded DCA schedules. Each schedule has:
  ```js
  { id, coin, symbol, amountUSD, frequency, startDate, status, purchases }
  ```
  Each purchase has: `{ date (yyyy-MM-dd), quantity, price, fees, amount }`

- **`COIN_COLORS`** — Hex color map keyed by symbol (BTC, ETH, SOL, ADA, etc.)

- **`computeScheduleStats(schedule)`** — Returns 10+ metrics: `totalInvested`, `totalQuantity`, `avgPrice`, `currentValue`, `pnl`, `pnlPct`, `firstPurchase`, `lastPurchase`, `purchaseCount`, `consistency`

- **`buildTimelineData(schedules)`** — Returns an array of date-keyed objects for time-series charts. Keys follow the pattern: `{symbol}_qty`, `{symbol}_invested`, `{symbol}_value`

- **`buildCalendarData(schedules)`** — Groups purchases by date for the heatmap

- **`getNextPurchaseDate(schedule)`** — Predicts next purchase based on frequency

- **`getCurrentPrice(symbol)`** / **`getPriceOnDate(symbol, date)`** — Price lookups from generated history

### Component Layer

1. **`DCADashboard.jsx`** (page) — Computes `schedulesWithStats` via `useMemo`, then distributes to child components. Acts as the single source of truth for data.

2. **Dashboard components** receive `schedules` and/or `schedulesWithStats` as props, compute display-ready data internally with `useMemo`.

3. **Chart components** receive pre-processed array data and render Recharts visualizations.

4. **`formatters.js`** — Stateless utility functions, used anywhere a formatted string is needed.

---

## Coding Conventions

### Naming
- **Components:** PascalCase (`CoinDetailCard`, `DCADashboard`)
- **Functions/variables:** camelCase (`computeScheduleStats`, `buildTimelineData`)
- **Constants (module-level data):** UPPER_SNAKE_CASE (`SCHEDULES_WITH_PURCHASES`, `COIN_COLORS`)
- **File names:** Match component name exactly, `.jsx` extension

### Component Style
- All components are **functional** with React hooks
- Use `useMemo` for any computation that depends on props or state to avoid recalculation on every render
- No class components
- No prop-types (not configured)
- No TypeScript — stay in plain JSX

### Styling
- **Tailwind CSS utility classes** for layout, spacing, responsive design
- **Inline styles** for dynamic values (e.g., colors from `COIN_COLORS`, conditional widths)
- **Default theme is dark:** Background `#0a0e1a`, cards `#111827`, borders `#1f2937`
- Custom CSS classes in `index.css`: `.glass` (frosted glass), `.card-dark` (dark card)
- Do not introduce CSS modules or styled-components

### Charts (Recharts)
- All charts use `ResponsiveContainer` for fluid sizing
- Limit data points to ~150–200 entries using `.slice(-N)` or sampling to prevent render lag
- Toggle visibility per-coin using local `useState` (see `AccumulationChart.jsx` for pattern)
- Custom `<Tooltip>` components are defined inline for precise formatting

### Performance
- Wrap expensive derivations in `useMemo`
- Keep chart data sampled — never pass thousands of raw data points
- Chart components receive pre-processed data; do not perform heavy computation inside render

### Formatting
Always use `formatters.js` functions for display values:
- `formatUSD(n)` — `$1,234.56`
- `formatPct(n)` — `+12.34%` (with sign)
- `formatCrypto(n, symbol)` — 6 decimals for BTC/ETH, 2 for others
- `formatDate(d)` / `formatShortDate(d)` — consistent date strings

---

## Key Data Structures

```js
// DCA Schedule
{
  id: 'btc-weekly',
  coin: 'Bitcoin',
  symbol: 'BTC',
  amountUSD: 200,
  frequency: 'weekly',          // 'daily' | 'weekly' | 'biweekly' | 'monthly'
  startDate: '2024-01-01',
  status: 'active',             // 'active' | 'paused'
  purchases: [Purchase]
}

// Purchase
{
  date: '2024-06-15',           // yyyy-MM-dd
  quantity: 0.003214,
  price: 62250.00,
  fees: 1.00,
  amount: 200.00                // USD spent
}

// Stats (from computeScheduleStats)
{
  totalInvested, totalQuantity, avgPrice,
  currentValue, pnl, pnlPct,
  firstPurchase, lastPurchase,
  purchaseCount, consistency     // 0–100 score
}
```

---

## Adding a New Coin or Schedule

1. Add the coin's color to `COIN_COLORS` in `mockData.js`
2. Add price history generation in the price history section of `mockData.js`
3. Add a new schedule entry to the `SCHEDULES` array in `mockData.js`
4. `SCHEDULES_WITH_PURCHASES` will automatically include it

---

## Adding a New Dashboard Component

1. Create the file under `src/components/dashboard/` or `src/components/charts/`
2. Accept `schedules` and/or `schedulesWithStats` as props
3. Use `useMemo` for any derived data
4. Import and render it in `src/pages/DCADashboard.jsx`

---

## What Does Not Exist (Do Not Assume)

- No backend, API, or server of any kind
- No authentication or user accounts
- No environment variables (no `.env` files needed)
- No test suite (no Vitest, Jest, or test files)
- No CI/CD pipelines
- No database or localStorage persistence
- No TypeScript or prop-types
- React Router is installed but routing is not implemented

---

## ESLint Configuration

The project uses ESLint 9 flat config (`eslint.config.js`):
- `eslint:recommended` + React Hooks + React Refresh rules
- Unused variables starting with a capital letter are allowed (component name pattern)
- `dist/` directory is excluded

Run `npm run lint` before committing changes.
