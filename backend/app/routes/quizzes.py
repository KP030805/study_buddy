from flask import Blueprint, request, jsonify, session
from app.models.document import Document
from app.models.quiz import Quiz, QuizAttempt
from app import db
from app.utils.auth_middleware import login_required
from app.services.document_processor import extract_text_from_file
from app.services.ai_service import generate_quiz

quizzes_bp = Blueprint('quizzes', __name__)

@quizzes_bp.route('/generate', methods=['POST'])
@login_required
def create_quiz():
    data = request.get_json()
    document_id = data.get('document_id')
    difficulty = data.get('difficulty', 'Medium')
    
    if not document_id:
        return jsonify({'error': 'Document ID is required'}), 400
        
    user_id = session['user_id']
    
    doc = Document.query.filter_by(id=document_id, user_id=user_id).first()
    if not doc:
        return jsonify({'error': 'Document not found'}), 404
        
    try:
        text = extract_text_from_file(doc.file_path)
        if not text.strip():
            return jsonify({'error': 'Could not extract text from document'}), 400
            
        questions = generate_quiz(text, difficulty)
        
        for i, q in enumerate(questions):
            q['id'] = i + 1
            
        quiz = Quiz(
            user_id=user_id,
            document_id=document_id,
            title=f"{doc.original_filename} - {difficulty} Quiz",
            difficulty=difficulty,
            questions=questions
        )
        
        db.session.add(quiz)
        db.session.commit()
        
        return jsonify({'message': 'Quiz generated successfully', 'quiz': quiz.to_dict(include_answers=False)}), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Failed to generate quiz', 'details': str(e)}), 500

@quizzes_bp.route('/<int:quiz_id>', methods=['GET'])
@login_required
def get_quiz(quiz_id):
    user_id = session['user_id']
    quiz = Quiz.query.filter_by(id=quiz_id, user_id=user_id).first()
    
    if not quiz:
        return jsonify({'error': 'Quiz not found'}), 404
        
    return jsonify({'quiz': quiz.to_dict(include_answers=False)}), 200

@quizzes_bp.route('/<int:quiz_id>/submit', methods=['POST'])
@login_required
def submit_quiz(quiz_id):
    user_id = session['user_id']
    data = request.get_json()
    user_answers = data.get('answers', {})
    time_spent = data.get('time_spent_seconds', 0)
    
    quiz = Quiz.query.filter_by(id=quiz_id, user_id=user_id).first()
    if not quiz:
        return jsonify({'error': 'Quiz not found'}), 404
        
    score = 0
    total_questions = len(quiz.questions)
    
    graded_answers = {}
    
    for q in quiz.questions:
        q_id = str(q['id'])
        user_ans = user_answers.get(q_id, '')
        correct_ans = q['correct_answer']
        
        is_correct = False
        
        if q['type'] in ['mcq', 'tf']:
            if str(user_ans).strip().lower() == str(correct_ans).strip().lower():
                is_correct = True
                score += 1
        elif q['type'] == 'short':
            # Basic fuzzy matching
            if str(user_ans).strip().lower() in str(correct_ans).strip().lower() or str(correct_ans).strip().lower() in str(user_ans).strip().lower():
                if len(str(user_ans).strip()) > 2:
                    is_correct = True
                    score += 1
                
        graded_answers[q_id] = {
            'user_answer': user_ans,
            'correct_answer': correct_ans,
            'is_correct': is_correct,
            'question_text': q['question_text']
        }
        
    attempt = QuizAttempt(
        user_id=user_id,
        quiz_id=quiz_id,
        score=score,
        total_questions=total_questions,
        time_spent_seconds=time_spent,
        user_answers=graded_answers
    )
    
    db.session.add(attempt)
    db.session.commit()
    
    return jsonify({
        'message': 'Quiz submitted',
        'score': score,
        'total': total_questions,
        'graded_answers': graded_answers
    }), 200

@quizzes_bp.route('/history', methods=['GET'])
@login_required
def get_history():
    user_id = session['user_id']
    attempts = QuizAttempt.query.filter_by(user_id=user_id).order_by(QuizAttempt.completed_at.desc()).all()
    
    return jsonify({
        'history': [attempt.to_dict() for attempt in attempts]
    }), 200

@quizzes_bp.route('/<int:quiz_id>', methods=['DELETE'])
@login_required
def delete_quiz(quiz_id):
    user_id = session['user_id']
    quiz = Quiz.query.filter_by(id=quiz_id, user_id=user_id).first()
    
    if not quiz:
        return jsonify({'error': 'Quiz not found'}), 404
        
    try:
        db.session.delete(quiz)
        db.session.commit()
        return jsonify({'message': 'Quiz deleted successfully'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Failed to delete quiz', 'details': str(e)}), 500

@quizzes_bp.route('/attempts/<int:attempt_id>', methods=['DELETE'])
@login_required
def delete_attempt(attempt_id):
    user_id = session['user_id']
    attempt = QuizAttempt.query.filter_by(id=attempt_id, user_id=user_id).first()
    
    if not attempt:
        return jsonify({'error': 'Quiz attempt not found'}), 404
        
    try:
        db.session.delete(attempt)
        db.session.commit()
        return jsonify({'message': 'Quiz attempt deleted successfully'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Failed to delete quiz attempt', 'details': str(e)}), 500
