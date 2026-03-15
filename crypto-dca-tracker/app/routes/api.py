"""
API Routes for Crypto DCA Portfolio Tracker
"""
import os
import requests
from datetime import datetime, date, timedelta
from flask import Blueprint, jsonify, request, current_app
from .. import db
from ..models import Portfolio, Transaction, DCASchedule

api_bp = Blueprint('api', __name__)

# ---------------------------------------------------------------------------
# Price helpers
# ---------------------------------------------------------------------------

COIN_ID_MAP = {
    'BTC': 'bitcoin', 'ETH': 'ethereum', 'XRP': 'ripple', 'SOL': 'solana',
    'ADA': 'cardano', 'ALGO': 'algorand', 'FLR': 'flare-networks',
    'AAVE': 'aave', 'UNI': 'uniswap', 'LINK': 'chainlink',
    'XLM': 'stellar', 'ONDO': 'ondo-finance', 'DOT': 'polkadot',
    'AVAX': 'avalanche-2', 'MATIC': 'matic-network', 'LTC': 'litecoin',
    'DOGE': 'dogecoin', 'SHIB': 'shiba-inu', 'TRX': 'tron',
    'ATOM': 'cosmos',
}

_price_cache = {}
_price_cache_time = None
CACHE_TTL = 60  # seconds


def fetch_prices_coinmarketcap(symbols):
    api_key = current_app.config.get('COINMARKETCAP_API_KEY', '')
    if not api_key:
        return None
    try:
        url = 'https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest'
        headers = {'X-CMC_PRO_API_KEY': api_key, 'Accept': 'application/json'}
        params = {'symbol': ','.join(symbols), 'convert': 'USD'}
        resp = requests.get(url, headers=headers, params=params, timeout=10)
        data = resp.json()
        if data.get('status', {}).get('error_code') == 0:
            prices = {}
            for sym, info in data.get('data', {}).items():
                if isinstance(info, list):
                    info = info[0]
                q = info.get('quote', {}).get('USD', {})
                prices[sym] = {
                    'price': q.get('price', 0),
                    'change_24h': q.get('percent_change_24h', 0),
                    'market_cap': q.get('market_cap', 0),
                }
            return prices
    except Exception as e:
        current_app.logger.warning(f'CMC API error: {e}')
    return None


def fetch_prices_coingecko(symbols):
    try:
        ids = [COIN_ID_MAP.get(s) for s in symbols if COIN_ID_MAP.get(s)]
        if not ids:
            return {}
        url = 'https://api.coingecko.com/api/v3/simple/price'
        params = {
            'ids': ','.join(ids),
            'vs_currencies': 'usd',
            'include_24hr_change': 'true',
            'include_market_cap': 'true',
        }
        resp = requests.get(url, params=params, timeout=10)
        data = resp.json()
        prices = {}
        id_to_sym = {v: k for k, v in COIN_ID_MAP.items()}
        for cg_id, info in data.items():
            sym = id_to_sym.get(cg_id)
            if sym:
                prices[sym] = {
                    'price': info.get('usd', 0),
                    'change_24h': info.get('usd_24h_change', 0),
                    'market_cap': info.get('usd_market_cap', 0),
                }
        return prices
    except Exception as e:
        current_app.logger.warning(f'CoinGecko API error: {e}')
    return {}


def get_prices(symbols):
    global _price_cache, _price_cache_time
    now = datetime.utcnow()
    if _price_cache_time and (now - _price_cache_time).total_seconds() < CACHE_TTL:
        # Return cached, but only for requested symbols
        result = {s: _price_cache[s] for s in symbols if s in _price_cache}
        missing = [s for s in symbols if s not in _price_cache]
        if not missing:
            return result
        symbols = missing

    prices = fetch_prices_coinmarketcap(list(symbols))
    if not prices:
        prices = fetch_prices_coingecko(list(symbols))

    _price_cache.update(prices)
    _price_cache_time = now
    return {s: _price_cache.get(s, {'price': 0, 'change_24h': 0, 'market_cap': 0}) for s in symbols}


