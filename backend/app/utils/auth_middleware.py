from functools import wraps
from flask import session, jsonify
from app.models.user import User

def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({'error': 'Unauthorized', 'message': 'Please log in to access this resource'}), 401
        
        # Verify user still exists
        user = User.query.get(session['user_id'])
        if not user:
            session.clear()
            return jsonify({'error': 'Unauthorized', 'message': 'User no longer exists'}), 401
            
        return f(*args, **kwargs)
    return decorated_function
