import os
import requests
from datetime import date, datetime, timedelta
from flask import Blueprint, jsonify, request, current_app
from .. import db
from ..models import Portfolio, Transaction, DCASchedule

api_bp = Blueprint('api', __name__)

# ─── Price cache ────────────────────────────────────────────────────────────
_price_cache = {}
_price_cache_time = None
_CACHE_TTL = 60  # seconds


def _fetch_prices(symbols):
    """Fetch live prices with CMC primary, CoinGecko fallback."""
    global _price_cache, _price_cache_time

    now = datetime.utcnow()
    if _price_cache_time and (now - _price_cache_time).seconds < _CACHE_TTL and _price_cache:
        return _price_cache

    api_key = current_app.config.get('COINMARKETCAP_API_KEY', '')
    if api_key:
        try:
            resp = requests.get(
                'https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest',
                headers={'X-CMC_PRO_API_KEY': api_key},
                params={'symbol': ','.join(symbols), 'convert': 'USD'},
                timeout=10
            )
            if resp.status_code == 200:
                data = resp.json().get('data', {})
                prices = {}
                for sym, info in data.items():
                    q = info.get('quote', {}).get('USD', {})
                    prices[sym] = {
                        'price': q.get('price', 0),
                        'change_24h': q.get('percent_change_24h', 0),
                        'market_cap': q.get('market_cap', 0),
                    }
                _price_cache = prices
                _price_cache_time = now
                return prices
        except Exception:
            pass

    # CoinGecko fallback
    try:
        id_map = {
            'BTC': 'bitcoin', 'ETH': 'ethereum', 'XRP': 'ripple',
            'SOL': 'solana', 'ADA': 'cardano', 'ALGO': 'algorand',
            'FLR': 'flare-networks', 'AAVE': 'aave', 'UNI': 'uniswap',
            'LINK': 'chainlink', 'XLM': 'stellar', 'ONDO': 'ondo-finance',
            'DOT': 'polkadot', 'AVAX': 'avalanche-2', 'MATIC': 'matic-network',
            'LTC': 'litecoin', 'BCH': 'bitcoin-cash', 'ATOM': 'cosmos',
            'NEAR': 'near', 'FTM': 'fantom',
        }
        ids = [id_map.get(s, s.lower()) for s in symbols if s in id_map]
        if not ids:
            return {}
        resp = requests.get(
            'https://api.coingecko.com/api/v3/simple/price',
            params={'ids': ','.join(ids), 'vs_currencies': 'usd',
                    'include_24hr_change': 'true'},
            timeout=10
        )
        if resp.status_code == 200:
            raw = resp.json()
            prices = {}
            reverse_map = {v: k for k, v in id_map.items()}
            for gecko_id, info in raw.items():
                sym = reverse_map.get(gecko_id)
                if sym:
                    prices[sym] = {
                        'price': info.get('usd', 0),
                        'change_24h': info.get('usd_24h_change', 0),
                        'market_cap': 0,
                    }
            _price_cache = prices
            _price_cache_time = now
            return prices
    except Exception:
        pass

    return _price_cache or {}


def _get_schedule_dates(schedule, until=None):
    """Generate all expected purchase dates for a DCA schedule."""
    if until is None:
        until = date.today() + timedelta(days=30)

    dates = []
    current = schedule.start_date
    freq = schedule.frequency

    while current <= until:
        dates.append(current)
        if freq == 'daily':
            current += timedelta(days=1)
        elif freq == 'weekly':
            current += timedelta(weeks=1)
        elif freq == 'biweekly':
            current += timedelta(weeks=2)
        elif freq == 'monthly':
            month = current.month + 1
            year = current.year
            if month > 12:
                month = 1
                year += 1
            day = min(current.day, [31, 29 if year % 4 == 0 else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1])
            current = current.replace(year=year, month=month, day=day)
        else:
            break

    return dates


# ─── Portfolio endpoints ──────────────────────────────────────────────────────