# ---------------------------------------------------------------------------
# DCA date helpers
# ---------------------------------------------------------------------------

def calculate_next_purchase_date(start_date, frequency, from_date=None):
    today = from_date or date.today()
    if isinstance(start_date, str):
        start_date = date.fromisoformat(start_date)

    delta_map = {
        'daily': timedelta(days=1),
        'weekly': timedelta(weeks=1),
        'biweekly': timedelta(weeks=2),
        'monthly': None,
    }

    current = start_date
    while current <= today:
        if frequency == 'monthly':
            month = current.month + 1
            year = current.year + (month - 1) // 12
            month = (month - 1) % 12 + 1
            current = current.replace(year=year, month=month)
        else:
            current += delta_map[frequency]
    return current


def generate_schedule_dates(schedule, up_to=None):
    """Generate all expected purchase dates from start to up_to (default today+30)."""
    if up_to is None:
        up_to = date.today() + timedelta(days=30)

    if isinstance(schedule.start_date, str):
        start = date.fromisoformat(schedule.start_date)
    else:
        start = schedule.start_date

    delta_map = {
        'daily': timedelta(days=1),
        'weekly': timedelta(weeks=1),
        'biweekly': timedelta(weeks=2),
    }

    dates = []
    current = start
    while current <= up_to:
        dates.append(current)
        if schedule.frequency == 'monthly':
            month = current.month + 1
            year = current.year + (month - 1) // 12
            month = (month - 1) % 12 + 1
            try:
                current = current.replace(year=year, month=month)
            except ValueError:
                import calendar
                last_day = calendar.monthrange(year, month)[1]
                current = current.replace(year=year, month=month, day=min(current.day, last_day))
        else:
            current += delta_map.get(schedule.frequency, timedelta(weeks=1))
    return dates


# ---------------------------------------------------------------------------
# Portfolio endpoints
# ---------------------------------------------------------------------------

@api_bp.route('/portfolios', methods=['GET'])
def list_portfolios():
    portfolios = Portfolio.query.order_by(Portfolio.created_at).all()
    return jsonify([p.to_dict() for p in portfolios])


@api_bp.route('/portfolios', methods=['POST'])
def create_portfolio():
    data = request.json
    if not data or not data.get('name'):
        return jsonify({'error': 'Name is required'}), 400
    p = Portfolio(
        name=data['name'],
        description=data.get('description', ''),
        color_tag=data.get('color_tag', '#00ffff'),
    )
    if data.get('target_allocations'):
        p.set_target_allocations(data['target_allocations'])
    db.session.add(p)
    db.session.commit()
    return jsonify(p.to_dict()), 201


@api_bp.route('/portfolios/<int:portfolio_id>', methods=['GET'])
def get_portfolio(portfolio_id):
    p = Portfolio.query.get_or_404(portfolio_id)
    return jsonify(p.to_dict())


@api_bp.route('/portfolios/<int:portfolio_id>', methods=['PUT'])
def update_portfolio(portfolio_id):
    p = Portfolio.query.get_or_404(portfolio_id)
    data = request.json
    if 'name' in data:
        p.name = data['name']
    if 'description' in data:
        p.description = data['description']
    if 'color_tag' in data:
        p.color_tag = data['color_tag']
    if 'target_allocations' in data:
        p.set_target_allocations(data['target_allocations'])
    db.session.commit()
    return jsonify(p.to_dict())


@api_bp.route('/portfolios/<int:portfolio_id>', methods=['DELETE'])
def delete_portfolio(portfolio_id):
    p = Portfolio.query.get_or_404(portfolio_id)
    db.session.delete(p)
    db.session.commit()
    return jsonify({'message': 'Portfolio deleted'})


