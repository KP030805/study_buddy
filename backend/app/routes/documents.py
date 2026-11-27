import os
import uuid
from flask import Blueprint, request, jsonify, session, current_app
from werkzeug.utils import secure_filename
from app.models.document import Document
from app import db
from app.utils.auth_middleware import login_required

documents_bp = Blueprint('documents', __name__)

ALLOWED_EXTENSIONS = {'pdf', 'docx'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@documents_bp.route('/upload', methods=['POST'])
@login_required
def upload_file():
    if 'file' not in request.files:
        return jsonify({'error': 'No file part in the request'}), 400
        
    file = request.files['file']
    
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
        
    if not allowed_file(file.filename):
        return jsonify({'error': 'File type not allowed. Only PDF and DOCX are supported.'}), 400
        
    if file:
        original_filename = secure_filename(file.filename)
        extension = original_filename.rsplit('.', 1)[1].lower()
        unique_filename = f"{uuid.uuid4().hex}.{extension}"
        
        user_id = session['user_id']
        user_upload_dir = os.path.join(current_app.config['UPLOAD_FOLDER'], str(user_id))
        
        os.makedirs(user_upload_dir, exist_ok=True)
        
        file_path = os.path.join(user_upload_dir, unique_filename)
        file.save(file_path)
        
        file_size = os.path.getsize(file_path)
        
        new_doc = Document(
            user_id=user_id,
            filename=unique_filename,
            original_filename=original_filename,
            file_path=file_path,
            file_size=file_size,
            file_type=file.content_type or extension
        )
        
        db.session.add(new_doc)
        db.session.commit()
        
        return jsonify({
            'message': 'File uploaded successfully',
            'document': new_doc.to_dict()
        }), 201

@documents_bp.route('', methods=['GET'])
@login_required
def list_documents():
    user_id = session['user_id']
    docs = Document.query.filter_by(user_id=user_id).order_by(Document.upload_date.desc()).all()
    
    return jsonify({
        'documents': [doc.to_dict() for doc in docs]
    }), 200

@documents_bp.route('/<int:doc_id>', methods=['DELETE'])
@login_required
def delete_document(doc_id):
    user_id = session['user_id']
    doc = Document.query.filter_by(id=doc_id, user_id=user_id).first()
    
    if not doc:
        return jsonify({'error': 'Document not found'}), 404
        
    try:
        from app.models.summary import Summary
        from app.models.quiz import Quiz
        from app.models.flashcard import FlashcardSet
        from app.models.chat import ChatSession
        
        Summary.query.filter_by(document_id=doc.id).delete()
        Quiz.query.filter_by(document_id=doc.id).delete()
        FlashcardSet.query.filter_by(document_id=doc.id).delete()
        ChatSession.query.filter_by(document_id=doc.id).delete()
        
        if doc.file_path and os.path.exists(doc.file_path):
            try:
                os.remove(doc.file_path)
            except Exception as file_err:
                print(f"[DOC DELETE WARNING] Could not remove file {doc.file_path}: {file_err}")
            
        db.session.delete(doc)
        db.session.commit()
        
        return jsonify({'message': 'Document deleted successfully'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Failed to delete document', 'details': str(e)}), 500