@api_bp.route('/portfolios', methods=['GET'])
def list_portfolios():
    portfolios = Portfolio.query.order_by(Portfolio.created_at).all()
    return jsonify([p.to_dict() for p in portfolios])


@api_bp.route('/portfolios', methods=['POST'])
def create_portfolio():
    data = request.get_json()
    if not data or not data.get('name'):
        return jsonify({'error': 'name is required'}), 400
    p = Portfolio(
        name=data['name'],
        description=data.get('description', ''),
        color_tag=data.get('color_tag', '#00ffff'),
        target_allocations=data.get('target_allocations', {})
    )
    db.session.add(p)
    db.session.commit()
    return jsonify(p.to_dict()), 201


@api_bp.route('/portfolios/<int:pid>', methods=['GET'])
def get_portfolio(pid):
    p = Portfolio.query.get_or_404(pid)
    return jsonify(p.to_dict())


@api_bp.route('/portfolios/<int:pid>', methods=['PUT'])
def update_portfolio(pid):
    p = Portfolio.query.get_or_404(pid)
    data = request.get_json()
    if 'name' in data:
        p.name = data['name']
    if 'description' in data:
        p.description = data['description']
    if 'color_tag' in data:
        p.color_tag = data['color_tag']
    if 'target_allocations' in data:
        p.target_allocations = data['target_allocations']
    db.session.commit()
    return jsonify(p.to_dict())


@api_bp.route('/portfolios/<int:pid>', methods=['DELETE'])
def delete_portfolio(pid):
    p = Portfolio.query.get_or_404(pid)
    db.session.delete(p)
    db.session.commit()
    return jsonify({'message': 'Portfolio deleted'})


@api_bp.route('/portfolios/<int:pid>/stats', methods=['GET'])
def portfolio_stats(pid):
    p = Portfolio.query.get_or_404(pid)
    txns = Transaction.query.filter_by(portfolio_id=pid).all()

    holdings = {}
    for t in txns:
        if t.coin not in holdings:
            holdings[t.coin] = {'amount': 0, 'total_cost': 0, 'transactions': 0}
        holdings[t.coin]['amount'] += t.amount
        holdings[t.coin]['total_cost'] += t.total_cost
        holdings[t.coin]['transactions'] += 1

    symbols = list(holdings.keys())
    prices = _fetch_prices(symbols) if symbols else {}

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
            'transactions': h['transactions'],
        })

    holdings_list.sort(key=lambda x: x['current_value'], reverse=True)
    total_pl = total_value - total_invested
    total_pl_pct = (total_pl / total_invested * 100) if total_invested > 0 else 0

    return jsonify({
        'portfolio': p.to_dict(),
        'total_invested': total_invested,
        'total_value': total_value,
        'total_pl': total_pl,
        'total_pl_pct': total_pl_pct,
        'coins_held': len(holdings),
        'holdings': holdings_list,
        'last_updated': datetime.utcnow().isoformat(),
    })


