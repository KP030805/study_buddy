from app import db
from datetime import datetime

class Summary(db.Model):
    __tablename__ = 'summaries'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    document_id = db.Column(db.Integer, db.ForeignKey('documents.id', ondelete='CASCADE'), nullable=False)
    executive_summary = db.Column(db.Text, nullable=False)
    key_concepts = db.Column(db.JSON, nullable=False)
    important_points = db.Column(db.JSON, nullable=False)
    revision_notes = db.Column(db.JSON, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    document = db.relationship('Document', backref='summaries', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'document_id': self.document_id,
            'executive_summary': self.executive_summary,
            'key_concepts': self.key_concepts,
            'important_points': self.important_points,
            'revision_notes': self.revision_notes,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
