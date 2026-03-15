# 🌈 Crypto DCA Portfolio Tracker

A professional cryptocurrency Dollar Cost Averaging (DCA) portfolio tracking application with a cyberpunk UI, live price feeds, multi-portfolio management, and adherence tracking.

## Features

- **Multi-Portfolio System** - Create unlimited portfolios with color tags
- **Dashboard** - Real-time portfolio stats, growth chart, holdings table, coin allocation donut chart
- **Transactions** - Full CRUD, CSV export, search & filter
- **DCA Schedules** - Create, pause, resume, delete; adherence calendar; missed purchase tracking
- **Live Prices** - CoinMarketCap (primary) + CoinGecko (fallback), updates every 60 seconds
- **Cyberpunk UI** - Neon glow effects, Orbitron font, dark theme

## Tech Stack

- **Backend**: Python 3.9+, Flask 2.3, SQLAlchemy 2.0, SQLite
- **Frontend**: Vanilla JS (ES6+), Chart.js 4, CSS3
- **APIs**: CoinMarketCap (primary), CoinGecko (fallback)

## Quick Start

```bash
# 1. Navigate to project directory
cd crypto-dca-tracker

# 2. Create virtual environment
python3 -m venv venv
source venv/bin/activate   # Linux/Mac
# venv\Scripts\activate    # Windows

# 3. Install dependencies
pip install -r requirements.txt

# 4. Set up environment (already configured with demo API key)
# Edit .env to add your own CoinMarketCap API key

# 5. Run the app
python run.py
```

Open your browser at **http://localhost:5003**

## Project Structure

```
crypto-dca-tracker/
├── app/
│   ├── __init__.py          # App factory, DB init, sample data seeding
│   ├── models.py            # SQLAlchemy models
│   ├── routes/
│   │   ├── main.py          # Serves index.html
│   │   └── api.py           # All REST API endpoints
│   ├── templates/
│   │   └── index.html       # Single-page application
│   └── static/
│       ├── js/app.js        # All frontend logic
│       └── css/style.css    # Cyberpunk theme styles
├── data/
│   └── portfolio.db         # SQLite database (auto-created)
├── .env                     # Environment variables
├── run.py                   # Entry point
└── requirements.txt
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/portfolios` | List/Create portfolios |
| GET/PUT/DELETE | `/api/portfolios/<id>` | Get/Update/Delete portfolio |
| GET | `/api/portfolios/<id>/stats` | Portfolio statistics |
| GET | `/api/portfolios/<id>/value-history` | Growth chart data |
| GET | `/api/portfolios/<id>/coin-allocation` | Donut chart data |
| GET/POST | `/api/transactions` | List/Create transactions |
| GET/PUT/DELETE | `/api/transactions/<id>` | Get/Update/Delete transaction |
| GET | `/api/transactions/export` | Export CSV |
| GET/POST | `/api/dca/schedules` | List/Create DCA schedules |
| GET/PUT/DELETE | `/api/dca/schedules/<id>` | Get/Update/Delete schedule |
| GET | `/api/dca/schedules/<id>/calendar` | Adherence calendar |
| GET | `/api/dca/this-week` | This week's purchases |
| GET | `/api/dca/missed` | Missed purchases |
| POST | `/api/dca/auto-link-transactions` | Auto-link transactions to schedules |
| GET | `/api/prices/current` | Current prices for held coins |

## Environment Variables

```
COINMARKETCAP_API_KEY=your_api_key_here
FLASK_ENV=development
SECRET_KEY=your-secret-key
```

## Sample Data

The app seeds a sample portfolio on first run:
- **BTC**: 0.01 @ $45,000 (Jan 15) + 0.01 @ $47,000 (Feb 1)
- **XRP**: 1000 @ $2.50 (Jan 20) + 1000 @ $2.60 (Feb 5)
- **FLR**: 10,000 @ $0.025 (Jan 25)

DCA Schedules: BTC $100/week, XRP $50/week, FLR $20/month (all from Jan 1, 2026)

## License

MIT