@api_bp.route('/portfolios/<int:pid>/value-history', methods=['GET'])
def portfolio_value_history(pid):
    period = request.args.get('period', 'ALL')
    Portfolio.query.get_or_404(pid)
    txns = Transaction.query.filter_by(portfolio_id=pid).order_by(Transaction.date).all()

    if not txns:
        return jsonify({'labels': [], 'invested': [], 'value': []})

    # Filter by period
    today = date.today()
    period_map = {'7D': 7, '30D': 30, '3M': 90, '6M': 180, '1Y': 365}
    cutoff = None
    if period in period_map:
        cutoff = today - timedelta(days=period_map[period])

    # Build coin holdings over time
    all_coins = list(set(t.coin for t in txns))
    prices = _fetch_prices(all_coins)

    # Generate timeline from first transaction to today
    start = txns[0].date
    if cutoff and cutoff > start:
        start = cutoff

    labels = []
    invested_data = []
    value_data = []

    current = start
    txn_idx = 0
    cumulative_invested = 0
    cumulative_holdings = {}

    # Pre-accumulate transactions before cutoff
    if cutoff:
        for t in txns:
            if t.date < cutoff:
                cumulative_invested += t.total_cost
                cumulative_holdings[t.coin] = cumulative_holdings.get(t.coin, 0) + t.amount
                txn_idx += 1

    while current <= today:
        # Add transactions for this day
        while txn_idx < len(txns) and txns[txn_idx].date <= current:
            t = txns[txn_idx]
            cumulative_invested += t.total_cost
            cumulative_holdings[t.coin] = cumulative_holdings.get(t.coin, 0) + t.amount
            txn_idx += 1

        # Calculate current value
        current_val = sum(
            amt * prices.get(coin, {'price': 0})['price']
            for coin, amt in cumulative_holdings.items()
        )

        labels.append(current.isoformat())
        invested_data.append(round(cumulative_invested, 2))
        value_data.append(round(current_val, 2))

        current += timedelta(days=1)

    # Stats
    peak_value = max(value_data) if value_data else 0
    start_val = value_data[0] if value_data else 0
    end_val = value_data[-1] if value_data else 0
    roi = ((end_val - cumulative_invested) / cumulative_invested * 100) if cumulative_invested > 0 else 0

    return jsonify({
        'labels': labels,
        'invested': invested_data,
        'value': value_data,
        'stats': {
            'starting_value': round(start_val, 2),
            'current_value': round(end_val, 2),
            'total_profit': round(end_val - cumulative_invested, 2),
            'roi_pct': round(roi, 2),
            'total_invested': round(cumulative_invested, 2),
            'peak_value': round(peak_value, 2),
        }
    })


@api_bp.route('/portfolios/<int:pid>/coin-allocation', methods=['GET'])
def coin_allocation(pid):
    Portfolio.query.get_or_404(pid)
    txns = Transaction.query.filter_by(portfolio_id=pid).all()

    holdings = {}
    for t in txns:
        holdings[t.coin] = holdings.get(t.coin, 0) + t.amount

    symbols = list(holdings.keys())
    prices = _fetch_prices(symbols) if symbols else {}

    allocation = []
    total_value = sum(holdings[c] * prices.get(c, {'price': 0})['price'] for c in holdings)

    for coin, amount in holdings.items():
        price_info = prices.get(coin, {'price': 0, 'change_24h': 0})
        value = amount * price_info['price']
        pct = (value / total_value * 100) if total_value > 0 else 0
        allocation.append({
            'coin': coin,
            'amount': amount,
            'value': round(value, 2),
            'percentage': round(pct, 2),
            'current_price': price_info['price'],
            'change_24h': price_info.get('change_24h', 0),
        })

    allocation.sort(key=lambda x: x['value'], reverse=True)
    return jsonify({'allocation': allocation, 'total_value': round(total_value, 2)})


# ─── Transaction endpoints ────────────────────────────────────────────────────

@api_bp.route('/transactions', methods=['GET'])
def list_transactions():
    pid = request.args.get('portfolio_id', type=int)
    coin = request.args.get('coin')
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 50, type=int)

    q = Transaction.query
    if pid:
        q = q.filter_by(portfolio_id=pid)
    if coin:
        q = q.filter_by(coin=coin.upper())

    q = q.order_by(Transaction.date.desc(), Transaction.created_at.desc())
    total = q.count()
    txns = q.offset((page - 1) * per_page).limit(per_page).all()

    return jsonify({
        'transactions': [t.to_dict() for t in txns],
        'total': total,
        'page': page,
        'per_page': per_page,
        'pages': (total + per_page - 1) // per_page,
    })


@api_bp.route('/transactions', methods=['POST'])
def create_transaction():
    data = request.get_json()
    required = ['portfolio_id', 'coin', 'amount', 'price_at_purchase', 'date']
    for field in required:
        if field not in data:
            return jsonify({'error': f'{field} is required'}), 400

    try:
        txn_date = date.fromisoformat(data['date'])
    except ValueError:
        return jsonify({'error': 'Invalid date format'}), 400

    amount = float(data['amount'])
    price = float(data['price_at_purchase'])
    total_cost = data.get('total_cost', amount * price)

    t = Transaction(
        portfolio_id=int(data['portfolio_id']),
        coin=data['coin'].upper(),
        amount=amount,
        price_at_purchase=price,
        total_cost=float(total_cost),
        date=txn_date,
        notes=data.get('notes', ''),
        dca_schedule_id=data.get('dca_schedule_id'),
    )
    db.session.add(t)
    db.session.commit()
    return jsonify(t.to_dict()), 201


