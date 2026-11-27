from app import db
from datetime import datetime

class Quiz(db.Model):
    __tablename__ = 'quizzes'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    document_id = db.Column(db.Integer, db.ForeignKey('documents.id', ondelete='CASCADE'), nullable=False)
    title = db.Column(db.String(255), nullable=False)
    difficulty = db.Column(db.String(20), nullable=False)
    questions = db.Column(db.JSON, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    document = db.relationship('Document', backref='quizzes', lazy=True)

    def to_dict(self, include_answers=False):
        questions_data = []
        for q in self.questions:
            q_copy = dict(q)
            if not include_answers and 'correct_answer' in q_copy:
                del q_copy['correct_answer']
            questions_data.append(q_copy)
            
        return {
            'id': self.id,
            'document_id': self.document_id,
            'title': self.title,
            'difficulty': self.difficulty,
            'questions': questions_data,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class QuizAttempt(db.Model):
    __tablename__ = 'quiz_attempts'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    quiz_id = db.Column(db.Integer, db.ForeignKey('quizzes.id', ondelete='CASCADE'), nullable=False)
    score = db.Column(db.Integer, nullable=False)
    total_questions = db.Column(db.Integer, nullable=False)
    time_spent_seconds = db.Column(db.Integer, nullable=False)
    user_answers = db.Column(db.JSON, nullable=False)
    completed_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    quiz = db.relationship('Quiz', backref=db.backref('attempts', lazy=True, cascade="all, delete-orphan"))
    
    def to_dict(self):
        return {
            'id': self.id,
            'quiz_id': self.quiz_id,
            'quiz_title': self.quiz.title if self.quiz else 'Unknown Quiz',
            'score': self.score,
            'total_questions': self.total_questions,
            'time_spent_seconds': self.time_spent_seconds,
            'user_answers': self.user_answers,
            'completed_at': self.completed_at.isoformat() if self.completed_at else None
        }