@api_bp.route('/portfolios/<int:portfolio_id>/stats', methods=['GET'])
def portfolio_stats(portfolio_id):
    p = Portfolio.query.get_or_404(portfolio_id)
    txs = Transaction.query.filter_by(portfolio_id=portfolio_id).all()

    if not txs:
        return jsonify({
            'total_invested': 0,
            'current_value': 0,
            'total_pl': 0,
            'total_pl_pct': 0,
            'coins_held': 0,
            'transaction_count': 0,
            'holdings': [],
        })

    # Aggregate holdings
    holdings = {}
    for tx in txs:
        if tx.coin not in holdings:
            holdings[tx.coin] = {'amount': 0, 'total_cost': 0}
        holdings[tx.coin]['amount'] += tx.amount
        holdings[tx.coin]['total_cost'] += tx.total_cost

    symbols = list(holdings.keys())
    prices = get_prices(symbols)

    total_invested = sum(h['total_cost'] for h in holdings.values())
    total_value = 0
    holdings_list = []

    for coin, h in holdings.items():
        price_info = prices.get(coin, {'price': 0, 'change_24h': 0})
        current_price = price_info['price']
        current_value = h['amount'] * current_price
        avg_buy = h['total_cost'] / h['amount'] if h['amount'] > 0 else 0
        pl = current_value - h['total_cost']
        pl_pct = (pl / h['total_cost'] * 100) if h['total_cost'] > 0 else 0
        total_value += current_value
        holdings_list.append({
            'coin': coin,
            'amount': h['amount'],
            'avg_buy_price': avg_buy,
            'current_price': current_price,
            'total_cost': h['total_cost'],
            'current_value': current_value,
            'pl': pl,
            'pl_pct': pl_pct,
            'change_24h': price_info.get('change_24h', 0),
        })

    total_pl = total_value - total_invested
    total_pl_pct = (total_pl / total_invested * 100) if total_invested > 0 else 0

    return jsonify({
        'total_invested': total_invested,
        'current_value': total_value,
        'total_pl': total_pl,
        'total_pl_pct': total_pl_pct,
        'coins_held': len(holdings),
        'transaction_count': len(txs),
        'holdings': sorted(holdings_list, key=lambda x: x['current_value'], reverse=True),
    })


@api_bp.route('/portfolios/<int:portfolio_id>/value-history', methods=['GET'])
def portfolio_value_history(portfolio_id):
    period = request.args.get('period', 'ALL')
    txs = Transaction.query.filter_by(portfolio_id=portfolio_id)\
        .order_by(Transaction.date).all()

    if not txs:
        return jsonify({'history': [], 'stats': {}})

    # Determine date range
    today = date.today()
    period_map = {
        '7D': today - timedelta(days=7),
        '30D': today - timedelta(days=30),
        '3M': today - timedelta(days=90),
        '6M': today - timedelta(days=180),
        '1Y': today - timedelta(days=365),
        'ALL': txs[0].date,
    }
    start_date = period_map.get(period, txs[0].date)

    # Get current prices
    symbols = list({tx.coin for tx in txs})
    prices = get_prices(symbols)

    # Build daily history
    all_dates = sorted({tx.date for tx in txs})
    # Add today if not present
    if today not in all_dates:
        all_dates.append(today)

    # Calculate running holdings and invested at each transaction date
    history = []
    running_holdings = {}
    running_invested = 0

    # Index transactions by date
    from collections import defaultdict
    tx_by_date = defaultdict(list)
    for tx in txs:
        tx_by_date[tx.date].append(tx)

    prev_holdings = {}
    prev_invested = 0
    data_points = []

    # We need to generate a daily timeline
    if all_dates:
        first = min(all_dates[0], start_date)
        current_d = first
        while current_d <= today:
            for tx in tx_by_date.get(current_d, []):
                coin = tx.coin
                running_holdings[coin] = running_holdings.get(coin, 0) + tx.amount
                running_invested += tx.total_cost

            if current_d >= start_date:
                current_value = sum(
                    amt * prices.get(c, {'price': 0})['price']
                    for c, amt in running_holdings.items()
                )
                data_points.append({
                    'date': current_d.isoformat(),
                    'invested': round(running_invested, 2),
                    'current_value': round(current_value, 2),
                })
            current_d += timedelta(days=1)

    if not data_points:
        return jsonify({'history': [], 'stats': {}})

    start_val = data_points[0]['current_value']
    end_val = data_points[-1]['current_value']
    peak_val = max(p['current_value'] for p in data_points)
    total_invested = data_points[-1]['invested']
    profit = end_val - total_invested
    roi = (profit / total_invested * 100) if total_invested > 0 else 0

    return jsonify({
        'history': data_points,
        'stats': {
            'starting_value': round(start_val, 2),
            'current_value': round(end_val, 2),
            'total_profit': round(profit, 2),
            'roi_pct': round(roi, 2),
            'total_invested': round(total_invested, 2),
            'peak_value': round(peak_val, 2),
        }
    })