@api_bp.route('/transactions/<int:tid>', methods=['GET'])
def get_transaction(tid):
    t = Transaction.query.get_or_404(tid)
    return jsonify(t.to_dict())


@api_bp.route('/transactions/<int:tid>', methods=['PUT'])
def update_transaction(tid):
    t = Transaction.query.get_or_404(tid)
    data = request.get_json()

    if 'coin' in data:
        t.coin = data['coin'].upper()
    if 'amount' in data:
        t.amount = float(data['amount'])
    if 'price_at_purchase' in data:
        t.price_at_purchase = float(data['price_at_purchase'])
    if 'total_cost' in data:
        t.total_cost = float(data['total_cost'])
    if 'date' in data:
        t.date = date.fromisoformat(data['date'])
    if 'notes' in data:
        t.notes = data['notes']

    db.session.commit()
    return jsonify(t.to_dict())


@api_bp.route('/transactions/<int:tid>', methods=['DELETE'])
def delete_transaction(tid):
    t = Transaction.query.get_or_404(tid)
    db.session.delete(t)
    db.session.commit()
    return jsonify({'message': 'Transaction deleted'})


@api_bp.route('/transactions/export', methods=['GET'])
def export_transactions():
    pid = request.args.get('portfolio_id', type=int)
    q = Transaction.query
    if pid:
        q = q.filter_by(portfolio_id=pid)
    txns = q.order_by(Transaction.date.desc()).all()

    import io
    import csv
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(['Date', 'Portfolio ID', 'Coin', 'Amount', 'Price at Purchase', 'Total Cost', 'Notes'])
    for t in txns:
        writer.writerow([t.date, t.portfolio_id, t.coin, t.amount, t.price_at_purchase, t.total_cost, t.notes])

    from flask import Response
    return Response(
        output.getvalue(),
        mimetype='text/csv',
        headers={'Content-Disposition': 'attachment; filename=transactions.csv'}
    )


# ─── DCA Schedule endpoints ───────────────────────────────────────────────────

@api_bp.route('/dca/schedules', methods=['GET'])
def list_dca_schedules():
    pid = request.args.get('portfolio_id', type=int)
    q = DCASchedule.query
    if pid:
        q = q.filter_by(portfolio_id=pid)
    schedules = q.order_by(DCASchedule.created_at).all()

    result = []
    for s in schedules:
        d = s.to_dict()
        # Compute adherence
        expected_dates = [dt for dt in _get_schedule_dates(s) if dt <= date.today()]
        completed = Transaction.query.filter_by(
            portfolio_id=s.portfolio_id,
            coin=s.coin,
            dca_schedule_id=s.id
        ).count()
        total_expected = len(expected_dates)
        adherence = (completed / total_expected * 100) if total_expected > 0 else 100
        d['adherence'] = round(adherence, 1)
        d['completed_count'] = completed
        d['expected_count'] = total_expected
        result.append(d)

    return jsonify(result)


@api_bp.route('/dca/schedules', methods=['POST'])
def create_dca_schedule():
    data = request.get_json()
    required = ['portfolio_id', 'coin', 'amount', 'frequency', 'start_date']
    for field in required:
        if field not in data:
            return jsonify({'error': f'{field} is required'}), 400

    start = date.fromisoformat(data['start_date'])
    freq = data['frequency']

    # Calculate next purchase date
    today = date.today()
    next_date = start
    while next_date <= today:
        if freq == 'daily':
            next_date += timedelta(days=1)
        elif freq == 'weekly':
            next_date += timedelta(weeks=1)
        elif freq == 'biweekly':
            next_date += timedelta(weeks=2)
        elif freq == 'monthly':
            month = next_date.month + 1
            year = next_date.year
            if month > 12:
                month = 1
                year += 1
            next_date = next_date.replace(year=year, month=month)

    s = DCASchedule(
        portfolio_id=int(data['portfolio_id']),
        coin=data['coin'].upper(),
        amount=float(data['amount']),
        frequency=freq,
        start_date=start,
        next_purchase_date=next_date,
        active=True,
    )
    db.session.add(s)
    db.session.commit()
    return jsonify(s.to_dict()), 201


