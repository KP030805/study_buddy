from app import db
from datetime import datetime

class StudyPlan(db.Model):
    __tablename__ = 'study_plans'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    subject = db.Column(db.String(255), nullable=False)
    exam_date = db.Column(db.Date, nullable=False)
    daily_hours = db.Column(db.Float, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    tasks = db.relationship('StudyTask', backref='plan', lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'subject': self.subject,
            'exam_date': self.exam_date.isoformat() if self.exam_date else None,
            'daily_hours': self.daily_hours,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class StudyTask(db.Model):
    __tablename__ = 'study_tasks'

    id = db.Column(db.Integer, primary_key=True)
    plan_id = db.Column(db.Integer, db.ForeignKey('study_plans.id', ondelete='CASCADE'), nullable=False)
    title = db.Column(db.String(255), nullable=False)
    date = db.Column(db.Date, nullable=False)
    duration_minutes = db.Column(db.Integer, nullable=False)
    is_completed = db.Column(db.Boolean, default=False)
    task_type = db.Column(db.String(50), nullable=False) # e.g., 'daily', 'weekly', 'revision'

    def to_dict(self):
        return {
            'id': self.id,
            'plan_id': self.plan_id,
            'title': self.title,
            'date': self.date.isoformat() if self.date else None,
            'duration_minutes': self.duration_minutes,
            'is_completed': self.is_completed,
            'task_type': self.task_type
        }
