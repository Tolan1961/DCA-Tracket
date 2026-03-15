"""
Crypto DCA Portfolio Tracker - Flask Application Factory
"""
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
    app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'dev-secret-key')
    app.config['SQLALCHEMY_DATABASE_URI'] = f"sqlite:///{os.path.join(basedir, 'data', 'portfolio.db')}"
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['COINMARKETCAP_API_KEY'] = os.getenv('COINMARKETCAP_API_KEY', '')

    # Ensure data directory exists
    os.makedirs(os.path.join(basedir, 'data'), exist_ok=True)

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
        seed_sample_data(app)

    return app


def seed_sample_data(app):
    """Seed the database with sample data if empty."""
    from .models import Portfolio, Transaction, DCASchedule
    from datetime import date, datetime

    if Portfolio.query.count() > 0:
        return

    # Create default portfolio
    portfolio = Portfolio(
        name='Main Portfolio',
        description='My primary crypto DCA portfolio',
        color_tag='#00ffff',
        created_at=datetime.utcnow()
    )
    db.session.add(portfolio)
    db.session.flush()

    # Sample transactions
    transactions = [
        Transaction(portfolio_id=portfolio.id, coin='BTC', amount=0.01,
                    price_at_purchase=45000, total_cost=450,
                    date=date(2026, 1, 15), notes='First BTC purchase'),
        Transaction(portfolio_id=portfolio.id, coin='BTC', amount=0.01,
                    price_at_purchase=47000, total_cost=470,
                    date=date(2026, 2, 1), notes='BTC DCA'),
        Transaction(portfolio_id=portfolio.id, coin='XRP', amount=1000,
                    price_at_purchase=2.50, total_cost=2500,
                    date=date(2026, 1, 20), notes='XRP purchase'),
        Transaction(portfolio_id=portfolio.id, coin='XRP', amount=1000,
                    price_at_purchase=2.60, total_cost=2600,
                    date=date(2026, 2, 5), notes='XRP DCA'),
        Transaction(portfolio_id=portfolio.id, coin='FLR', amount=10000,
                    price_at_purchase=0.025, total_cost=250,
                    date=date(2026, 1, 25), notes='FLR purchase'),
    ]
    for tx in transactions:
        db.session.add(tx)

    # Sample DCA schedules
    from .routes.api import calculate_next_purchase_date
    schedules = [
        DCASchedule(portfolio_id=portfolio.id, coin='BTC', amount=100,
                    frequency='weekly', start_date=date(2026, 1, 1),
                    active=True),
        DCASchedule(portfolio_id=portfolio.id, coin='XRP', amount=50,
                    frequency='weekly', start_date=date(2026, 1, 1),
                    active=True),
        DCASchedule(portfolio_id=portfolio.id, coin='FLR', amount=20,
                    frequency='monthly', start_date=date(2026, 1, 1),
                    active=True),
    ]
    for sched in schedules:
        sched.next_purchase_date = calculate_next_purchase_date(
            sched.start_date, sched.frequency
        )
        db.session.add(sched)

    db.session.commit()
