from flask import Blueprint, request, jsonify, session
from app.models.planner import StudyPlan, StudyTask
from app import db
from app.utils.auth_middleware import login_required
from app.services.ai_service import generate_study_plan
from datetime import datetime, timedelta

planner_bp = Blueprint('planner', __name__)

@planner_bp.route('', methods=['POST'])
@planner_bp.route('/', methods=['POST'])
@login_required
def create_plan():
    user_id = session['user_id']
    data = request.get_json()
    
    subject = data.get('subject')
    exam_date_str = data.get('exam_date')
    daily_hours = data.get('daily_hours')
    
    if not all([subject, exam_date_str, daily_hours]):
        return jsonify({'error': 'Missing required fields'}), 400
        
    try:
        exam_date = datetime.strptime(exam_date_str, '%Y-%m-%d').date()
        
        # Generate plan with AI
        ai_plan = generate_study_plan(subject, exam_date_str, daily_hours)
        
        new_plan = StudyPlan(
            user_id=user_id,
            subject=subject,
            exam_date=exam_date,
            daily_hours=float(daily_hours)
        )
        db.session.add(new_plan)
        db.session.flush() # get plan id
        
        # Create tasks based on AI response
        today = datetime.utcnow().date()
        
        # Assuming daily_plan provides sequential days
        for day in ai_plan.get('daily_plan', []):
            task_date = today + timedelta(days=day.get('day_number', 1) - 1)
            task = StudyTask(
                plan_id=new_plan.id,
                title=f"Day {day.get('day_number')}: {day.get('topic')}",
                date=task_date,
                duration_minutes=int(day.get('duration_hours', 1) * 60),
                task_type='daily'
            )
            db.session.add(task)
            
        for week in ai_plan.get('weekly_plan', []):
            task_date = today + timedelta(weeks=week.get('week_number', 1) - 1)
            task = StudyTask(
                plan_id=new_plan.id,
                title=f"Week {week.get('week_number')} Goal: {week.get('focus_area')}",
                date=task_date,
                duration_minutes=60,
                task_type='weekly'
            )
            db.session.add(task)
            
        for rev in ai_plan.get('revision_schedule', []):
            task_date = exam_date - timedelta(days=rev.get('day_before_exam', 1))
            task = StudyTask(
                plan_id=new_plan.id,
                title=f"Revision: {rev.get('task')}",
                date=task_date,
                duration_minutes=120,
                task_type='revision'
            )
            db.session.add(task)
            
        db.session.commit()
        return jsonify({'message': 'Study plan created successfully', 'plan': new_plan.to_dict()}), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@planner_bp.route('', methods=['GET'])
@planner_bp.route('/', methods=['GET'])
@login_required
def get_plans():
    user_id = session['user_id']
    plans = StudyPlan.query.filter_by(user_id=user_id).order_by(StudyPlan.created_at.desc()).all()
    
    result = []
    for plan in plans:
        plan_dict = plan.to_dict()
        total_tasks = StudyTask.query.filter_by(plan_id=plan.id).count()
        completed_tasks = StudyTask.query.filter_by(plan_id=plan.id, is_completed=True).count()
        
        plan_dict['progress'] = (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0
        result.append(plan_dict)
        
    return jsonify({'plans': result}), 200

@planner_bp.route('/<int:plan_id>', methods=['GET'])
@login_required
def get_plan_details(plan_id):
    user_id = session['user_id']
    plan = StudyPlan.query.filter_by(id=plan_id, user_id=user_id).first()
    
    if not plan:
        return jsonify({'error': 'Plan not found'}), 404
        
    tasks = StudyTask.query.filter_by(plan_id=plan.id).order_by(StudyTask.date.asc()).all()
    
    plan_dict = plan.to_dict()
    plan_dict['tasks'] = [t.to_dict() for t in tasks]
    
    return jsonify({'plan': plan_dict}), 200

@planner_bp.route('/tasks/<int:task_id>', methods=['PUT'])
@login_required
def toggle_task(task_id):
    user_id = session['user_id']
    task = StudyTask.query.join(StudyPlan).filter(StudyTask.id == task_id, StudyPlan.user_id == user_id).first()
    
    if not task:
        return jsonify({'error': 'Task not found'}), 404
        
    data = request.get_json()
    task.is_completed = data.get('is_completed', not task.is_completed)
    db.session.commit()
    
    return jsonify({'message': 'Task updated', 'task': task.to_dict()}), 200

@planner_bp.route('/<int:plan_id>', methods=['DELETE'])
@login_required
def delete_plan(plan_id):
    user_id = session['user_id']
    plan = StudyPlan.query.filter_by(id=plan_id, user_id=user_id).first()
    
    if not plan:
        return jsonify({'error': 'Plan not found'}), 404
        
    db.session.delete(plan)
    db.session.commit()
    
    return jsonify({'message': 'Plan deleted successfully'}), 200