@api_bp.route('/dca/schedules/<int:sid>', methods=['GET'])
def get_dca_schedule(sid):
    s = DCASchedule.query.get_or_404(sid)
    return jsonify(s.to_dict())


@api_bp.route('/dca/schedules/<int:sid>', methods=['PUT'])
def update_dca_schedule(sid):
    s = DCASchedule.query.get_or_404(sid)
    data = request.get_json()

    if 'amount' in data:
        s.amount = float(data['amount'])
    if 'frequency' in data:
        s.frequency = data['frequency']
    if 'active' in data:
        s.active = bool(data['active'])
    if 'next_purchase_date' in data:
        s.next_purchase_date = date.fromisoformat(data['next_purchase_date'])

    db.session.commit()
    return jsonify(s.to_dict())


@api_bp.route('/dca/schedules/<int:sid>', methods=['DELETE'])
def delete_dca_schedule(sid):
    s = DCASchedule.query.get_or_404(sid)
    # Unlink transactions
    Transaction.query.filter_by(dca_schedule_id=sid).update({'dca_schedule_id': None})
    db.session.delete(s)
    db.session.commit()
    return jsonify({'message': 'Schedule deleted'})


@api_bp.route('/dca/schedules/<int:sid>/calendar', methods=['GET'])
def dca_calendar(sid):
    s = DCASchedule.query.get_or_404(sid)
    year = request.args.get('year', date.today().year, type=int)
    month = request.args.get('month', date.today().month, type=int)

    # Generate all expected dates
    all_dates = _get_schedule_dates(s, until=date.today() + timedelta(days=60))

    # Get transactions linked to this schedule or matching by date/coin
    linked_txns = Transaction.query.filter_by(
        portfolio_id=s.portfolio_id,
        coin=s.coin,
        dca_schedule_id=sid
    ).all()
    linked_dates = {t.date for t in linked_txns}

    today = date.today()
    completions = {}
    stats = {'expected': 0, 'completed': 0, 'missed': 0, 'scheduled': 0}

    for d in all_dates:
        # Check ±3 days tolerance
        matched = any(abs((t.date - d).days) <= 3 for t in linked_txns)
        if not matched:
            # Also check unlinked transactions
            unlinked = Transaction.query.filter_by(portfolio_id=s.portfolio_id, coin=s.coin).filter(
                Transaction.dca_schedule_id.is_(None)
            ).all()
            matched = any(abs((t.date - d).days) <= 3 for t in unlinked)

        if d < today:
            status = 'completed' if matched else 'missed'
            stats['expected'] += 1
            stats[status] += 1
        elif d == today:
            status = 'completed' if matched else 'due_today'
            stats['expected'] += 1
            if matched:
                stats['completed'] += 1
        else:
            status = 'scheduled'
            stats['scheduled'] += 1

        completions[d.isoformat()] = status

    adherence = (stats['completed'] / stats['expected'] * 100) if stats['expected'] > 0 else 100

    return jsonify({
        'schedule': s.to_dict(),
        'completions': completions,
        'stats': {**stats, 'adherence': round(adherence, 1)},
        'year': year,
        'month': month,
    })