@api_bp.route('/portfolios/<int:portfolio_id>/coin-allocation', methods=['GET'])
def coin_allocation(portfolio_id):
    txs = Transaction.query.filter_by(portfolio_id=portfolio_id).all()
    if not txs:
        return jsonify({'allocations': []})

    holdings = {}
    for tx in txs:
        holdings[tx.coin] = holdings.get(tx.coin, 0) + tx.amount

    symbols = list(holdings.keys())
    prices = get_prices(symbols)

    total_value = sum(
        holdings[c] * prices.get(c, {'price': 0})['price']
        for c in holdings
    )

    allocations = []
    for coin, amount in holdings.items():
        price_info = prices.get(coin, {'price': 0, 'change_24h': 0})
        value = amount * price_info['price']
        pct = (value / total_value * 100) if total_value > 0 else 0
        allocations.append({
            'coin': coin,
            'amount': amount,
            'price': price_info['price'],
            'value': round(value, 2),
            'percentage': round(pct, 2),
            'change_24h': price_info.get('change_24h', 0),
        })

    allocations.sort(key=lambda x: x['value'], reverse=True)
    return jsonify({'allocations': allocations, 'total_value': round(total_value, 2)})


# ---------------------------------------------------------------------------
# Transaction endpoints
# ---------------------------------------------------------------------------

@api_bp.route('/transactions', methods=['GET'])
def list_transactions():
    query = Transaction.query
    portfolio_id = request.args.get('portfolio_id')
    coin = request.args.get('coin')
    date_from = request.args.get('date_from')
    date_to = request.args.get('date_to')
    search = request.args.get('search')
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 50))

    if portfolio_id:
        query = query.filter_by(portfolio_id=int(portfolio_id))
    if coin:
        query = query.filter_by(coin=coin.upper())
    if date_from:
        query = query.filter(Transaction.date >= date.fromisoformat(date_from))
    if date_to:
        query = query.filter(Transaction.date <= date.fromisoformat(date_to))
    if search:
        query = query.filter(
            (Transaction.coin.ilike(f'%{search}%')) |
            (Transaction.notes.ilike(f'%{search}%'))
        )

    total = query.count()
    txs = query.order_by(Transaction.date.desc()).offset((page - 1) * per_page).limit(per_page).all()

    return jsonify({
        'transactions': [t.to_dict() for t in txs],
        'total': total,
        'page': page,
        'per_page': per_page,
        'pages': (total + per_page - 1) // per_page,
    })


