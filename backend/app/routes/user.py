import os
import uuid
from flask import Blueprint, request, jsonify, session, current_app
from werkzeug.utils import secure_filename
from app.models.user import User
from app.models.document import Document
from app.models.summary import Summary
from app.models.quiz import Quiz, QuizAttempt
from app.models.flashcard import FlashcardSet
from app.models.planner import StudyPlan, StudyTask
from app.models.chat import ChatSession
from datetime import datetime, timedelta
from app import db
from app.utils.auth_middleware import login_required

user_bp = Blueprint('user', __name__)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@user_bp.route('/profile', methods=['PUT'])
@login_required
def update_profile():
    user_id = session['user_id']
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
        
    data = request.get_json()
    full_name = data.get('full_name')
    
    if full_name:
        user.full_name = full_name
        
    db.session.commit()
    return jsonify({'message': 'Profile updated successfully', 'user': user.to_dict()}), 200

@user_bp.route('/password', methods=['PUT'])
@login_required
def update_password():
    user_id = session['user_id']
    user = User.query.get(user_id)
    
    data = request.get_json()
    current_password = data.get('current_password')
    new_password = data.get('new_password')
    
    if not current_password or not new_password:
        return jsonify({'error': 'Missing password fields'}), 400
        
    if not user.check_password(current_password):
        return jsonify({'error': 'Incorrect current password'}), 401
        
    user.set_password(new_password)
    db.session.commit()
    
    return jsonify({'message': 'Password updated successfully'}), 200

@user_bp.route('/avatar', methods=['POST'])
@login_required
def upload_avatar():
    user_id = session['user_id']
    user = User.query.get(user_id)
    
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400
        
    file = request.files['file']
    
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
        
    if file and allowed_file(file.filename):
        # Create avatars directory if it doesn't exist
        avatars_dir = os.path.join(current_app.config.get('UPLOAD_FOLDER', 'uploads'), 'avatars')
        os.makedirs(avatars_dir, exist_ok=True)
        
        # Delete old avatar if it exists locally
        if user.profile_picture and not user.profile_picture.startswith('http'):
            old_path = os.path.join(avatars_dir, os.path.basename(user.profile_picture))
            if os.path.exists(old_path):
                try:
                    os.remove(old_path)
                except:
                    pass
                    
        ext = file.filename.rsplit('.', 1)[1].lower()
        filename = f"user_{user_id}_{uuid.uuid4().hex[:8]}.{ext}"
        filepath = os.path.join(avatars_dir, filename)
        
        file.save(filepath)
        
        # We can serve it through a static route or just store the relative path for now
        # Assuming frontend expects a URL or we will serve uploads via a route.
        # For simplicity, returning the filename. Frontend can construct the URL if we serve it.
        avatar_url = f"/uploads/avatars/{filename}"
        user.profile_picture = avatar_url
        db.session.commit()
        
        return jsonify({'message': 'Avatar uploaded successfully', 'avatar_url': avatar_url}), 200
        
    return jsonify({'error': 'Invalid file format. Only images are allowed.'}), 400

@user_bp.route('/stats', methods=['GET'])
@login_required
def get_stats():
    user_id = session['user_id']
    
    stats = {
        'total_documents': Document.query.filter_by(user_id=user_id).count(),
        'total_summaries': Summary.query.join(Document).filter(Document.user_id == user_id).count(),
        'total_quizzes': Quiz.query.join(Document).filter(Document.user_id == user_id).count(),
        'total_flashcards': FlashcardSet.query.join(Document).filter(Document.user_id == user_id).count(),
        'total_plans': StudyPlan.query.filter_by(user_id=user_id).count(),
        'total_chats': ChatSession.query.filter_by(user_id=user_id).count(),
    }
    
    return jsonify({'stats': stats}), 200

@user_bp.route('/dashboard', methods=['GET'])
@login_required
def get_dashboard_data():
    user_id = session['user_id']
    
    # Stats
    stats = {
        'total_documents': Document.query.filter_by(user_id=user_id).count(),
        'total_quizzes': Quiz.query.filter_by(user_id=user_id).count(),
        'total_flashcards': FlashcardSet.query.join(Document).filter(Document.user_id == user_id).count(),
        'total_plans': StudyPlan.query.filter_by(user_id=user_id).count(),
    }
    
    # Study Data (Last 7 days)
    today = datetime.utcnow().date()
    study_data = []
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        tasks = StudyTask.query.join(StudyPlan).filter(
            StudyPlan.user_id == user_id, 
            StudyTask.date == day,
            StudyTask.is_completed == True
        ).all()
        hours = sum(t.duration_minutes for t in tasks) / 60.0
        study_data.append({'name': day.strftime('%a'), 'hours': round(hours, 1)})
        
    # Progress Data (Averages by Document)
    attempts = QuizAttempt.query.filter_by(user_id=user_id).all()
    progress_dict = {}
    for attempt in attempts:
        quiz = Quiz.query.get(attempt.quiz_id)
        if quiz:
            doc = Document.query.get(quiz.document_id)
            subject = doc.original_filename.split('.')[0] if doc else "General"
            perc = (attempt.score / attempt.total_questions) * 100 if attempt.total_questions > 0 else 0
            if subject not in progress_dict:
                progress_dict[subject] = []
            progress_dict[subject].append(perc)
            
    progress_data = []
    for subject, scores in progress_dict.items():
        avg_score = sum(scores) / len(scores)
        progress_data.append({'subject': subject[:15], 'score': round(avg_score)})
        
    # Recent Activities
    activities = []
    
    docs = Document.query.filter_by(user_id=user_id).order_by(Document.upload_date.desc()).limit(5).all()
    for doc in docs:
        activities.append({
            'id': f"doc_{doc.id}", 'type': 'upload', 
            'text': f'Uploaded "{doc.original_filename}"', 
            'time': doc.upload_date.isoformat(), 
            'icon': 'UploadCloud', 'color': 'text-blue-500', 'bg': 'bg-blue-100 dark:bg-blue-900/30'
        })
        
    quizzes = QuizAttempt.query.filter_by(user_id=user_id).order_by(QuizAttempt.completed_at.desc()).limit(5).all()
    for qa in quizzes:
        perc = (qa.score / qa.total_questions) * 100 if qa.total_questions > 0 else 0
        quiz = Quiz.query.get(qa.quiz_id)
        activities.append({
            'id': f"quiz_{qa.id}", 'type': 'quiz', 
            'text': f'Completed "{quiz.title if quiz else "Quiz"}" - {round(perc)}%', 
            'time': qa.completed_at.isoformat(), 
            'icon': 'CheckCircle2', 'color': 'text-green-500', 'bg': 'bg-green-100 dark:bg-green-900/30'
        })
        
    summaries = Summary.query.join(Document).filter(Document.user_id == user_id).order_by(Summary.created_at.desc()).limit(5).all()
    for summary in summaries:
        doc = Document.query.get(summary.document_id)
        activities.append({
            'id': f"sum_{summary.id}", 'type': 'summary', 
            'text': f'Generated summary for "{doc.original_filename if doc else "Document"}"', 
            'time': summary.created_at.isoformat(), 
            'icon': 'FileText', 'color': 'text-purple-500', 'bg': 'bg-purple-100 dark:bg-purple-900/30'
        })
        
    activities.sort(key=lambda x: x['time'], reverse=True)
    
    return jsonify({
        'stats': stats,
        'studyData': study_data,
        'progressData': progress_data,
        'activities': activities[:5]
    }), 200
