import os
from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from dotenv import load_dotenv

load_dotenv()

db = SQLAlchemy()


def create_app():
    app = Flask(__name__)

    # Configuration
    basedir = os.path.abspath(os.path.dirname(os.path.dirname(__file__)))
    app.config['SQLALCHEMY_DATABASE_URI'] = f"sqlite:///{os.path.join(basedir, 'data', 'portfolio.db')}"
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev-secret-key')
    app.config['COINMARKETCAP_API_KEY'] = os.environ.get('COINMARKETCAP_API_KEY', '')

    # Initialize extensions
    db.init_app(app)

    # Register blueprints
    from .routes.main import main_bp
    from .routes.api import api_bp

    app.register_blueprint(main_bp)
    app.register_blueprint(api_bp, url_prefix='/api')

    # Create tables and seed data
    with app.app_context():
        db.create_all()
        _seed_sample_data()

    return app


def _seed_sample_data():
    from .models import Portfolio, Transaction, DCASchedule
    from datetime import date

    if Portfolio.query.count() > 0:
        return

    # Create default portfolio
    portfolio = Portfolio(
        name='Main Portfolio',
        description='Primary DCA cryptocurrency portfolio',
        color_tag='#00ffff',
        target_allocations={'BTC': 40, 'XRP': 30, 'FLR': 30}
    )
    db.session.add(portfolio)
    db.session.flush()

    # Sample transactions
    transactions = [
        Transaction(portfolio_id=portfolio.id, coin='BTC', amount=0.01,
                    price_at_purchase=45000, total_cost=450, date=date(2026, 1, 15)),
        Transaction(portfolio_id=portfolio.id, coin='BTC', amount=0.01,
                    price_at_purchase=47000, total_cost=470, date=date(2026, 2, 1)),
        Transaction(portfolio_id=portfolio.id, coin='XRP', amount=1000,
                    price_at_purchase=2.50, total_cost=2500, date=date(2026, 1, 20)),
        Transaction(portfolio_id=portfolio.id, coin='XRP', amount=1000,
                    price_at_purchase=2.60, total_cost=2600, date=date(2026, 2, 5)),
        Transaction(portfolio_id=portfolio.id, coin='FLR', amount=10000,
                    price_at_purchase=0.025, total_cost=250, date=date(2026, 1, 25)),
    ]
    for t in transactions:
        db.session.add(t)

    # Sample DCA schedules
    schedules = [
        DCASchedule(portfolio_id=portfolio.id, coin='BTC', amount=100,
                    frequency='weekly', start_date=date(2026, 1, 1),
                    next_purchase_date=date(2026, 3, 10), active=True),
        DCASchedule(portfolio_id=portfolio.id, coin='XRP', amount=50,
                    frequency='weekly', start_date=date(2026, 1, 1),
                    next_purchase_date=date(2026, 3, 10), active=True),
        DCASchedule(portfolio_id=portfolio.id, coin='FLR', amount=20,
                    frequency='monthly', start_date=date(2026, 1, 1),
                    next_purchase_date=date(2026, 4, 1), active=True),
    ]
    for s in schedules:
        db.session.add(s)

    db.session.commit()