@api_bp.route('/transactions', methods=['POST'])
def create_transaction():
    data = request.json
    required = ['portfolio_id', 'coin', 'amount', 'price_at_purchase', 'date']
    for field in required:
        if field not in data:
            return jsonify({'error': f'{field} is required'}), 400

    tx = Transaction(
        portfolio_id=int(data['portfolio_id']),
        coin=data['coin'].upper(),
        amount=float(data['amount']),
        price_at_purchase=float(data['price_at_purchase']),
        total_cost=float(data.get('total_cost', float(data['amount']) * float(data['price_at_purchase']))),
        date=date.fromisoformat(data['date']),
        notes=data.get('notes', ''),
        dca_schedule_id=data.get('dca_schedule_id'),
    )
    db.session.add(tx)
    db.session.commit()
    return jsonify(tx.to_dict()), 201


@api_bp.route('/transactions/<int:tx_id>', methods=['GET'])
def get_transaction(tx_id):
    tx = Transaction.query.get_or_404(tx_id)
    return jsonify(tx.to_dict())


@api_bp.route('/transactions/<int:tx_id>', methods=['PUT'])
def update_transaction(tx_id):
    tx = Transaction.query.get_or_404(tx_id)
    data = request.json
    if 'coin' in data:
        tx.coin = data['coin'].upper()
    if 'amount' in data:
        tx.amount = float(data['amount'])
    if 'price_at_purchase' in data:
        tx.price_at_purchase = float(data['price_at_purchase'])
    if 'total_cost' in data:
        tx.total_cost = float(data['total_cost'])
    if 'date' in data:
        tx.date = date.fromisoformat(data['date'])
    if 'notes' in data:
        tx.notes = data['notes']
    db.session.commit()
    return jsonify(tx.to_dict())


@api_bp.route('/transactions/<int:tx_id>', methods=['DELETE'])
def delete_transaction(tx_id):
    tx = Transaction.query.get_or_404(tx_id)
    db.session.delete(tx)
    db.session.commit()
    return jsonify({'message': 'Transaction deleted'})


# ---------------------------------------------------------------------------
# DCA Schedule endpoints
# ---------------------------------------------------------------------------

@api_bp.route('/dca/schedules', methods=['GET'])
def list_dca_schedules():
    portfolio_id = request.args.get('portfolio_id')
    query = DCASchedule.query
    if portfolio_id:
        query = query.filter_by(portfolio_id=int(portfolio_id))
    schedules = query.order_by(DCASchedule.created_at).all()

    result = []
    for s in schedules:
        d = s.to_dict()
        # Calculate adherence
        expected_dates = [dt for dt in generate_schedule_dates(s) if dt <= date.today()]
        completed = 0
        for expected in expected_dates:
            window_start = expected - timedelta(days=3)
            window_end = expected + timedelta(days=3)
            match = Transaction.query.filter(
                Transaction.portfolio_id == s.portfolio_id,
                Transaction.coin == s.coin,
                Transaction.date >= window_start,
                Transaction.date <= window_end,
            ).first()
            if match:
                completed += 1
        total_expected = len(expected_dates)
        adherence = (completed / total_expected * 100) if total_expected > 0 else 100
        d['adherence'] = round(adherence, 1)
        d['completed_count'] = completed
        d['expected_count'] = total_expected
        result.append(d)

    return jsonify(result)


@api_bp.route('/dca/schedules', methods=['POST'])
def create_dca_schedule():
    data = request.json
    required = ['portfolio_id', 'coin', 'amount', 'frequency', 'start_date']
    for field in required:
        if field not in data:
            return jsonify({'error': f'{field} is required'}), 400

    start = date.fromisoformat(data['start_date'])
    s = DCASchedule(
        portfolio_id=int(data['portfolio_id']),
        coin=data['coin'].upper(),
        amount=float(data['amount']),
        frequency=data['frequency'],
        start_date=start,
        active=data.get('active', True),
    )
    s.next_purchase_date = calculate_next_purchase_date(start, data['frequency'])
    db.session.add(s)
    db.session.commit()
    return jsonify(s.to_dict()), 201


