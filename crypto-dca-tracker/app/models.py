"""
Database models for Crypto DCA Portfolio Tracker
"""
from datetime import datetime, date
from . import db
import json


class Portfolio(db.Model):
    __tablename__ = 'portfolios'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.String(500))
    target_allocations = db.Column(db.Text)  # JSON stored as text
    color_tag = db.Column(db.String(20), default='#00ffff')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    transactions = db.relationship('Transaction', backref='portfolio', lazy=True, cascade='all, delete-orphan')
    dca_schedules = db.relationship('DCASchedule', backref='portfolio', lazy=True, cascade='all, delete-orphan')

    def get_target_allocations(self):
        if self.target_allocations:
            try:
                return json.loads(self.target_allocations)
            except Exception:
                return {}
        return {}

    def set_target_allocations(self, data):
        self.target_allocations = json.dumps(data)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'target_allocations': self.get_target_allocations(),
            'color_tag': self.color_tag,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }


class Transaction(db.Model):
    __tablename__ = 'transactions'

    id = db.Column(db.Integer, primary_key=True)
    portfolio_id = db.Column(db.Integer, db.ForeignKey('portfolios.id'), nullable=False)
    coin = db.Column(db.String(10), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    price_at_purchase = db.Column(db.Float, nullable=False)
    total_cost = db.Column(db.Float, nullable=False)
    date = db.Column(db.Date, nullable=False)
    notes = db.Column(db.String(500))
    dca_schedule_id = db.Column(db.Integer, db.ForeignKey('dca_schedules.id'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'portfolio_id': self.portfolio_id,
            'coin': self.coin,
            'amount': self.amount,
            'price_at_purchase': self.price_at_purchase,
            'total_cost': self.total_cost,
            'date': self.date.isoformat() if self.date else None,
            'notes': self.notes,
            'dca_schedule_id': self.dca_schedule_id,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }


class DCASchedule(db.Model):
    __tablename__ = 'dca_schedules'

    id = db.Column(db.Integer, primary_key=True)
    portfolio_id = db.Column(db.Integer, db.ForeignKey('portfolios.id'), nullable=False)
    coin = db.Column(db.String(10), nullable=False)
    amount = db.Column(db.Float, nullable=False)  # dollar amount per purchase
    frequency = db.Column(db.String(20), nullable=False)  # daily, weekly, biweekly, monthly
    start_date = db.Column(db.Date, nullable=False)
    active = db.Column(db.Boolean, default=True)
    next_purchase_date = db.Column(db.Date)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    transactions = db.relationship('Transaction', backref='dca_schedule', lazy=True,
                                   foreign_keys='Transaction.dca_schedule_id')

    def to_dict(self):
        return {
            'id': self.id,
            'portfolio_id': self.portfolio_id,
            'coin': self.coin,
            'amount': self.amount,
            'frequency': self.frequency,
            'start_date': self.start_date.isoformat() if self.start_date else None,
            'active': self.active,
            'next_purchase_date': self.next_purchase_date.isoformat() if self.next_purchase_date else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }
