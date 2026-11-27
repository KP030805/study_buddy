from flask import Blueprint, request, jsonify, session
from app.models.document import Document
from app.models.summary import Summary
from app.models.quiz import Quiz, QuizAttempt
from app.models.flashcard import FlashcardSet
from app.models.planner import StudyPlan
from app.models.chat import ChatSession
from app import db
from app.utils.auth_middleware import login_required
import datetime

history_bp = Blueprint('history', __name__)

@history_bp.route('', methods=['GET'])
@history_bp.route('/', methods=['GET'])
@login_required
def get_history():
    user_id = session['user_id']
    
    history = []
    
    # Fetch Documents
    docs = Document.query.filter_by(user_id=user_id).all()
    for doc in docs:
        history.append({
            'id': doc.id,
            'type': 'document',
            'title': doc.original_filename,
            'timestamp': doc.upload_date.isoformat() if doc.upload_date else datetime.datetime.utcnow().isoformat(),
            'document_id': doc.id
        })
        
    # Fetch Summaries
    summaries = Summary.query.join(Document).filter(Document.user_id == user_id).all()
    for summary in summaries:
        doc_name = summary.document.original_filename if summary.document else "Document"
        history.append({
            'id': summary.id,
            'type': 'summary',
            'title': f"Summary of {doc_name}",
            'timestamp': summary.created_at.isoformat() if summary.created_at else datetime.datetime.utcnow().isoformat(),
            'document_id': summary.document_id
        })
        
    # Fetch Quiz Attempts (Completed Quizzes with Marks & Analytics)
    attempts = QuizAttempt.query.filter_by(user_id=user_id).order_by(QuizAttempt.completed_at.desc()).all()
    for att in attempts:
        quiz = Quiz.query.get(att.quiz_id) if att.quiz_id else None
        doc = Document.query.get(quiz.document_id) if quiz and quiz.document_id else None
        doc_name = doc.original_filename if doc else "Document"
        quiz_title = quiz.title if quiz else "Quiz"
        
        # Extract incorrect answers & guidance
        incorrect_answers = []
        correct_answers_count = 0
        if att.user_answers and isinstance(att.user_answers, dict):
            for q_id, ans_info in att.user_answers.items():
                if isinstance(ans_info, dict):
                    if not ans_info.get('is_correct'):
                        incorrect_answers.append({
                            'question': ans_info.get('question_text', f'Question {q_id}'),
                            'user_answer': str(ans_info.get('user_answer', 'No answer provided')),
                            'correct_answer': str(ans_info.get('correct_answer', ''))
                        })
                    else:
                        correct_answers_count += 1
                        
        percentage = round((att.score / att.total_questions) * 100) if att.total_questions > 0 else 0
        
        # Performance label & actionable instructions
        if percentage >= 85:
            performance = "Mastered"
            instruction = "Outstanding work! You have a solid grasp of this material. Do a quick periodic review to keep it fresh."
        elif percentage >= 65:
            performance = "Proficient"
            instruction = "Good performance! Focus your revision on the incorrect questions below to bridge concept gaps."
        elif percentage >= 40:
            performance = "Needs Review"
            instruction = "Fair attempt. Review the lecture notes and document summary for the questions you missed before re-taking the quiz."
        else:
            performance = "Critical Revision"
            instruction = "You struggled with several core topics. We recommend generating a flashcard deck and re-reading the document summary thoroughly."

        history.append({
            'id': att.id,
            'type': 'quiz_result',
            'title': f"Quiz Result: {quiz_title}",
            'timestamp': att.completed_at.isoformat() if att.completed_at else datetime.datetime.utcnow().isoformat(),
            'document_id': quiz.document_id if quiz else None,
            'quiz_id': att.quiz_id,
            'score': att.score,
            'total_questions': att.total_questions,
            'percentage': percentage,
            'performance': performance,
            'instruction': instruction,
            'incorrect_answers': incorrect_answers,
            'time_spent_seconds': att.time_spent_seconds
        })
        
    # Fetch Flashcards
    flashcards = FlashcardSet.query.join(Document).filter(Document.user_id == user_id).all()
    for fc in flashcards:
        doc_name = fc.document.original_filename if fc.document else "Document"
        history.append({
            'id': fc.id,
            'type': 'flashcard',
            'title': f"Flashcards for {doc_name}",
            'timestamp': fc.created_at.isoformat() if fc.created_at else datetime.datetime.utcnow().isoformat(),
            'document_id': fc.document_id
        })
        
    # Fetch Study Plans
    plans = StudyPlan.query.filter_by(user_id=user_id).all()
    for plan in plans:
        history.append({
            'id': plan.id,
            'type': 'study_plan',
            'title': f"Study Plan: {plan.subject}",
            'timestamp': plan.created_at.isoformat(),
            'document_id': None
        })
        
    # Fetch Chats
    chats = ChatSession.query.filter_by(user_id=user_id).all()
    for chat in chats:
        history.append({
            'id': chat.id,
            'type': 'chat',
            'title': chat.title or "Chat Session",
            'timestamp': chat.created_at.isoformat(),
            'document_id': chat.document_id
        })
        
    # Sort by timestamp descending
    history.sort(key=lambda x: x['timestamp'], reverse=True)
    
    return jsonify({'history': history}), 200

@history_bp.route('/duplicate', methods=['POST'])
@login_required
def duplicate_item():
    user_id = session['user_id']
    data = request.get_json()
    item_type = data.get('type')
    item_id = data.get('id')
    
    if not item_type or not item_id:
        return jsonify({'error': 'Missing type or id'}), 400
        
    try:
        if item_type == 'chat':
            old_chat = ChatSession.query.filter_by(id=item_id, user_id=user_id).first()
            if not old_chat: return jsonify({'error': 'Not found'}), 404
            new_chat = ChatSession(
                user_id=old_chat.user_id,
                document_id=old_chat.document_id,
                title=f"{old_chat.title} (Copy)"
            )
            db.session.add(new_chat)
            db.session.commit()
            return jsonify({'message': 'Duplicated successfully', 'new_id': new_chat.id}), 200
            
        elif item_type == 'study_plan':
            old_plan = StudyPlan.query.filter_by(id=item_id, user_id=user_id).first()
            if not old_plan: return jsonify({'error': 'Not found'}), 404
            new_plan = StudyPlan(
                user_id=old_plan.user_id,
                subject=f"{old_plan.subject} (Copy)",
                exam_date=old_plan.exam_date,
                daily_hours=old_plan.daily_hours
            )
            db.session.add(new_plan)
            # Not duplicating tasks automatically to let user regenerate if needed, or we could. 
            db.session.commit()
            return jsonify({'message': 'Duplicated successfully', 'new_id': new_plan.id}), 200
            
        # Add logic for other types if strictly needed. Usually documents/summaries aren't trivially "duplicated".
        return jsonify({'error': 'Duplication for this type is not fully supported yet.'}), 400
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500