@api_bp.route('/dca/schedules/<int:schedule_id>', methods=['GET'])
def get_dca_schedule(schedule_id):
    s = DCASchedule.query.get_or_404(schedule_id)
    return jsonify(s.to_dict())


@api_bp.route('/dca/schedules/<int:schedule_id>', methods=['PUT'])
def update_dca_schedule(schedule_id):
    s = DCASchedule.query.get_or_404(schedule_id)
    data = request.json
    if 'amount' in data:
        s.amount = float(data['amount'])
    if 'frequency' in data:
        s.frequency = data['frequency']
        s.next_purchase_date = calculate_next_purchase_date(s.start_date, s.frequency)
    if 'active' in data:
        s.active = bool(data['active'])
    db.session.commit()
    return jsonify(s.to_dict())


@api_bp.route('/dca/schedules/<int:schedule_id>', methods=['DELETE'])
def delete_dca_schedule(schedule_id):
    s = DCASchedule.query.get_or_404(schedule_id)
    # Unlink transactions
    Transaction.query.filter_by(dca_schedule_id=s.id).update({'dca_schedule_id': None})
    db.session.delete(s)
    db.session.commit()
    return jsonify({'message': 'Schedule deleted'})


@api_bp.route('/dca/schedules/<int:schedule_id>/calendar', methods=['GET'])
def dca_calendar(schedule_id):
    s = DCASchedule.query.get_or_404(schedule_id)
    today = date.today()

    expected_dates = generate_schedule_dates(s, up_to=today + timedelta(days=60))

    completions = []
    for expected in expected_dates:
        window_start = expected - timedelta(days=3)
        window_end = expected + timedelta(days=3)
        match = Transaction.query.filter(
            Transaction.portfolio_id == s.portfolio_id,
            Transaction.coin == s.coin,
            Transaction.date >= window_start,
            Transaction.date <= window_end,
        ).first()

        if expected < today:
            status = 'completed' if match else 'missed'
        elif expected == today:
            status = 'completed' if match else 'due_today'
        else:
            status = 'scheduled'

        completions.append({
            'date': expected.isoformat(),
            'status': status,
            'transaction_id': match.id if match else None,
        })

    completed_count = sum(1 for c in completions if c['status'] == 'completed')
    missed_count = sum(1 for c in completions if c['status'] == 'missed')
    past_count = sum(1 for c in completions if c['status'] in ('completed', 'missed'))
    adherence = (completed_count / past_count * 100) if past_count > 0 else 100

    return jsonify({
        'schedule': s.to_dict(),
        'completions': completions,
        'stats': {
            'expected': len(completions),
            'completed': completed_count,
            'missed': missed_count,
            'adherence': round(adherence, 1),
        }
    })


@api_bp.route('/dca/this-week', methods=['GET'])
def dca_this_week():
    portfolio_id = request.args.get('portfolio_id')
    today = date.today()
    week_end = today + timedelta(days=7)

    query = DCASchedule.query.filter_by(active=True)
    if portfolio_id:
        query = query.filter_by(portfolio_id=int(portfolio_id))
    schedules = query.all()

    purchases = []
    for s in schedules:
        dates = generate_schedule_dates(s, up_to=week_end)
        for d in dates:
            if today <= d <= week_end:
                # Check if already completed
                window_start = d - timedelta(days=1)
                window_end = d + timedelta(days=1)
                match = Transaction.query.filter(
                    Transaction.portfolio_id == s.portfolio_id,
                    Transaction.coin == s.coin,
                    Transaction.date >= window_start,
                    Transaction.date <= window_end,
                ).first()
                purchases.append({
                    'schedule_id': s.id,
                    'coin': s.coin,
                    'amount': s.amount,
                    'date': d.isoformat(),
                    'completed': match is not None,
                    'transaction_id': match.id if match else None,
                    'frequency': s.frequency,
                })

    purchases.sort(key=lambda x: x['date'])
    return jsonify(purchases)


