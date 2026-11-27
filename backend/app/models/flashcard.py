from app import db
from datetime import datetime

class FlashcardSet(db.Model):
    __tablename__ = 'flashcard_sets'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    document_id = db.Column(db.Integer, db.ForeignKey('documents.id', ondelete='CASCADE'), nullable=False)
    title = db.Column(db.String(255), nullable=False)
    cards = db.Column(db.JSON, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    document = db.relationship('Document', backref='flashcard_sets', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'document_id': self.document_id,
            'title': self.title,
            'cards': self.cards,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
