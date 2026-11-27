from flask import Blueprint, request, jsonify, session
from app.models.document import Document
from app.models.chat import ChatSession, ChatMessage
from app import db
from app.utils.auth_middleware import login_required
from app.services.document_processor import extract_text_from_file
from app.services.ai_service import generate_chat_response
from app.services.rag_service import index_document, query_document

chat_bp = Blueprint('chat', __name__)

@chat_bp.route('/sessions', methods=['GET'])
@login_required
def get_sessions():
    user_id = session['user_id']
    sessions = ChatSession.query.filter_by(user_id=user_id).order_by(ChatSession.updated_at.desc()).all()
    return jsonify({'sessions': [s.to_dict() for s in sessions]}), 200

@chat_bp.route('/sessions', methods=['POST'])
@login_required
def create_session():
    data = request.get_json()
    document_id = data.get('document_id')
    
    if not document_id:
        return jsonify({'error': 'Document ID is required'}), 400
        
    user_id = session['user_id']
    
    doc = Document.query.filter_by(id=document_id, user_id=user_id).first()
    if not doc:
        return jsonify({'error': 'Document not found'}), 404
        
    try:
        # Index document into ChromaDB if not already indexed
        try:
            text = extract_text_from_file(doc.file_path)
            index_document(document_id, text)
        except Exception as rag_err:
            print(f"[CHAT WARNING] Could not index document {document_id}: {rag_err}")
        
        chat_session = ChatSession(
            user_id=user_id,
            document_id=document_id,
            title=f"Chat about {doc.original_filename}"
        )
        
        db.session.add(chat_session)
        db.session.commit()
        
        return jsonify({'message': 'Chat session created', 'session': chat_session.to_dict()}), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Failed to create chat session', 'details': str(e)}), 500

@chat_bp.route('/sessions/<int:session_id>', methods=['GET'])
@login_required
def get_session_messages(session_id):
    user_id = session['user_id']
    chat_session = ChatSession.query.filter_by(id=session_id, user_id=user_id).first()
    
    if not chat_session:
        return jsonify({'error': 'Session not found'}), 404
        
    messages = ChatMessage.query.filter_by(session_id=session_id).order_by(ChatMessage.created_at.asc()).all()
    
    return jsonify({
        'session': chat_session.to_dict(),
        'messages': [m.to_dict() for m in messages]
    }), 200

@chat_bp.route('/sessions/<int:session_id>', methods=['PUT'])
@login_required
def rename_session(session_id):
    user_id = session['user_id']
    data = request.get_json()
    new_title = data.get('title')
    
    chat_session = ChatSession.query.filter_by(id=session_id, user_id=user_id).first()
    if not chat_session:
        return jsonify({'error': 'Session not found'}), 404
        
    chat_session.title = new_title
    db.session.commit()
    
    return jsonify({'message': 'Session renamed successfully'}), 200

@chat_bp.route('/sessions/<int:session_id>', methods=['DELETE'])
@login_required
def delete_session(session_id):
    user_id = session['user_id']
    chat_session = ChatSession.query.filter_by(id=session_id, user_id=user_id).first()
    
    if not chat_session:
        return jsonify({'error': 'Session not found'}), 404
        
    db.session.delete(chat_session)
    db.session.commit()
    
    return jsonify({'message': 'Session deleted successfully'}), 200

@chat_bp.route('/sessions/<int:session_id>/message', methods=['POST'])
@login_required
def send_message(session_id):
    user_id = session['user_id']
    data = request.get_json()
    content = data.get('content')
    
    if not content:
        return jsonify({'error': 'Message content is required'}), 400
        
    chat_session = ChatSession.query.filter_by(id=session_id, user_id=user_id).first()
    if not chat_session:
        return jsonify({'error': 'Session not found'}), 404
        
    user_message = ChatMessage(session_id=session_id, role='user', content=content)
    db.session.add(user_message)
    db.session.commit()
    
    try:
        context = ""
        try:
            context = query_document(chat_session.document_id, content)
        except Exception as query_err:
            print(f"[CHAT WARNING] Could not retrieve context: {query_err}")
            
        history = ChatMessage.query.filter_by(session_id=session_id).order_by(ChatMessage.created_at.asc()).all()
        
        ai_response_text = generate_chat_response(content, context, history)
        
        ai_message = ChatMessage(session_id=session_id, role='ai', content=ai_response_text)
        chat_session.updated_at = db.func.now()
        db.session.add(ai_message)
        db.session.commit()
        
        return jsonify({'message': ai_message.to_dict()}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to generate response', 'details': str(e)}), 500