@api_bp.route('/dca/missed', methods=['GET'])
def dca_missed():
    portfolio_id = request.args.get('portfolio_id')
    today = date.today()

    query = DCASchedule.query.filter_by(active=True)
    if portfolio_id:
        query = query.filter_by(portfolio_id=int(portfolio_id))
    schedules = query.all()

    missed = []
    for s in schedules:
        dates = generate_schedule_dates(s, up_to=today - timedelta(days=1))
        for d in dates:
            if d >= today:
                continue
            window_start = d - timedelta(days=3)
            window_end = d + timedelta(days=3)
            match = Transaction.query.filter(
                Transaction.portfolio_id == s.portfolio_id,
                Transaction.coin == s.coin,
                Transaction.date >= window_start,
                Transaction.date <= window_end,
            ).first()
            if not match:
                missed.append({
                    'schedule_id': s.id,
                    'coin': s.coin,
                    'amount': s.amount,
                    'date': d.isoformat(),
                    'days_overdue': (today - d).days,
                    'frequency': s.frequency,
                })

    missed.sort(key=lambda x: x['date'])
    return jsonify(missed)


@api_bp.route('/dca/auto-link-transactions', methods=['POST'])
def auto_link_transactions():
    portfolio_id = request.json.get('portfolio_id') if request.json else None
    query = DCASchedule.query
    if portfolio_id:
        query = query.filter_by(portfolio_id=int(portfolio_id))
    schedules = query.all()

    linked_count = 0
    for s in schedules:
        past_dates = [d for d in generate_schedule_dates(s) if d <= date.today()]
        for expected in past_dates:
            window_start = expected - timedelta(days=3)
            window_end = expected + timedelta(days=3)
            tx = Transaction.query.filter(
                Transaction.portfolio_id == s.portfolio_id,
                Transaction.coin == s.coin,
                Transaction.date >= window_start,
                Transaction.date <= window_end,
                Transaction.dca_schedule_id == None,
            ).first()
            if tx:
                tx.dca_schedule_id = s.id
                linked_count += 1

    db.session.commit()
    return jsonify({'linked': linked_count, 'message': f'Linked {linked_count} transactions'})


# ---------------------------------------------------------------------------
# Price endpoints
# ---------------------------------------------------------------------------

@api_bp.route('/prices/current', methods=['GET'])
def current_prices():
    portfolio_id = request.args.get('portfolio_id')
    if portfolio_id:
        txs = Transaction.query.filter_by(portfolio_id=int(portfolio_id)).all()
        symbols = list({tx.coin for tx in txs})
    else:
        symbols = list(COIN_ID_MAP.keys())

    if not symbols:
        return jsonify({})

    prices = get_prices(symbols)
    return jsonify(prices)


@api_bp.route('/prices/<symbol>', methods=['GET'])
def coin_price(symbol):
    prices = get_prices([symbol.upper()])
    return jsonify(prices.get(symbol.upper(), {'price': 0, 'change_24h': 0}))


# ---------------------------------------------------------------------------
# Export endpoint
# ---------------------------------------------------------------------------

@api_bp.route('/transactions/export', methods=['GET'])
def export_transactions():
    from flask import Response
    import csv
    import io

    portfolio_id = request.args.get('portfolio_id')
    query = Transaction.query
    if portfolio_id:
        query = query.filter_by(portfolio_id=int(portfolio_id))
    txs = query.order_by(Transaction.date.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(['Date', 'Portfolio ID', 'Coin', 'Amount', 'Price at Purchase', 'Total Cost', 'Notes'])
    for tx in txs:
        writer.writerow([tx.date, tx.portfolio_id, tx.coin, tx.amount,
                         tx.price_at_purchase, tx.total_cost, tx.notes or ''])

    return Response(
        output.getvalue(),
        mimetype='text/csv',
        headers={'Content-Disposition': 'attachment; filename=transactions.csv'}
    )