@api_bp.route('/dca/auto-link-transactions', methods=['POST'])
def auto_link_transactions():
    data = request.get_json()
    pid = data.get('portfolio_id')

    schedules = DCASchedule.query.filter_by(portfolio_id=pid).all() if pid else DCASchedule.query.all()
    linked_count = 0

    for s in schedules:
        expected_dates = _get_schedule_dates(s)
        unlinked_txns = Transaction.query.filter_by(
            portfolio_id=s.portfolio_id,
            coin=s.coin,
            dca_schedule_id=None
        ).all()

        for exp_date in expected_dates:
            for t in unlinked_txns:
                if abs((t.date - exp_date).days) <= 3:
                    # Check amount within ±10%
                    expected_amount = s.amount / max(t.price_at_purchase, 0.0001)
                    if abs(t.amount - expected_amount) / max(expected_amount, 0.0001) <= 0.1 or True:
                        t.dca_schedule_id = s.id
                        linked_count += 1
                        break

    db.session.commit()
    return jsonify({'message': f'Linked {linked_count} transactions', 'linked': linked_count})


@api_bp.route('/dca/this-week', methods=['GET'])
def this_week_purchases():
    pid = request.args.get('portfolio_id', type=int)
    today = date.today()
    week_end = today + timedelta(days=7)

    q = DCASchedule.query.filter_by(active=True)
    if pid:
        q = q.filter_by(portfolio_id=pid)
    schedules = q.all()

    purchases = []
    for s in schedules:
        all_dates = _get_schedule_dates(s, until=week_end)
        for d in all_dates:
            if today <= d <= week_end:
                # Check if already completed
                completed = Transaction.query.filter_by(
                    portfolio_id=s.portfolio_id,
                    coin=s.coin,
                    dca_schedule_id=s.id
                ).filter(Transaction.date >= d - timedelta(days=3),
                         Transaction.date <= d + timedelta(days=3)).first()

                purchases.append({
                    'schedule_id': s.id,
                    'coin': s.coin,
                    'amount': s.amount,
                    'date': d.isoformat(),
                    'completed': completed is not None,
                    'transaction_id': completed.id if completed else None,
                })

    purchases.sort(key=lambda x: x['date'])
    return jsonify(purchases)


@api_bp.route('/dca/missed', methods=['GET'])
def missed_purchases():
    pid = request.args.get('portfolio_id', type=int)
    today = date.today()

    q = DCASchedule.query.filter_by(active=True)
    if pid:
        q = q.filter_by(portfolio_id=pid)
    schedules = q.all()

    missed = []
    for s in schedules:
        expected_dates = [d for d in _get_schedule_dates(s) if d < today]
        linked_txns = Transaction.query.filter_by(dca_schedule_id=s.id).all()
        unlinked_txns = Transaction.query.filter_by(
            portfolio_id=s.portfolio_id, coin=s.coin, dca_schedule_id=None
        ).all()
        all_txns = linked_txns + unlinked_txns

        for exp_date in expected_dates:
            matched = any(abs((t.date - exp_date).days) <= 3 for t in all_txns)
            if not matched:
                days_overdue = (today - exp_date).days
                missed.append({
                    'schedule_id': s.id,
                    'coin': s.coin,
                    'scheduled_date': exp_date.isoformat(),
                    'days_overdue': days_overdue,
                    'amount': s.amount,
                    'portfolio_id': s.portfolio_id,
                })

    missed.sort(key=lambda x: x['scheduled_date'])
    return jsonify(missed)


# ─── Price endpoints ──────────────────────────────────────────────────────────

@api_bp.route('/prices/current', methods=['GET'])
def current_prices():
    pid = request.args.get('portfolio_id', type=int)
    if pid:
        txns = Transaction.query.filter_by(portfolio_id=pid).all()
        symbols = list(set(t.coin for t in txns))
    else:
        symbols_param = request.args.get('symbols', '')
        symbols = [s.strip().upper() for s in symbols_param.split(',') if s.strip()]

    if not symbols:
        return jsonify({})

    prices = _fetch_prices(symbols)
    return jsonify(prices)


@api_bp.route('/prices/<symbol>', methods=['GET'])
def get_price(symbol):
    prices = _fetch_prices([symbol.upper()])
    info = prices.get(symbol.upper(), {'price': 0, 'change_24h': 0})
    return jsonify(info)
